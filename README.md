# IntervAI — Smart Resume Analyzer & Customizable Mock Interview Platform

A production-oriented MERN stack web application powered by **Google Gemini** (`@google/genai`) and the **Web Speech API**. Upload a resume PDF alongside a target Job Description, receive structured compatibility analysis, run customizable mock interviews with voice-to-text transcription and custom categories, and get deterministic AI-evaluated scorecards with performance tracking over time.

---

## Technology Stack

**Frontend**
- React 19 + Vite
- Tailwind CSS v4 (`@tailwindcss/vite`)
- Framer Motion
- Axios
- React Router DOM
- Lucide React
- Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`)

**Backend**
- Node.js (ESM) + Express.js
- Multer (private disk storage — never exposed via `express.static`)
- `pdf-parse` (with PDF magic-byte verification)
- JWT (`jsonwebtoken`) + `bcryptjs`
- Google OAuth 2.0 (`google-auth-library`)
- CORS + `dotenv`

**Database**
- MongoDB + Mongoose

**AI**
- Google Gemini API via the official Google Gen AI SDK (`@google/genai`) — credentials kept strictly on the backend.

---

## Completed Features

### Phase 1: Foundation, Authentication & Resume Analyzer
- Modular frontend & backend architecture with centralized error handling and validation.
- MongoDB connection and Mongoose schemas (`User`, `ResumeAnalysis`, `CustomCategory`, `InterviewSession`, `Evaluation`).
- Local user registration and login with `bcryptjs` password hashing (12 salt rounds) and JWT authentication.
- Google OAuth 2.0 ID-token verification (`POST /api/auth/google`) + Google Identity Services button.
- Protected frontend routes and owner-verified backend endpoints.
- Private PDF resume upload via Multer (`backend/uploads/`, random UUID filenames, never publicly served) and text extraction via `pdf-parse`.
- Job Description input + Gemini compatibility analysis: match score (0–100), executive summary, matched skills, skill gaps, strengths, actionable recommendations, experience alignment, ATS tips, and interview focus areas.
- Persistent MongoDB history, owner-only authenticated PDF downloads, and cascading deletes.

### Phase 2: Dynamic Interview Configuration & AI Interview Engine
- Built-in default categories: **Core Skill-Based**, **Resume & Project-Based**, **Scenario-Based**, and **Corporate & Adaptability**.
- Enable/disable toggles, per-category question count steppers, difficulty selector (`mixed`, `easy`, `medium`, `hard`), automatic total question calculation, and real-time validation.
- Full CRUD for **custom categories** stored dynamically in MongoDB (no hardcoded category fields).
- Gemini question generator receiving candidate resume, JD, analysis highlights, selected categories, and exact counts.
- Strict backend validation of Gemini JSON output: exact total count, exact category-wise distribution, difficulty normalization, and token-Jaccard duplicate detection with automatic retry.
- Interactive interview room with category badges, question progress stepper, live timer, editable text answer field, **Web Speech API voice-to-text** (microphone permission handling, start/stop controls, live interim transcript streaming, manual editing), auto-save drafts, answer submission, and **session recovery after page refresh**.

### Phase 3: AI Evaluation, Scorecard & Final Integration
- Gemini evaluates every submitted answer across 5 criteria (0–10 scale): Technical Correctness, Relevance, Depth of Understanding, Problem-Solving, and Communication & Clarity.
- **Deterministic backend score calculation** (`backend/src/services/scoringService.js`) — never blindly trusts Gemini's total score:
  - Weights: Technical Correctness **30%**, Relevance **20%**, Depth **20%**, Problem-Solving **15%**, Communication **15%**.
  - Unanswered/skipped questions deterministically receive `0`.
  - Dynamic category-wise performance aggregation supports both built-in and custom categories identically.
- Detailed scorecards displaying overall score ring, criteria averages, category-wise breakdown, strengths, weaknesses, priority improvement areas, personalized recommendations, question-by-question expandable reviews (positive aspects, missing concepts, incorrect concepts, constructive feedback, stronger-answer guidance).
- Performance dashboard & interview history page with score trends, personal best, score deltas, previous comparisons, and active-session resume banner.

---

## Project Folder Structure

```text
ai - mock - interview/
├── backend/
│   ├── package.json
│   ├── .env.example
│   ├── uploads/                    # Private PDF storage (gitignored, never served statically)
│   └── src/
│       ├── server.js               # Entry point & graceful shutdown
│       ├── app.js                  # Express setup, security headers, CORS, routes
│       ├── config/
│       │   ├── db.js               # Mongoose connection
│       │   └── env.js              # Environment loader & validation
│       ├── models/
│       │   ├── User.js
│       │   ├── ResumeAnalysis.js
│       │   ├── CustomCategory.js
│       │   ├── InterviewSession.js
│       │   └── Evaluation.js
│       ├── middleware/
│       │   ├── authMiddleware.js   # JWT verification & req.user attachment
│       │   ├── uploadMiddleware.js # Multer PDF-only private storage
│       │   └── errorMiddleware.js  # Global error & 404 handlers
│       ├── services/
│       │   ├── geminiService.js    # Official @google/genai integration + retries
│       │   ├── pdfService.js       # Magic-byte validation + pdf-parse extraction
│       │   ├── googleAuthService.js# Google OAuth ID token verifier
│       │   └── scoringService.js   # Deterministic weighted score engine
│       ├── controllers/
│       │   ├── authController.js
│       │   ├── resumeController.js
│       │   ├── categoryController.js
│       │   ├── interviewController.js
│       │   └── dashboardController.js
│       ├── routes/
│       │   ├── authRoutes.js
│       │   ├── resumeRoutes.js
│       │   ├── categoryRoutes.js
│       │   ├── interviewRoutes.js
│       │   └── dashboardRoutes.js
│       └── utils/
│           ├── ApiError.js
│           ├── asyncHandler.js
│           ├── constants.js
│           ├── geminiParsers.js    # Strict JSON extraction, schema & duplicate validation
│           ├── jwt.js
│           └── validators.js
├── frontend/
│   ├── package.json
│   ├── vite.config.js
│   ├── index.html
│   ├── .env.example
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── index.css
│       ├── api/                    # Axios client + domain API modules
│       ├── context/AuthContext.jsx
│       ├── hooks/useSpeechRecognition.js
│       ├── components/
│       │   ├── layout/             # AppShell, Sidebar, ProtectedRoute
│       │   ├── common/             # Reusable UI primitives
│       │   ├── resume/             # ResumeDropzone, AnalysisReportView
│       │   ├── interview/          # CategoryConfigCard, CustomCategoryModal, VoiceControlBar, Stepper
│       │   └── evaluation/         # CategoryPerformanceChart, HistoryComparisonChart, QuestionEvaluationCard
│       └── pages/                  # Landing, Login, Register, Dashboard, Analyzer, Setup, Room, Results, History
├── .gitignore
└── README.md
```

---

## API Endpoints

All protected endpoints require `Authorization: Bearer <JWT>`. All user-owned resources enforce owner filtering.

### System & Auth
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Health check, DB connection status, feature flags |
| `GET` | `/api/auth/config` | Public | Public config flags (`googleOAuthEnabled`, `geminiConfigured`, `maxResumeSizeMb`) |
| `POST` | `/api/auth/register` | Public | Register a new local account |
| `POST` | `/api/auth/login` | Public | Authenticate with email & password |
| `POST` | `/api/auth/google` | Public | Verify Google OAuth ID token and sign in / create user |
| `GET` | `/api/auth/me` | JWT | Fetch authenticated user profile |

### Resume Analyzer
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/resumes/analyze` | JWT | Multipart upload (`resume` PDF + `jobDescription`, `title`, `companyName`) |
| `GET` | `/api/resumes` | JWT | List current user's resume analyses |
| `GET` | `/api/resumes/:id` | JWT | Get a single analysis report |
| `GET` | `/api/resumes/:id/file` | JWT | Authenticated owner-only PDF download |
| `DELETE` | `/api/resumes/:id` | JWT | Delete analysis, PDF file, and linked sessions/evaluations |

