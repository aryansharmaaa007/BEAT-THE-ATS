import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, 'data');

export const taxonomy = JSON.parse(fs.readFileSync(path.join(dataDir, 'taxonomy.json'), 'utf8'));
export const occupations = JSON.parse(fs.readFileSync(path.join(dataDir, 'occupations.json'), 'utf8'));
export const coursesCatalog = JSON.parse(fs.readFileSync(path.join(dataDir, 'courses.json'), 'utf8'));
export const sampleResumes = JSON.parse(fs.readFileSync(path.join(dataDir, 'samples.json'), 'utf8'));

// Flatten skills for fast lookup
const allSkills = [];
for (const [category, items] of Object.entries(taxonomy.categories)) {
  for (const item of items) {
    allSkills.push({ ...item, category });
  }
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function extractSkills(text) {
  const lower = ` ${text.toLowerCase()} `;
  const foundMap = new Map();

  for (const skill of allSkills) {
    const terms = [skill.name.toLowerCase(), ...skill.aliases.map((a) => a.toLowerCase())];
    for (const term of terms) {
      const pattern = new RegExp(`(^|[^a-z0-9+#.])${escapeRegex(term)}($|[^a-z0-9+#.])`, 'i');
      if (pattern.test(lower)) {
        foundMap.set(skill.name, {
          id: skill.id,
          name: skill.name,
          category: skill.category,
          matchedTerm: term,
        });
        break;
      }
    }
  }

  const skillsList = Array.from(foundMap.values());
  const byCategory = {};
  for (const cat of Object.keys(taxonomy.categories)) {
    byCategory[cat] = skillsList.filter((s) => s.category === cat).map((s) => s.name);
  }
  return { skillsList, skillNames: skillsList.map((s) => s.name), byCategory };
}

const STRONG_VERBS = new Set([
  'architected', 'automated', 'built', 'created', 'decreased', 'delivered', 'deployed',
  'designed', 'developed', 'engineered', 'established', 'evaluated', 'fine-tuned',
  'implemented', 'improved', 'increased', 'integrated', 'launched', 'led', 'migrated',
  'modeled', 'optimized', 'orchestrated', 'predicted', 'published', 'reduced',
  'refactored', 'scaled', 'shipped', 'streamlined', 'tested', 'trained', 'transformed',
  'analyzed', 'visualized', 'configured', 'provisioned', 'secured',
]);

const WEAK_PHRASES = [
  /^worked on\b/i,
  /^helped\b/i,
  /^assisted\b/i,
  /^participated in\b/i,
  /^responsible for\b/i,
  /^involved in\b/i,
  /^did\b/i,
  /^made\b/i,
];

export function analyzeBulletsAndStructure(text) {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const bulletLines = lines.filter((l) => /^[-•*]\s+/.test(l) || /^[a-z]+ed\s+/i.test(l) && l.length > 35);
  const bullets = bulletLines.map((b) => b.replace(/^[-•*]\s+/, '').trim());

  const hasMetricRegex = /(\d+%|\$\d+|\d+\+|\d+\.\d+|\b\d+\s*(ms|s|sec|users|records|requests|rows|bugs|apis|endpoints|tests|hours|days|x)\b)/i;

  const bulletFeedback = bullets.slice(0, 12).map((bullet) => {
    const firstWord = bullet.split(/\s+/)[0]?.toLowerCase().replace(/[^a-z-]/g, '') || '';
    const hasStrongVerb = STRONG_VERBS.has(firstWord);
    const hasWeakStart = WEAK_PHRASES.some((rx) => rx.test(bullet));
    const hasMetric = hasMetricRegex.test(bullet);

    let status = 'strong';
    if (!hasMetric && (hasWeakStart || !hasStrongVerb)) status = 'weak';
    else if (!hasMetric || hasWeakStart) status = 'improvable';

    let suggestion = null;
    if (status !== 'strong') {
      suggestion = generateBulletRewrite(bullet);
    }

    return {
      original: bullet,
      status,
      hasStrongVerb: hasStrongVerb && !hasWeakStart,
      hasMetric,
      suggestion,
    };
  });

  const sectionsFound = [];
  const sectionPatterns = [
    ['Education', /\b(education|university|b\.tech|b\.s\.|b\.e\.|degree|gpa)\b/i],
    ['Skills', /\b(skills|technologies|tech stack|competencies)\b/i],
    ['Projects', /\b(projects|academic projects|personal projects)\b/i],
    ['Experience', /\b(experience|internship|employment|work history)\b/i],
  ];
  for (const [label, rx] of sectionPatterns) {
    if (rx.test(text)) sectionsFound.push(label);
  }

  const hasEmail = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(text);
  const hasGithub = /github\.com\/[a-z0-9_-]+/i.test(text);
  const hasLinkedin = /linkedin\.com\/in\/[a-z0-9_-]+/i.test(text);
  const wordCount = text.trim().split(/\s+/).filter(Boolean).length;

  return {
    bulletsAnalyzed: bulletFeedback.length,
    bulletFeedback,
    sectionsFound,
    hasEmail,
    hasGithub,
    hasLinkedin,
    wordCount,
  };
}

function generateBulletRewrite(bullet) {
  const cleaned = bullet
    .replace(/^worked on\s+/i, 'Engineered ')
    .replace(/^helped\s+(teammates\s+)?/i, 'Collaborated to ')
    .replace(/^participated in\s+/i, 'Contributed to ')
    .replace(/^responsible for\s+/i, 'Owned and delivered ')
    .replace(/^created\s+/i, 'Architected ');

  const trimmed = cleaned.replace(/\.$/, '');
  return `${trimmed}, reducing processing latency by [X%] and supporting [N+] active users/requests.`;
}

// Lightweight TF-IDF + Cosine Similarity engine over vocabulary
function tokenize(str) {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s-]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 1);
}

