# Brainovision LMS — Complete Platform & Curriculum Inventory

This document summarizes everything currently built and configured in the **Brainovision LMS** workspace (`backend/` + `frontend/`).

---

## 1. Architecture & Technology Stack

| Layer | Technologies Used | Location |
| --- | --- | --- |
| **Frontend UI** | React 18 (`18.3.1`), Vite (`5.4.11`), Tailwind CSS (`3.4.17`), `lucide-react` | `frontend/src/` |
| **Static Course Library** | `1,150` standalone HTML lesson pages + master views + portals (`Cambria`, Sky Blue / Royal Blue / White theme) | `frontend/public/` & `frontend/dist/` |
| **Backend API** | Node.js (ESM), Express (`4.21.2`), `cors`, `dotenv`, `multer`, `csv-parse` | `backend/src/` |
| **Authentication & Mail** | JWT (`jsonwebtoken`), password & OTP hashing (`bcryptjs`), SMTP Email (`nodemailer`) | `backend/src/routes/auth.js`, `backend/src/utils/emailService.js` |
| **Database** | MySQL (`mysql2` promise pool, `12` auto-initialized & auto-synced tables) | `backend/src/config/db.js` |

---

## 2. Course Catalog & Curriculum Inventory (`10` Programs)

Seeded from `backend/src/config/seedData.js`, synced to MySQL on boot via `syncCatalogPrograms(db)` in `backend/src/config/db.js`, and mirrored in `frontend/src/data/programsData.js`:

### A. Deep Multi-Module Interactive & Textbook Tracks
1. **Advanced AI Generalist Program – Agentic AI Systems** (`id: agentic-ai`)
   - **Portal:** `/agentic-ai/index.html` (`24` Modules across `8` Learning Phases, `24 Weeks / 240 Hours`, `549` HTML files total)
   - **Structure:** Every individual syllabus topic has its own `partN.html` lesson file + `all.html` master view (`524` dedicated per-topic files + `24` module master views + `1` portal index):
     - **Phase 1 (Weeks 1–3):** Module 01 (*Introduction & Evolution of AI*), Module 02 (*Python Programming for AI Engineering* — 21 topics from Setup & Variables to Async, Pydantic & Git), Module 03 (*Mathematics, Statistics & Data Foundations* — Vectors, Matrices, Cosine Similarity, Bayes, Gradient Descent, Softmax, NumPy/Pandas)
     - **Phase 2 (Weeks 4–6):** Module 04 (*Machine Learning Fundamentals*), Module 05 (*Deep Learning & Neural Networks*), Module 06 (*Natural Language Processing & Embeddings* — Cleaning, Stopwords, Stemming/Lemmatization, TF-IDF, Word2Vec, Seq2Seq, custom Sky-Blue visual diagrams)
     - **Phase 3 (Weeks 7–9):** Module 07 (*Transformers & LLMs*), Module 08 (*LLM App Dev & Prompt Engineering*), Module 09 (*SLMs, Fine-Tuning LoRA/QLoRA, Quantization & Local Ollama/llama.cpp*)
     - **Phase 4 (Weeks 10–12):** Module 10 (*AI Agent Fundamentals & Scratch Agents Without Frameworks*), Module 11 (*Tool Calling, JSON Schema & Idempotency*), Module 12 (*Agent Workflows, Planning & ReAct Reasoning*)
     - **Phase 5 (Weeks 13–15):** Module 13 (*Agent Memory & Context Engineering*), Module 14 (*RAG & Knowledge Engineering*), Module 15 (*Advanced RAG & Agentic RAG — HyDE, CRAG, Self-RAG, GraphRAG, Ragas*)
     - **Phase 6 (Weeks 16–18):** Module 16 (*Agent Development Frameworks — LangChain, LangGraph, CrewAI, AutoGen, OpenAI Agents SDK, Google ADK*), Module 17 (*Multi-Agent Systems*), Module 18 (*MCP, A2A Protocols & Computer-Use Agents*)
     - **Phase 7 (Weeks 19–21):** Module 19 (*AI Evaluation & Observability*), Module 20 (*Responsible AI, Security & Red Teaming*), Module 21 (*Deployment, FastAPI, Docker, AWS & vLLM Inference / KV Caching*)
     - **Phase 8 (Weeks 22–24):** Module 22 (*Multimodal AI, Voice, OCR & n8n*), Module 23 (*Emerging AI: World Models, VLA Robotics, Neuro-Symbolic*), Module 24 (*Industry-Level Capstone Project & Viva*)

2. **Generative AI and Large Language Models** (`id: gen-ai`)
   - **Portal:** `/gen-ai/index.html` (`11` Modules, `12 Weeks / 120 Hours`, `246` HTML files total)
   - **Coverage:** Progresses cleanly from AI Evolution, Python, Math, ML, Deep Learning & NLP up through Transformers & LLMs, Prompt Engineering, SLMs & LoRA/QLoRA Fine-Tuning, RAG & Vector Databases, and Multimodal GenAI Deployment (`234` dedicated topic files + `11` master views + index).

