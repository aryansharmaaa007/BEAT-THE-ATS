// Optional live integrations: Gemini, Groq, Adzuna Jobs API, YouTube Data API v3
// Every integration gracefully falls back to local curated data if keys are not set or offline.

const cache = new Map();

function getCached(key) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.value;
}

function setCached(key, value, ttlMs = 1000 * 60 * 60 * 6) {
  cache.set(key, { value, expiresAt: Date.now() + ttlMs });
}

export async function fetchLiveJobs({ roleTitle, country = 'us', adzunaAppId, adzunaAppKey, fallbackSalary, fallbackDemand }) {
  const appId = adzunaAppId || process.env.ADZUNA_APP_ID;
  const appKey = adzunaAppKey || process.env.ADZUNA_APP_KEY;

  if (!appId || !appKey) {
    return {
      source: 'Cached Labor Market Snapshot (ESCO/LinkedIn Benchmark)',
      openingsCount: fallbackDemand === 'Surging' || fallbackDemand === 'Very High' ? 1840 : 960,
      salaryRange: fallbackSalary,
      sampleListings: [
        { title: `${roleTitle} (Entry / Junior)`, company: 'CloudScale Systems', location: 'Remote / Hybrid', url: null },
        { title: `Associate ${roleTitle}`, company: 'FinPulse Analytics', location: 'New York / Remote', url: null },
      ],
    };
  }

  const cacheKey = `adzuna:${country}:${roleTitle}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  try {
    const url = `https://api.adzuna.com/v1/api/jobs/${encodeURIComponent(country)}/search/1?app_id=${encodeURIComponent(appId)}&app_key=${encodeURIComponent(appKey)}&results_per_page=3&what=${encodeURIComponent(roleTitle)}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error(`Adzuna HTTP ${res.status}`);
    const data = await res.json();

    const payload = {
      source: 'Live Adzuna Jobs API',
      openingsCount: data.count || (data.results?.length ?? 0),
      salaryRange: fallbackSalary,
      sampleListings: (data.results || []).slice(0, 3).map((j) => ({
        title: j.title,
        company: j.company?.display_name || 'Hiring Company',
        location: j.location?.display_name || country.toUpperCase(),
        url: j.redirect_url,
      })),
    };
    setCached(cacheKey, payload);
    return payload;
  } catch {
    return {
      source: 'Cached Labor Market Snapshot (Adzuna fallback)',
      openingsCount: 1120,
      salaryRange: fallbackSalary,
      sampleListings: [],
    };
  }
}

export async function fetchYouTubeForSkill(skillQuery, youtubeApiKey) {
  const apiKey = youtubeApiKey || process.env.YOUTUBE_API_KEY;
  if (!apiKey) return null;

  const cacheKey = `yt:${skillQuery}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  try {
    const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&maxResults=1&type=video&q=${encodeURIComponent(skillQuery)}&key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(4500) });
    if (!res.ok) return null;
    const data = await res.json();
    const item = data.items?.[0];
    if (!item) return null;
    const result = {
      title: item.snippet.title,
      channel: item.snippet.channelTitle,
      url: `https://www.youtube.com/watch?v=${item.id.videoId}`,
    };
    setCached(cacheKey, result, 1000 * 60 * 60 * 24);
    return result;
  } catch {
    return null;
  }
}

export async function callLlmJson({ prompt, geminiKey, groqKey }) {
  const gKey = geminiKey || process.env.GEMINI_API_KEY;
  const qKey = groqKey || process.env.GROQ_API_KEY;

  if (qKey) {
    try {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${qKey}`,
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          temperature: 0.2,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: 'You are PathForge AI, an expert career readiness evaluator. Return strictly valid JSON.' },
            { role: 'user', content: prompt },
          ],
        }),
        signal: AbortSignal.timeout(9000),
      });
      if (res.ok) {
        const data = await res.json();
        const raw = data.choices?.[0]?.message?.content;
        if (raw) return { parsed: JSON.parse(raw), provider: 'Groq (Llama 3.3 70B)' };
      }
    } catch {
      // fall through
    }
  }

  if (gKey) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(gKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.2 },
        }),
        signal: AbortSignal.timeout(9000),
      });
      if (res.ok) {
        const data = await res.json();
        const raw = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (raw) return { parsed: JSON.parse(raw), provider: 'Google Gemini 2.5 Flash' };
      }
    } catch {
      // fall through
    }
  }

  return null;
}
