import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import mammoth from 'mammoth';
import { createRequire } from 'node:module';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  analyzeResumeComplete,
  buildLearningPath,
  evaluateAnswerDeterministic,
  generateInterviewQuestions,
  sampleResumes,
} from './nlpEngine.js';
import { callLlmJson, fetchLiveJobs, fetchYouTubeForSkill } from './externalApis.js';

const require = createRequire(import.meta.url);
// Import core implementation directly to avoid pdf-parse's !module.parent test-file bug
const pdfParse = require('pdf-parse/lib/pdf-parse.js');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '4mb' }));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 6 * 1024 * 1024 },
});

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'pathforge-ai-api', timestamp: new Date().toISOString() });
});

app.get('/api/samples', (_req, res) => {
  res.json({ samples: sampleResumes });
});

app.post('/api/resume/analyze', upload.single('file'), async (req, res) => {
  try {
    let resumeText = (req.body?.resumeText || '').trim();
    const targetJd = (req.body?.targetJd || '').trim();
    const apiKeys = req.body?.apiKeys ? (typeof req.body.apiKeys === 'string' ? JSON.parse(req.body.apiKeys) : req.body.apiKeys) : {};

    let fileMeta = null;
    if (req.file) {
      const ext = path.extname(req.file.originalname).toLowerCase();
      fileMeta = { name: req.file.originalname, size: req.file.size, ext };

      if (ext === '.pdf') {
        const parsed = await pdfParse(req.file.buffer);
        resumeText = parsed.text || '';
      } else if (ext === '.docx') {
        const parsed = await mammoth.extractRawText({ buffer: req.file.buffer });
        resumeText = parsed.value || '';
      } else if (ext === '.txt' || ext === '.md') {
        resumeText = req.file.buffer.toString('utf8');
      } else {
        return res.status(400).json({ error: 'Unsupported file format. Please upload a PDF, DOCX, or TXT file.' });
      }
    }

    resumeText = resumeText.trim();
    if (resumeText.length < 40) {
      return res.status(400).json({ error: 'Resume text is too short or unreadable. Please upload a text-based PDF/DOCX or paste your resume.' });
    }

    const analysis = analyzeResumeComplete(resumeText, targetJd);

    // Optional LLM enhancement for weak bullet rewrites when user provides a Gemini/Groq key
    let llmProviderUsed = null;
    const weakBullets = analysis.structure.bulletFeedback.filter((b) => b.status !== 'strong').slice(0, 4);
    if (weakBullets.length > 0 && (apiKeys?.geminiKey || apiKeys?.groqKey || process.env.GEMINI_API_KEY || process.env.GROQ_API_KEY)) {
      const prompt = `Improve these resume bullets to start with strong action verbs and include realistic metric placeholders where numbers are missing. Return JSON {"rewrites": [{"original": "...", "improved": "..."}]}.\nBullets:\n${weakBullets.map((b) => `- ${b.original}`).join('\n')}`;
      const llmResp = await callLlmJson({
        prompt,
        geminiKey: apiKeys?.geminiKey,
        groqKey: apiKeys?.groqKey,
      });
      if (llmResp?.parsed?.rewrites && Array.isArray(llmResp.parsed.rewrites)) {
        llmProviderUsed = llmResp.provider;
        for (const item of analysis.structure.bulletFeedback) {
          const match = llmResp.parsed.rewrites.find((r) => r.original && item.original.includes(r.original.slice(0, 20)));
          if (match?.improved) item.suggestion = match.improved;
        }
      }
    }

    res.json({
      resumeText,
      targetJd,
      fileMeta,
      llmProviderUsed,
      ...analysis,
    });
  } catch (err) {
    console.error('Analyze error:', err);
    res.status(500).json({ error: 'Failed to parse or analyze resume. Verify the file is a valid PDF/DOCX.' });
  }
});

