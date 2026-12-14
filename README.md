# PathForge AI — Unified Career Readiness, Skill-Gap & Interview Copilot

PathForge AI is a full-stack career-readiness prototype combining an **AI Resume Analyzer**, **Career Recommendation Engine**, **Personalized Learning Path Generator**, and **AI Interview Preparation Assistant** into one end-to-end pipeline.

## Quick Start

```bash
npm install
npm run dev
```

- **Frontend (Vite + React + Tailwind):** `http://localhost:5173`
- **Backend API (Express):** `http://localhost:3001`

To run as a single production server:
```bash
npm run build
npm start
```

## Optional Live API Keys

PathForge AI works **100% offline out-of-the-box** using its local ESCO/O*NET skill taxonomy, TF-IDF + cosine-similarity matching engine, and curated Coursera/labor-market datasets. You can optionally add live API keys in `.env` (see `.env.example`) or directly in the in-app **API Keys** settings modal:
- `GEMINI_API_KEY` or `GROQ_API_KEY` — live LLM bullet rewriting & interview coaching
- `ADZUNA_APP_ID` + `ADZUNA_APP_KEY` — live regional job openings
- `YOUTUBE_API_KEY` — live YouTube Data API v3 tutorial links
