# CareerPilot AI — Intelligent Career Platform

CareerPilot AI is a full-stack, cloud-deployed, installable Android application designed to bridge the gap between a candidate's resume and their target career goals. The app features AI-powered resume scoring, skill-gap analysis, dynamic learning roadmaps, real-time job market matching, and trend analysis.

## Live Application
- **Production Web App:** [https://careerpilot-nine.vercel.app](https://careerpilot-nine.vercel.app)
- **Production Backend API:** [https://careerpilot-g6jk.onrender.com](https://careerpilot-g6jk.onrender.com)
- **API Documentation (Swagger):** [https://careerpilot-g6jk.onrender.com/docs](https://careerpilot-g6jk.onrender.com/docs)

---

## Technical Stack & Architecture

### 1. Frontend Client
- **Framework:** React.js (via Vite)
- **Styling:** Tailwind CSS (premium dark-mode glassmorphic UI)
- **Icons:** Lucide React
- **Mobile Integration:** Progressive Web App (PWA) configured with service workers and manifest options, packaged as a native Android APK via PWABuilder.

### 2. Backend API
- **Framework:** FastAPI (Python)
- **Database ORM:** SQLAlchemy with SQLite for local dev & caching
- **Authentication:** JWT (JSON Web Tokens) security flow with password hashing (`passlib` + `sha256_crypt`)

### 3. AI & Analytics Core
- **Resume Parser:** PyMuPDF (`fitz`) for PDF extraction
- **Natural Language Processing (NLP):** SpaCy NLP pipeline for scanning, identifying, and matching technical skills
- **Matching Algorithm:** TF-IDF (Term Frequency-Inverse Document Frequency) + Cosine Similarity scoring
- **External API Engines:** Dynamic fetches of live remote opportunities from **RemoteOK** and **Remotive** APIs

---

## Features

- **🔒 Premium Authentication:** Safe login/registration with secure JWT session tokens and a visible show/hide password toggle.
- **📄 AI Resume Scorer:** Instant PDF parsing that checks resume structure, extracts skill tags, and evaluates a profile strength percentage.
- **🎯 Career Recommendation Engine:** Uses TF-IDF cosine similarity to match the extracted resume profile against target industry roles.
- **🛣️ Interactive Learning Roadmap:** Auto-generates step-by-step learning modules matching your skill gap, with click-to-complete progress tracking and visual statistics.
- **💼 Real-Time Job Board:** Lists active, live remote jobs, showing custom fit percentages based on the user's specific skill set. Includes real-time location filtering and bookmarks.
- **📈 Market Analytics & Salary Trends:** Aggregates live job postings to calculate average salary growth (LPA metrics), top city distributions, and in-demand skills dynamically.

---

## Local Development & Setup

### Prerequisites
- Python 3.10+
- Node.js 18+

### Running the Backend
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install Python dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. Start the Uvicorn server:
   ```bash
   uvicorn main:app --reload --host 127.0.0.1 --port 8000
   ```

### Running the Frontend
1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the dev server:
   ```bash
   npm run dev
   ```
4. Access the client at `http://localhost:3000`.

---

## Deployment Configuration
- **Backend Deployment:** Render Web Service (configured for Python 3 with base root directory `/backend`).
- **Frontend Deployment:** Vercel (root folder `/frontend` with `vercel.json` rewrites redirecting client `/api/*` requests to the Render cloud API endpoint).