3. **Python with AI, Machine Learning & Deep Learning** (`id: python-ai-ml-dl`)
   - **Portal:** `/python-ai-ml-dl/index.html` (`6` Modules, `10 Weeks / 100 Hours`, `114` HTML files total)
   - **Coverage:** AI Foundations, Python Engineering, Math & Stats, Supervised & Unsupervised ML (Scikit-Learn), Deep Learning (Perceptrons, Backprop, CNNs, RNNs/LSTM/GRU, Autoencoders/GANs), and PyTorch, NLP & Computer Vision Applications (`107` dedicated topic files + `6` master views + index).

4. **Python for Data Science** (`id: python-ds`)
   - **Portal:** `/python-ds/index.html` (`6` Modules, `8 Weeks / 80 Hours`, `66` HTML files total)
   - **Coverage:** Core Python & Data Structures for DS, Applied Math & Statistics, NumPy Numerical Computing, Pandas Wrangling & Time-Series, Exploratory Data Analysis (EDA) & Matplotlib/Seaborn Visualization, and Scikit-Learn Predictive Analytics Capstone (`59` dedicated topic files + `6` master views + index).

5. **Full Stack Web Development with MERN** (`id: mern-stack`)
   - **Portal:** `/mern-stack/index.html` (`7` Modules, `14 Weeks / 140 Hours`, `94` HTML files total)
   - **Built From:** Added **Module 01 (HTML5, CSS3 & Modern ES6+ JavaScript — 8 parts)** plus **86 total textbook unit files** parsed directly from `MongoDB_Textbook.docx`, `ExpressJS_Textbook.docx`, and `ReactJS_Textbook.docx`:
     - Module 01: HTML5, CSS3 & Modern JavaScript (`8` units + interactive Task Tracker)
     - Module 02: MongoDB Foundations, Data & CRUD (`13` units)
     - Module 03: MongoDB Querying, Indexing, Aggregation & Atlas Cloud (`26` units including 5 MongoDB projects)
     - Module 04: Backend Foundations, Node.js & Express.js (`9` units)
     - Module 05: Express Routing, MongoDB CRUD & Postman Testing (`13` units)
     - Module 06: React.js Foundations, JSX, Components & Hooks (`8` units)
     - Module 07: React Router, API Integration, Context & Portfolio Capstone (`9` units)

6. **Java Full Stack Development** (`id: java-fullstack`)
   - **Portal:** `/java-fullstack/index.html` (`5` Modules, `14 Weeks / 140 Hours`, `64` HTML files total)
   - **Protected Video + Study Notes Curriculum (`58` Recorded HD Video Sessions):**
     - Module 01: Core Java Programming & JDBC (`18` video sessions + `9` Core Java Assignment `.docx` previews inside an in-LMS modal)
     - Module 02: Advanced Java: JDBC, Servlets & JSP (`10` video sessions)
     - Module 03: Hibernate ORM & HQL/HCQL (`8` video sessions + `Hibernate Jars.rar` resource download)
     - Module 04: Spring Framework: IoC, Collections, JDBC & MVC (`8` video sessions)
     - Module 05: Spring Boot, REST APIs, React/Angular Integration & Microservices (`14` video sessions)
   - **Player Security Hardening:** External Drive links and folder buttons are removed; videos play inside a sandboxed player (`allow-scripts allow-same-origin allow-presentation`, blocking pop-outs), right-click is disabled on the player container, and a top-right corner overlay shield blocks Drive pop-out redirects.

### B. Additional Catalog Tracks in LMS
7. **AWS Cloud Computing and DevOps Engineering** (`id: aws-devops`) — `/aws-devops/index.html` (`14` HTML files including `day-1/` multi-part Cloud & DevOps lessons)
8. **Python Full Stack Development** (`id: python-fullstack`) — `/python-fullstack/index.html`
9. **Design Thinking and UI/UX Strategy** (`id: design-thinking`) — `/design-thinking/index.html`
10. **Mobile App Development (React Native & Flutter)** (`id: app-development`) — `/app-development/index.html`

---

## 3. Frontend Application Features (`frontend/src/`)