const occupationDocs = occupations.map((occ) => ({
  id: occ.id,
  tokens: tokenize(`${occ.title} ${occ.description} ${occ.essentialSkills.join(' ')} ${occ.optionalSkills.join(' ')}`),
}));

const df = new Map();
for (const doc of occupationDocs) {
  for (const tok of new Set(doc.tokens)) {
    df.set(tok, (df.get(tok) || 0) + 1);
  }
}

function toTfIdfVector(tokens) {
  const tf = new Map();
  for (const tok of tokens) {
    tf.set(tok, (tf.get(tok) || 0) + 1);
  }
  const vec = new Map();
  const N = occupationDocs.length + 1;
  for (const [tok, count] of tf.entries()) {
    const idf = Math.log((N + 1) / ((df.get(tok) || 0) + 1)) + 1;
    vec.set(tok, (count / Math.max(1, tokens.length)) * idf);
  }
  return vec;
}

function cosineSim(vecA, vecB) {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (const [k, v] of vecA.entries()) {
    normA += v * v;
    if (vecB.has(k)) dot += v * vecB.get(k);
  }
  for (const v of vecB.values()) {
    normB += v * v;
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

export function computeUserRadar(skillNames) {
  const set = new Set(skillNames);
  const countIn = (list) => list.filter((s) => set.has(s)).length;

  const coding = Math.min(100, 28 + countIn(['Python', 'JavaScript', 'TypeScript', 'Java', 'C++', 'Go', 'React', 'Node.js', 'FastAPI', 'Django', 'Flask', 'Spring Boot', 'Git']) * 14);
  const dataAi = Math.min(100, 20 + countIn(['SQL', 'Pandas & NumPy', 'Scikit-learn', 'PyTorch', 'TensorFlow', 'NLP & LLMs', 'Apache Spark', 'Apache Airflow', 'dbt', 'BI & Visualization', 'Statistics & A/B Testing', 'R']) * 16);
  const cloudDevops = Math.min(100, 20 + countIn(['Docker', 'Kubernetes', 'AWS', 'Google Cloud', 'CI/CD', 'Terraform', 'Linux', 'Bash/Shell', 'PostgreSQL', 'Redis']) * 16);
  const sysDesign = Math.min(100, 25 + countIn(['REST APIs', 'GraphQL', 'System Design', 'PostgreSQL', 'MongoDB', 'Redis', 'Authentication & Security', 'Automated Testing', 'Application Security']) * 15);
  const productComm = Math.min(100, 35 + countIn(['Agile & Product Thinking', 'BI & Visualization', 'Statistics & A/B Testing', 'React', 'HTML/CSS', 'Git']) * 14);

  return {
    Coding: coding,
    'Data & AI': dataAi,
    'Cloud & DevOps': cloudDevops,
    'System Design': sysDesign,
    'Product & Comm': productComm,
  };
}

export function recommendCareers(resumeText, userSkills, targetJd = '') {
  const userSet = new Set(userSkills);
  const userVec = toTfIdfVector(tokenize(`${resumeText} ${userSkills.join(' ')}`));
  const jdSkills = targetJd ? extractSkills(targetJd).skillNames : [];
  const jdSet = new Set(jdSkills);

  const ranked = occupations.map((occ, idx) => {
    const essMatched = occ.essentialSkills.filter((s) => userSet.has(s));
    const essMissing = occ.essentialSkills.filter((s) => !userSet.has(s));
    const optMatched = occ.optionalSkills.filter((s) => userSet.has(s));
    const optMissing = occ.optionalSkills.filter((s) => !userSet.has(s));

    const essRatio = essMatched.length / Math.max(1, occ.essentialSkills.length);
    const optRatio = optMatched.length / Math.max(1, occ.optionalSkills.length);
    const occVec = toTfIdfVector(occupationDocs[idx].tokens);
    const semSim = Math.min(1, cosineSim(userVec, occVec) * 2.1); // normalize typical TF-IDF scale

    let jdBonus = 0;
    if (jdSet.size > 0) {
      const occAll = new Set([...occ.essentialSkills, ...occ.optionalSkills]);
      const overlap = [...jdSet].filter((s) => occAll.has(s)).length;
      jdBonus = (overlap / jdSet.size) * 8;
    }

    const readinessScore = Math.min(
      98,
      Math.round(100 * (0.45 * essRatio + 0.15 * optRatio + 0.40 * semSim) + jdBonus)
    );

    return {
      ...occ,
      readinessScore,
      breakdown: {
        essentialMatchPct: Math.round(essRatio * 100),
        optionalMatchPct: Math.round(optRatio * 100),
        semanticSimilarityPct: Math.round(semSim * 100),
      },
      matchedEssential: essMatched,
      missingEssential: essMissing,
      matchedOptional: optMatched,
      missingOptional: optMissing,
    };
  });

  ranked.sort((a, b) => b.readinessScore - a.readinessScore);
  return { ranked, jdSkills };
}

export function analyzeResumeComplete(resumeText, targetJd = '') {
  const { skillsList, skillNames, byCategory } = extractSkills(resumeText);
  const structure = analyzeBulletsAndStructure(resumeText);
  const { ranked, jdSkills } = recommendCareers(resumeText, skillNames, targetJd);
  const userRadar = computeUserRadar(skillNames);

  // Subscores for ATS Readiness (0-100)
  const strongOrImprovable = structure.bulletFeedback.filter((b) => b.hasMetric || b.hasStrongVerb).length;
  const metricCount = structure.bulletFeedback.filter((b) => b.hasMetric).length;
  const impactScore = structure.bulletsAnalyzed > 0
    ? Math.min(100, Math.round((metricCount / structure.bulletsAnalyzed) * 65 + (strongOrImprovable / structure.bulletsAnalyzed) * 35))
    : 45;

  const topRole = ranked[0];
  const alignmentBasis = jdSkills.length > 0
    ? Math.round((jdSkills.filter((s) => skillNames.includes(s)).length / jdSkills.length) * 100)
    : topRole.readinessScore;
  const roleAlignmentScore = Math.min(100, Math.max(25, alignmentBasis));

  const lengthOk = structure.wordCount >= 180 && structure.wordCount <= 900 ? 35 : 18;
  const structuralScore = Math.min(100, structure.sectionsFound.length * 16 + lengthOk);

  const completenessScore = Math.min(
    100,
    (structure.hasEmail ? 30 : 0) +
      (structure.hasGithub ? 30 : 0) +
      (structure.hasLinkedin ? 25 : 0) +
      (skillNames.length >= 6 ? 15 : 5)
  );

  const atsScore = Math.round(
    0.30 * impactScore +
      0.35 * roleAlignmentScore +
      0.20 * structuralScore +
      0.15 * completenessScore
  );

  return {
    atsScore,
    subscores: {
      impact: impactScore,
      roleAlignment: roleAlignmentScore,
      structuralIntegrity: structuralScore,
      completeness: completenessScore,
    },
    extractedSkills: skillsList,
    skillNames,
    skillsByCategory: byCategory,
    structure,
    userRadar,
    jdSkills,
    recommendations: ranked,
  };
}

export function buildLearningPath(occupationId, userSkills) {
  const occ = occupations.find((o) => o.id === occupationId) || occupations[0];
  const userSet = new Set(userSkills);

  const missingEssential = occ.essentialSkills.filter((s) => !userSet.has(s));
  const missingOptional = occ.optionalSkills.filter((s) => !userSet.has(s));
  const orderedGaps = [
    ...missingEssential.map((s) => ({ skill: s, priority: 'Essential' })),
    ...missingOptional.slice(0, 3).map((s) => ({ skill: s, priority: 'Recommended' })),
  ];

  const items = orderedGaps.map((gap, index) => {
    const course = coursesCatalog.find((c) => c.skill === gap.skill) || {
      skill: gap.skill,
      provider: 'Coursera / Docs',
      title: `${gap.skill} Applied Specialization & Documentation`,
      hours: 10,
      level: 'Intermediate',
      url: `https://www.coursera.org/search?query=${encodeURIComponent(gap.skill)}`,
      youtubeQuery: `${gap.skill} full tutorial for developers`,
      miniProject: `Build a focused hands-on module demonstrating ${gap.skill} integrated with your portfolio project.`,
    };

    const week = Math.min(4, Math.floor(index / 2) + 1);
    return {
      id: `lp-${index + 1}`,
      week,
      priority: gap.priority,
      ...course,
      youtubeUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(course.youtubeQuery)}`,
    };
  });

  // Ensure at least 2 reinforcement items if user already matches nearly everything
  if (items.length === 0) {
    items.push({
      id: 'lp-cap-1',
      week: 1,
      priority: 'Capstone',
      skill: 'System Design',
      provider: 'Coursera',
      title: 'Production Architecture & Load-Testing Capstone',
      hours: 12,
      level: 'Advanced',
      url: 'https://www.coursera.org/search?query=system+design',
      youtubeQuery: 'system design interview architecture scaling',
      youtubeUrl: 'https://www.youtube.com/results?search_query=system+design+interview+architecture+scaling',
      miniProject: `Ship a production-hardened ${occ.title} capstone with CI/CD, observability metrics, and architecture RFC.`,
    });
  }

  const totalHours = items.reduce((sum, item) => sum + item.hours, 0);
  return {
    occupation: occ,
    missingEssentialCount: missingEssential.length,
    totalHours,
    weeks: [1, 2, 3, 4]
      .map((w) => ({
        week: w,
        focus:
          w === 1
            ? 'Core Foundations & Environment'
            : w === 2
              ? 'Applied Stack & Data Layer'
              : w === 3
                ? 'Production Tooling & Cloud'
                : 'Integration & Portfolio Capstone',
        items: items.filter((i) => i.week === w),
      }))
      .filter((w) => w.items.length > 0),
  };
}

export function generateInterviewQuestions(resumeText, occupationId, userSkills) {
  const occ = occupations.find((o) => o.id === occupationId) || occupations[0];
  const userSet = new Set(userSkills);
  const missingEss = occ.essentialSkills.filter((s) => !userSet.has(s));
  const matchedEss = occ.essentialSkills.filter((s) => userSet.has(s));

  const projectLines = resumeText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.includes('|') || /^[-•*]\s+/.test(l))
    .slice(0, 4);
  const projectHint = projectLines[0]?.replace(/^[-•*]\s+/, '') || `your recent ${matchedEss[0] || 'software'} project`;

  const gap1 = missingEss[0] || occ.optionalSkills[0] || 'System Design';
  const gap2 = missingEss[1] || occ.essentialSkills[1] || 'Automated Testing';
  const core1 = matchedEss[0] || occ.essentialSkills[0];

  return [
    {
      id: 'q1',
      type: 'Resume Deep-Dive',
      targetSkill: core1,
      question: `Walk me through the architecture and key trade-offs you made in "${projectHint}". If traffic increased 10x tomorrow, what component would bottleneck first and how would you fix it?`,
      rubricFocus: ['Architecture clarity', 'Bottleneck identification', 'Concrete metrics'],
    },
    {
      id: 'q2',
      type: 'Gap Skill Probe',
      targetSkill: gap1,
      question: `For a ${occ.title} role, ${gap1} is essential. Explain how you would apply ${gap1} in a production workflow, including one common failure mode and how you would prevent or debug it.`,
      rubricFocus: ['Conceptual accuracy', 'Practical workflow', 'Failure handling'],
    },
    {
      id: 'q3',
      type: 'Gap Skill Probe',
      targetSkill: gap2,
      question: `Suppose you are onboarding onto a ${occ.title} codebase where ${gap2} is currently missing or immature. What concrete steps would you take in your first two weeks to introduce ${gap2} safely?`,
      rubricFocus: ['Incremental rollout', 'Best practices', 'Measurable impact'],
    },
    {
      id: 'q4',
      type: 'Technical Problem Solving',
      targetSkill: occ.essentialSkills[2] || core1,
      question: `Describe how you ensure data integrity, reliability, and observability when building a feature with ${occ.essentialSkills.slice(0, 3).join(', ')}.`,
      rubricFocus: ['Edge cases', 'Validation & monitoring', 'System thinking'],
    },
    {
      id: 'q5',
      type: 'Behavioral (STAR)',
      targetSkill: 'Collaboration & Ownership',
      question: `Tell me about a time a project requirement changed late or a critical bug surfaced right before a deadline. What was your exact action and measurable outcome?`,
      rubricFocus: ['Situation & Task', 'Individual Action', 'Quantified Result'],
    },
  ];
}

export function evaluateAnswerDeterministic(questionObj, answerText) {
  const words = answerText.trim().split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const lower = answerText.toLowerCase();

  const hasNumbers = /\d+%|\d+\s*(ms|s|users|requests|x|records|minutes|hours)|\d+/i.test(answerText);
  const hasStarSignals = /\b(situation|task|action|result|because|therefore|specifically|first|then|outcome|learned)\b/i.test(lower);
  const mentionsSkill = questionObj.targetSkill
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .some((tok) => tok.length > 2 && lower.includes(tok));
  const hasTradeoffWords = /\b(trade-off|tradeoff|latency|throughput|index|cache|retry|test|monitor|bottleneck|scale|rollback|schema)\b/i.test(lower);

  let accuracy = 2;
  if (mentionsSkill) accuracy += 1;
  if (hasTradeoffWords) accuracy += 1;
  if (wordCount >= 45 && mentionsSkill && hasTradeoffWords) accuracy += 1;
  accuracy = Math.min(5, accuracy);

  let clarity = 2;
  if (wordCount >= 25) clarity += 1;
  if (wordCount >= 55 && wordCount <= 260) clarity += 1;
  if (hasStarSignals) clarity += 1;
  clarity = Math.min(5, clarity);

  let depth = 1;
  if (wordCount >= 30) depth += 1;
  if (hasNumbers) depth += 1;
  if (hasTradeoffWords) depth += 1;
  if (hasNumbers && hasTradeoffWords && wordCount >= 60) depth += 1;
  depth = Math.min(5, depth);

  const overall = Number(((accuracy + clarity + depth) / 3).toFixed(1));

  const strengths = [];
  const improvements = [];
  if (mentionsSkill) strengths.push(`Directly addressed ${questionObj.targetSkill}.`);
  else improvements.push(`Explicitly anchor your explanation in ${questionObj.targetSkill} terminology and concrete primitives.`);

  if (hasTradeoffWords) strengths.push('Included engineering trade-offs or operational considerations.');
  else improvements.push('Discuss at least one failure mode, bottleneck, or architectural trade-off.');

  if (hasNumbers) strengths.push('Backed claims with measurable numbers/outcomes.');
  else improvements.push('Quantify your impact (e.g., latency reduced by X%, test coverage raised to Y%, or N requests handled).');

  if (wordCount < 35) improvements.push('Expand your answer to ~60–120 words using Situation → Action → Technical Mechanism → Outcome.');

  const modelAnswer =
    questionObj.type === 'Behavioral (STAR)'
      ? `In my capstone project (Situation), a schema mismatch broke API responses 24 hours before demo (Task). I isolated the failing serializer with integration tests, added strict Pydantic/Zod validation, and rolled out a backward-compatible migration (Action). This eliminated 100% of 500 errors across 400+ test requests and kept our launch on schedule (Result).`
      : `When implementing ${questionObj.targetSkill}, I start by defining clear contracts and failure boundaries. First, I isolate the core workflow with automated checks and observability metrics; second, I guard against common bottlenecks—such as unindexed queries, missing retries, or unbounded payloads—using caching or staged validation. In practice, this approach keeps p95 latency predictable and makes regressions immediately visible in CI.`;

  return {
    scores: {
      technicalAccuracy: accuracy,
      clarity,
      depthAndStar: depth,
      overall,
    },
    strengths,
    improvements,
    modelAnswer,
    evaluatedBy: 'PathForge Deterministic Rubric Engine',
  };
}