app.post('/api/jobs/live', async (req, res) => {
  const { roleTitle, country, adzunaAppId, adzunaAppKey, fallbackSalary, fallbackDemand } = req.body || {};
  if (!roleTitle) return res.status(400).json({ error: 'roleTitle is required' });

  const data = await fetchLiveJobs({
    roleTitle,
    country: country || 'us',
    adzunaAppId,
    adzunaAppKey,
    fallbackSalary,
    fallbackDemand,
  });
  res.json(data);
});

app.post('/api/learning-path', async (req, res) => {
  try {
    const { occupationId, userSkills = [], youtubeKey } = req.body || {};
    const roadmap = buildLearningPath(occupationId, userSkills);

    // Optional live YouTube enrichment (top 3 items max to respect quota)
    if (youtubeKey || process.env.YOUTUBE_API_KEY) {
      let enriched = 0;
      for (const week of roadmap.weeks) {
        for (const item of week.items) {
          if (enriched >= 3) break;
          const yt = await fetchYouTubeForSkill(item.youtubeQuery, youtubeKey);
          if (yt) {
            item.youtubeVideo = yt;
            item.youtubeUrl = yt.url;
          }
          enriched++;
        }
      }
    }

    res.json(roadmap);
  } catch (err) {
    console.error('Learning path error:', err);
    res.status(500).json({ error: 'Failed to generate learning path.' });
  }
});

app.post('/api/interview/start', async (req, res) => {
  const { resumeText = '', occupationId, userSkills = [], apiKeys = {} } = req.body || {};
  const questions = generateInterviewQuestions(resumeText, occupationId, userSkills);

  // Optional LLM refinement of questions
  let provider = 'PathForge Gap-Aware Question Engine';
  if (apiKeys?.geminiKey || apiKeys?.groqKey || process.env.GEMINI_API_KEY || process.env.GROQ_API_KEY) {
    const prompt = `Refine these 5 interview questions so they feel natural and specific to the candidate's resume excerpt. Keep the exact JSON shape {"questions": [{"id": "q1", "type": "...", "targetSkill": "...", "question": "...", "rubricFocus": ["...", "...", "..."]}]}.\nResume excerpt: ${resumeText.slice(0, 1200)}\nQuestions:\n${JSON.stringify(questions)}`;
    const llmResp = await callLlmJson({
      prompt,
      geminiKey: apiKeys?.geminiKey,
      groqKey: apiKeys?.groqKey,
    });
    if (llmResp?.parsed?.questions?.length === 5) {
      provider = llmResp.provider;
      return res.json({ questions: llmResp.parsed.questions, provider });
    }
  }

  res.json({ questions, provider });
});

app.post('/api/interview/evaluate', async (req, res) => {
  const { question, answerText = '', apiKeys = {} } = req.body || {};
  if (!question || answerText.trim().length < 5) {
    return res.status(400).json({ error: 'Please provide an answer before submitting.' });
  }

  if (apiKeys?.geminiKey || apiKeys?.groqKey || process.env.GEMINI_API_KEY || process.env.GROQ_API_KEY) {
    const prompt = `Evaluate this candidate's interview answer strictly and concisely. Return JSON:
{
  "scores": { "technicalAccuracy": 1-5, "clarity": 1-5, "depthAndStar": 1-5, "overall": 1.0-5.0 },
  "strengths": ["..."],
  "improvements": ["..."],
  "modelAnswer": "concise 3-4 sentence high-scoring sample answer"
}
Question (${question.type} - ${question.targetSkill}): ${question.question}
Candidate Answer: ${answerText}`;
    const llmResp = await callLlmJson({
      prompt,
      geminiKey: apiKeys?.geminiKey,
      groqKey: apiKeys?.groqKey,
    });
    if (llmResp?.parsed?.scores) {
      return res.json({ ...llmResp.parsed, evaluatedBy: llmResp.provider });
    }
  }

  const evaluation = evaluateAnswerDeterministic(question, answerText);
  res.json(evaluation);
});

// Serve built frontend in production if dist exists
const distDir = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`PathForge AI backend listening on http://localhost:${PORT}`);
});