| Component / Page | Purpose & Key Capabilities |
| --- | --- |
| **Navbar (`components/Navbar.jsx`)** | Institutional header strip, live cross-course & module search bar, quick-jump topic strip (`AI Generalist`, `Gen AI & LLMs`, `Python AI / ML / DL`, `Python Data Science`, `Python Variables`, `NLP & Embeddings`, `Transformers & LLMs`, `Agents From Scratch`, `RAG & Agentic RAG`, `AWS & DevOps`, `MERN Stack`, `HTML / CSS / JS`, `Java Full Stack`) |
| **Home Page (`pages/HomePage.jsx`)** | GeeksforGeeks-style search hero, 4 learning action pillars, AI Generalist featured learning roadmap sidebar, category-filterable Course Directory cards, platform stats, and CTA strip |
| **Courses & Modals (`ProgramsPage.jsx`, `ProgramModal.jsx`)** | Category filters, course cards with stack tags, detailed syllabus preview modal listing all modules & direct launch for enrolled students |
| **Authentication & Onboarding (`LoginPage.jsx`, `RegisterPage.jsx`, `WaitingRoomPage.jsx`)** | Student registration (Roll No, College, Degree, Branch, Year, requested cohorts), Login for Students (email + password) & Admin (strict OTP via email), and live approval Waiting Room |
| **Student Dashboard (`pages/StudentDashboard.jsx`)** | 5 tabs: **Programs** (GeeksforGeeks 2-pane curriculum reader + module progress tracking), **Quizzes** (timed auto-graded assessments with countdown & explanations), **Assignments** (split-pane Coding IDE & repo submission + grading feedback), **Certificates**, and **Profile** |
| **Admin Dashboard (`pages/AdminDashboard.jsx`)** | Full administrative console with tabs (`overview`, `requests`, `students`, `bulk-csv`, `programs`, `quizzes`, `assignments`, `settings`): single & bulk student access approval/rejection, CSV bulk student import (up to 500 students + batch logs), program/module CRUD (`AdminProgramsPanel.jsx`), quiz builder (`AdminQuizzesPanel.jsx`), assignment & submission grading (`AdminAssignmentsPanel.jsx`), and live SMTP email configuration/testing |

---

## 4. Security & Authentication (`backend/src/`)

- **JWT Session Auth** (`middleware/auth.js`): Role-based `requireAuth` & `requireAdmin` protecting student, admin, and course mutation endpoints.
- **Admin Email OTP Enforcement** (`routes/auth.js` + `utils/emailService.js`):
  - Restricted strictly to configured `ADMIN_EMAIL` (`it@brainovision.in`).
  - `6`-digit OTP generated via `crypto.randomInt`, stored hashed with `bcrypt` (`otp_plain_preview` kept `NULL` — never displayed in the browser UI).
  - Strictly valid for **2 minutes (`expiresMinutes = 2`)** and invalidated after **5 failed attempts** or prior resend.
- **Student Approval Workflow**: New registrations enter `pending` status (`WaitingRoomPage`) until approved by Admin via single/bulk request review or imported directly via CSV/manual creation.

---

## 5. MySQL Database Schema (`12` Tables in `backend/src/config/db.js`)

| Table | Role |
| --- | --- |
| `users` | Student & Admin accounts, college details, role, approval status (`pending`/`approved`/`rejected`) |
| `admin_otps` | Hashed single-use Admin 2-minute OTPs, attempt counter, expiry & SMTP delivery info |
| `programs` | Program metadata (`id`, `title`, `tagline`, `duration`, `level`, `program_url`, `tech_stack_json`, etc.) |
| `program_modules` | Ordered syllabus modules linked per `program_id` with `topics_json`, `practical`, and `lesson_url` |
| `enrollments` | Student-to-program grants, `completed_modules_json`, and calculated `progress_pct` |
| `quizzes` / `quiz_questions` / `quiz_attempts` | Timed assessments, MCQs + explanations + marks, and persisted attempt history |
| `assignments` / `assignment_submissions` | Coding/project/theory tasks, starter code, student code/GitHub submissions & Admin marks/feedback |
| `csv_import_batches` | Audit log of bulk CSV student imports (`total_rows`, inserted, updated, failed) |
| `app_settings` | Persistent LMS configuration (including SMTP host/port/credentials) |

---

## 6. Backend REST API Reference (`44` Total Routes)

- **Health:** `GET /api/health`
- **Auth (`/api/auth`):** `POST /register`, `POST /login`, `GET /me`, `POST /admin/send-otp`, `POST /admin/verify-otp`
- **Programs (`/api/programs`):** `GET /`, `GET /:id`, `POST /` (Admin), `PUT /:id` (Admin), `DELETE /:id` (Admin), `POST /:id/modules`, `PUT /:id/modules/:moduleId`, `DELETE /:id/modules/:moduleId`
- **Student (`/api/student`):** `GET /dashboard`, `POST /progress`, `GET /quizzes/:id`, `POST /quizzes/:id/submit`, `POST /assignments/:id/submit`
- **Admin (`/api/admin`):** `GET /overview`, `GET /requests`, `POST /requests/:id/approve`, `POST /requests/:id/reject`, `POST /requests/bulk-action`, `GET /students`, `POST /students`, `PUT /students/:id`, `PUT /students/:id/access`, `DELETE /students/:id`, `GET /students/csv-template`, `POST /students/bulk-csv`, `GET/POST/PUT/DELETE /quizzes`, `GET/POST/PUT/DELETE /assignments`, `GET /submissions`, `PUT /submissions/:id/grade`, `GET/PUT /settings`, `POST /settings/test-smtp`

---

## 7. Quick Verification Summary (Observed Workspace Counts)

- **Total Static HTML Course Pages:** `1,150` HTML files across `frontend/public/` (verified with `0` malformed HTML, `0` broken links, `0` broken images, and `0` JS syntax errors).
- **Production Build Parity (`frontend/dist/`):** `1,199` static files synced with `0` mismatches after `vite build`.
- **Backend Scripts (`backend/src/`):** All `9` `.js` source files pass `node --check`.
