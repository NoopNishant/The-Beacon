# The Beacon — Modular CV + NLP Exam-Prep Workspace

Upload raw study notes (images, PDFs, or text), segment text/formulas/diagrams with OpenCV & EasyOCR, generate structured summaries, topic rankings, interactive quizzes & likely exam questions, discover PYQs & related notes with zero-iframe editorial previews, organize notes into Units/Folders, and connect concepts in an interactive Mind Map.

## Project Structure
- `frontend/` — React 18 + Vite + TypeScript + Tailwind CSS + Framer Motion + Zustand + React Flow
- `backend/` — FastAPI + OpenCV + PyMuPDF + EasyOCR + Gemini/OpenAI/Ollama + DuckDuckGo/Trafilatura
- `.env.example` — Environment template (copy to `.env` locally; never commit `.env`)

## Local Development

### 1. Environment
```powershell
Copy-Item .env.example .env
```
Set `LLM_PROVIDER`, `LLM_API_KEY`, and `LLM_MODEL` in `.env`.

### 2. Backend
```powershell
cd backend
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000
```

### 3. Frontend
```powershell
cd frontend
npm install
npm run dev
```

## Hosting (Vercel + Backend)
1. **Frontend on Vercel:** Import this repo in Vercel (root `vercel.json` builds `frontend/` automatically). Add environment variable:
   - `VITE_API_BASE_URL=https://your-backend-url.onrender.com`
2. **Backend on Render / Railway:** Deploy `backend/` using `backend/Procfile` (`uvicorn app.main:app --host 0.0.0.0 --port $PORT`) and set:
   - `LLM_PROVIDER`, `LLM_API_KEY`, `LLM_MODEL`
   - `CORS_ORIGINS=https://your-vercel-app.vercel.app`