### Interview Categories
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/categories` | JWT | List 4 built-in default categories + user's custom categories |
| `POST` | `/api/categories` | JWT | Create a custom category |
| `PUT` | `/api/categories/:id` | JWT | Update a custom category |
| `DELETE` | `/api/categories/:id` | JWT | Delete a custom category |

### Interviews & Evaluations
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/interviews` | JWT | List user's interview history |
| `POST` | `/api/interviews/generate` | JWT | Validate config and generate personalized questions via Gemini |
| `GET` | `/api/interviews/:id` | JWT | Load full interview session (supports refresh recovery) |
| `PATCH` | `/api/interviews/:id/answers/:questionId` | JWT | Save draft or submit answer (`text` / `voice` / `mixed`) |
| `PATCH` | `/api/interviews/:id/progress` | JWT | Persist `currentQuestionIndex` |
| `POST` | `/api/interviews/:id/complete` | JWT | Evaluate all answers with Gemini + deterministic backend scoring |
| `GET` | `/api/interviews/:id/results` | JWT | Retrieve scorecard + previous evaluations for comparison |
| `DELETE` | `/api/interviews/:id` | JWT | Delete interview session and linked evaluation |

### Dashboard
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/dashboard/overview` | JWT | Aggregate KPIs, active session, trend data, and category averages |

---

## Database Schema Summary

- **`User`**: `name`, `email` (unique), `passwordHash` (`select: false`), `googleId` (sparse unique), `authProvider` (`local | google | both`), `avatarUrl`, timestamps.
- **`ResumeAnalysis`**: `user`, `title`, `companyName`, `originalFileName`, `storedFileName` (`select: false`), `fileMimeType`, `fileSize`, `pageCount`, `resumeText` (`select: false`), `resumeTextPreview`, `jobDescription`, `analysis` (`matchScore`, `summary`, `matchedSkills`, `skillGaps`, `strengths`, `recommendations`, `experienceAlignment`, `atsFeedback`, `suggestedFocusAreas`), `modelUsed`, `analyzedAt`.
- **`CustomCategory`**: `user`, `key` (unique per user), `name`, `description`, `defaultCount`.
- **`InterviewSession`**: `user`, `resumeAnalysis`, `title`, `targetRole`, `difficulty`, `status`, `categories[]` (snapshot of default + custom config), `totalQuestions`, `answeredCount`, `currentQuestionIndex`, `questions[]` (`questionId`, `order`, `categoryKey`, `categoryName`, `isCustomCategory`, `difficulty`, `prompt`, `intent`, `expectedTopics`, `answerText`, `answerSource`, `timeSpentSeconds`, `answered`, `submittedAt`), `evaluationId`, `overallScore`, `performanceLabel`, `modelUsed`, timestamps.
- **`Evaluation`**: `user`, `interviewSession` (unique), `resumeAnalysis`, `questionEvaluations[]` (`criteriaScores`, deterministic `score`, `positiveAspects`, `missingConcepts`, `incorrectConcepts`, `constructiveFeedback`, `improvementSuggestions`, `strongerAnswerGuidance`), `categoryPerformance[]` (dynamic per category key), `overallScore`, `overallCriteriaAverages`, `performanceLabel`, `summary`, `strengths`, `weaknesses`, `improvementAreas`, `recommendations`, `scoringMethod`, `modelUsed`, `evaluatedAt`.

---

## Environment Variables

### `backend/.env` (see `backend/.env.example`)
| Variable | Required | Description |
| :--- | :--- | :--- |
| `PORT` | No (default `5000`) | Backend HTTP port |
| `NODE_ENV` | No (default `development`) | `development` or `production` |
| `CLIENT_URL` | Yes in prod | Allowed frontend origin(s), comma-separated |
| `MONGODB_URI` | Yes | MongoDB connection string |
| `JWT_SECRET` | Yes | Secret key (minimum 16 characters; use 32+ random chars in prod) |
| `JWT_EXPIRES_IN` | No (default `7d`) | JWT token expiration |
| `GEMINI_API_KEY` | Yes for AI features | Google Gemini API key (backend only) |
| `GEMINI_MODEL` | No (default `gemini-2.5-flash`) | Gemini model name |
| `GOOGLE_CLIENT_ID` | Optional | Google OAuth 2.0 Web Client ID for Google Sign-In |
| `MAX_RESUME_SIZE_MB` | No (default `5`) | Max PDF upload size in MB |

### `frontend/.env` (see `frontend/.env.example`)
| Variable | Required | Description |
| :--- | :--- | :--- |
| `VITE_API_BASE_URL` | No (default `/api`) | Backend API base URL (e.g., `http://localhost:5000/api`) |
| `VITE_GOOGLE_CLIENT_ID` | Optional | Same Google OAuth 2.0 Web Client ID as backend |

---

## Local Setup & Execution

1. **Prerequisites**: Node.js 18+ (tested on v24.15.0) and a running MongoDB instance (local or Atlas).
2. **Configure environment variables**:
   - Edit `backend/.env` and add your `GEMINI_API_KEY` (and optionally `GOOGLE_CLIENT_ID`). Replace `JWT_SECRET` before production deployment.
   - Edit `frontend/.env` and add `VITE_GOOGLE_CLIENT_ID` if enabling Google Sign-In.
3. **Install dependencies** (already installed if working in this workspace):
   ```powershell
   cd backend; npm install
   cd ../frontend; npm install
   ```
4. **Run the backend** (port `5000`):
   ```powershell
   cd backend
   npm run dev
   ```
5. **Run the frontend** (port `5173`):
   ```powershell
   cd frontend
   npm run dev
   ```
6. Open `http://localhost:5173` in your browser.

---

## Deployment Preparation Notes
- Set `NODE_ENV=production`, a strong random `JWT_SECRET`, production `MONGODB_URI`, and exact `CLIENT_URL`.
- Store `GEMINI_API_KEY` in your backend hosting platform's secret manager (never prefix with `VITE_`).
- Build the frontend with `npm run build` (`frontend/dist/`) and configure SPA fallback routing to `index.html`.
- For ephemeral cloud disks (e.g., Render/Railway restarts), consider pairing PDF backup storage with object storage if long-term file downloads are required; parsed text and analyses are already persisted in MongoDB.

---

## Known Limitations
- Live Gemini AI calls require a valid `GEMINI_API_KEY` in `backend/.env`. Without it, the app clearly surfaces a configuration banner and returns a clean `503 GEMINI_NOT_CONFIGURED` response.
- Google OAuth Sign-In requires `GOOGLE_CLIENT_ID` (`backend/.env`) and `VITE_GOOGLE_CLIENT_ID` (`frontend/.env`).
- Scanned image-only PDFs are rejected gracefully because `pdf-parse` extracts embedded text (no OCR).
- Web Speech API voice transcription works best in Chrome, Edge, and Safari; unsupported browsers gracefully fall back to manual text entry.
