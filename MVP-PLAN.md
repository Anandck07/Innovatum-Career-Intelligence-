# Innoovatum LMS — MVP Architecture & Plan

## Architecture Overview

```
src/
├── data/
│   └── mockData.js            ← All placeholder data + MongoDB schema outlines
├── services/
│   ├── api.js                 ← Axios client (real backend)
│   └── mockApi.js             ← In-memory mock API layer (swap later)
├── components/
│   ├── Navbar.jsx             ← Sidebar toggle button, Assessments/Careers links
│   ├── SideNav.jsx            ← Left sidebar with all navigation sections
│   ├── Footer.jsx             ← Quick links, contact info, copyright
│   ├── ProtectedRoute.jsx     ← Role-based route guard
│   ├── AiChatWidget.jsx       ← Floating AI chat assistant
│   ├── CourseCard.jsx         ← Reusable course display card
│   ├── InfoGrid.jsx           ← Reusable info grid component
│   └── PageHeader.jsx         ← Reusable page header component
├── context/
│   ├── ThemeContext.jsx        ← Light/dark toggle (localStorage + OS preference)
│   └── AuthContext.jsx         ← Auth state (token, user, login/logout)
├── pages/
│   ├── Home.jsx               ← Landing page (hero, features, use cases, testimonials)
│   ├── Dashboard.jsx          ← Student/Instructor dual-role dashboard
│   ├── Courses.jsx            ← Course listing with filters
│   ├── CourseDetails.jsx      ← Single course view with enrollment
│   ├── Assessments.jsx        ← Full workflow: create, invite, simulate, results
│   ├── Careers.jsx            ← Career Intelligence with job cards & stats
│   ├── SuccessStories.jsx     ← Testimonial cards with ratings
│   ├── WhyInnoovatum.jsx      ← Feature grid + stats strip
│   ├── FAQ.jsx                ← Accordion FAQ from mock data
│   ├── Contact.jsx            ← Contact form + info cards
│   ├── QuickLaunch.jsx        ← Test Galaxy, Code Universe, Learning Games
│   ├── QuizPage.jsx           ← Quiz-taking interface
│   ├── Login.jsx              ← Login page (email/OTP)
│   ├── Register.jsx           ← Registration page
│   └── NotFound.jsx           ← 404 page
└── App.jsx                    ← SideNav + Footer layout, all routes
```

### State Management

| Scope | Mechanism | Details |
|---|---|---|
| **Global — Theme** | React Context (`ThemeContext`) | `dark` boolean, `toggle()`, synced with `localStorage` and OS preference |
| **Global — Auth** | React Context (`AuthContext`) | `user`, `login()`, `logout()`, token in `localStorage`, auto-init from `/auth/me` |
| **Page-level** | `useState` / `useEffect` | Each page manages its own loading, data, and form state |
| **Mock data** | In-memory JS store | `mockApi.js` functions return cloned data with simulated delays |

### Tech Stack

| Layer | Technology |
|---|---|
| Framework | React 19 |
| Routing | React Router 7 |
| Styling | Tailwind CSS 4 (with `@theme` custom properties, dark mode via `.dark` class) |
| Build | Vite 7 |
| HTTP Client | Axios |
| Mock API | In-memory JS functions (`mockApi.js`) |
| Backend (future) | Node.js + Express + MongoDB |
| Real-time (future) | WebSocket / Socket.IO |

---

## Routing Plan

| Path | Component | Sidebar | Auth Required |
|---|---|---|---|
| `/` | Home | No | No |
| `/login` | Login | No | No |
| `/register` | Register | No | No |
| `/dashboard` | Dashboard | Yes | No (MVP) |
| `/courses` | Courses | Yes | No |
| `/courses/:id` | CourseDetails | Yes | No |
| `/courses/:id/quiz` | QuizPage | Yes | Yes (student/admin) |
| `/assessments` | Assessments | Yes | No |
| `/careers` | Careers | Yes | No |
| `/success-stories` | SuccessStories | Yes | No |
| `/why-innoovatum` | WhyInnoovatum | Yes | No |
| `/quick-launch` | QuickLaunch | Yes | No |
| `/faq` | FAQ | Yes | No |
| `/contact` | Contact | Yes | No |
| `*` | NotFound | No | No |

### SideNav Sections

1. 📊 Dashboard
2. 📚 Courses
3. 📝 Assessments
4. 💼 Careers
5. 🌟 Success Stories
6. 🏆 Why Innoovatum
7. 🚀 Quick Launch
8. *(divider)*
9. ❓ FAQ
10. ✉️ Contact

---

## MVP Features Delivered (7 of 7)

### 1. Navbar + Theme Toggle + Sidebar
- Logo on the left, theme toggle (light/dark) on the right
- Mobile hamburger icon toggles the SideNav overlay
- Desktop: SideNav always visible as a fixed left panel (240px)
- Nav links: Home, Courses, Assessments, Careers, Dashboard

### 2. Interactive Sections
- **Career Intelligence** (`/careers`) — AI-matched job cards, stats strip (open roles, companies, match score, placements)
- **Success Stories** (`/success-stories`) — Testimonial cards with avatar, quote, star ratings
- **Why Companies Choose Innoovatum** (`/why-innoovatum`) — 6-card feature grid + 4-stat highlights strip

### 3. Assessment Workflow
- **Create** — Form with title, category, difficulty, duration
- **Invite** — Add candidates by name/email (pseudo-UI)
- **Simulate Test** — "Simulate Test" button generates a random score (60–100)
- **Results** — Table with name, email, status badge, score, action column

### 4. FAQ + Contact + Footer
- **FAQ** (`/faq`) — Accordion with expand/collapse, loaded from mock data
- **Contact** (`/contact`) — Info cards (email, phone, location) + contact form with mock submit
- **Footer** — Quick links, contact info, copyright, renders on all pages

### 5. Quick Launch Pad
- **Test Galaxy** — Practice tests (coming soon)
- **Code Universe** — In-browser coding challenges (coming soon)
- **Learning Games** — Gamified micro-lessons (coming soon)
- **Top LMS Features** — AI Proctoring, Live Leaderboards, Certificates, Adaptive Tests

### 6. Side Navigation
- Full left sidebar with icons for all sections
- Active state highlighting via `NavLink`
- Mobile: slides in as overlay with backdrop blur
- Desktop: fixed, always visible

### 7. Top LMS Portal Feature Highlights
- Embedded in Quick Launch page
- AI Proctoring, Live Leaderboards, Certificates, Adaptive Tests
- Also featured in Home page hero and Why Innoovatum page

---

## Mock API → Real Backend Migration Path

### Current Mock Functions → Future REST Endpoints

| Mock Function | HTTP Method | Future Endpoint | Notes |
|---|---|---|---|
| `fetchAssessments()` | GET | `/api/assessments` | List all assessments |
| `fetchAssessmentById(id)` | GET | `/api/assessments/:id` | Single assessment with candidates |
| `createAssessment(data)` | POST | `/api/assessments` | Auth required (instructor/admin) |
| `inviteCandidate(id, data)` | POST | `/api/assessments/:id/invite` | Sends email invitation |
| `simulateTest(aId, cId)` | POST | `/api/assessments/:aId/candidates/:cId/run` | Triggers actual test session |
| `fetchCareers()` | GET | `/api/careers` | List active job postings |
| `fetchSuccessStories()` | GET | `/api/stories` | List success stories |
| `fetchFaq()` | GET | `/api/faq` | List FAQ items |
| `subscribeAssessmentUpdates()` | WebSocket | `ws://host/assessments/:id` | Real-time candidate events |

### Migration Steps

1. **Set up Express routes** matching the endpoint table above
2. **Create MongoDB models** using the schema outlines in `mockData.js`:
   - `Assessment` — title, category, difficulty, questions (ref), duration, createdBy
   - `Candidate` — assessmentId (ref), userId (ref), status, score, timestamps
   - `Career` — title, company, location, type, tags, postedBy, active
3. **Replace mock function bodies** in `mockApi.js` with axios calls:
   ```js
   // Before (mock):
   export async function fetchAssessments() {
     await delay();
     return clone(assessments);
   }

   // After (real):
   export async function fetchAssessments() {
     const { data } = await api.get('/assessments');
     return data;
   }
   ```
4. **Add auth middleware** to protected routes (create, invite, simulate)
5. **Replace WebSocket stub** with Socket.IO:
   ```js
   // mockApi.js → replace subscribeAssessmentUpdates
   import { io } from 'socket.io-client';
   export function subscribeAssessmentUpdates(assessmentId, onEvent) {
     const socket = io(WS_URL);
     socket.emit('join', assessmentId);
     socket.on('candidate-update', onEvent);
     return () => socket.disconnect();
   }
   ```

### MongoDB Schema Outlines

```js
// Assessment
{
  title: String,
  category: String,
  difficulty: { type: String, enum: ["Beginner", "Intermediate", "Advanced"] },
  questions: [{ type: ObjectId, ref: "Question" }],
  duration: Number, // minutes
  createdBy: { type: ObjectId, ref: "User" },
  createdAt: Date
}

// Candidate (Assessment Submission)
{
  assessmentId: { type: ObjectId, ref: "Assessment" },
  userId: { type: ObjectId, ref: "User" },
  status: { type: String, enum: ["invited", "in-progress", "completed"] },
  score: Number,
  startedAt: Date,
  completedAt: Date
}

// Career
{
  title: String,
  company: String,
  location: String,
  type: { type: String, enum: ["Full-time", "Part-time", "Internship", "Contract"] },
  tags: [String],
  postedBy: { type: ObjectId, ref: "User" },
  postedAt: Date,
  active: Boolean
}
```

---

## Real-Time Capability Plan (>5,000 Users)

### MVP (Phase 1) — Stubs Only
- `subscribeAssessmentUpdates()` is a no-op that logs to console
- No WebSocket infrastructure needed

### Phase 2 — Socket.IO Integration
- Server: `socket.io` with Redis adapter for horizontal scaling
- Rooms per assessment ID: candidates join on test start
- Events: `candidate-joined`, `candidate-completed`, `score-updated`
- Client: subscribe in `useEffect`, unsubscribe on cleanup

### Phase 3 — Production Scale
- Redis pub/sub adapter for multi-process Socket.IO
- Sticky sessions via Nginx or load balancer
- Connection pooling: max 5,000 concurrent sockets per node
- Graceful degradation: polling fallback if WebSocket fails
- Monitoring: socket connection count, message throughput dashboards

---

## Phased Plan

### Phase 1 — V1 MVP ✅ (Current)

| Deliverable | Status |
|---|---|
| Project scaffolding (Vite + React + Tailwind) | ✅ Done |
| Navbar with logo + theme toggle | ✅ Done |
| Left SideNav with all sections | ✅ Done |
| Footer with quick links + contact | ✅ Done |
| Assessment workflow (create → invite → test → results) | ✅ Done |
| Careers page with Career Intelligence | ✅ Done |
| Success Stories page | ✅ Done |
| Why Innoovatum page | ✅ Done |
| FAQ accordion page | ✅ Done |
| Contact form page | ✅ Done |
| Quick Launch Pad (Test Galaxy, Code Universe, Games) | ✅ Done |
| Top LMS feature highlights | ✅ Done |
| Mock API layer with in-memory data | ✅ Done |
| Responsive layout + dark mode | ✅ Done |
| Production build passing (0 errors) | ✅ Done |

### Phase 2 — Mock API Integration + Auth

| Deliverable | Status |
|---|---|
| Wire `mockApi.js` functions to real Express endpoints | 🔲 Planned |
| User-state toggle (simulated login without auth gate) | 🔲 Planned |
| WebSocket stubs replaced with Socket.IO client | 🔲 Planned |
| Richer Careers page with AI-based matching UI | 🔲 Planned |
| Assessment timer + auto-submit | 🔲 Planned |
| Candidate email invitation flow (pseudo) | 🔲 Planned |
| Loading states + error boundaries | 🔲 Planned |

### Phase 3 — MongoDB + Roles + Advanced Features

| Deliverable | Status |
|---|---|
| MongoDB schemas (Assessment, Candidate, Career) | 🔲 Planned |
| Role-based access control (student, instructor, admin) | 🔲 Planned |
| Real authentication gating on protected routes | 🔲 Planned |
| Live leaderboards with WebSocket updates | 🔲 Planned |
| Analytics dashboard (scores, trends, percentiles) | 🔲 Planned |
| Test Galaxy — interactive practice test engine | 🔲 Planned |
| Code Universe — in-browser code execution | 🔲 Planned |
| Learning Games — gamified micro-lessons | 🔲 Planned |
| Certificate generation with QR verification | 🔲 Planned |
| CI/CD pipeline + deployment | 🔲 Planned |

---

## Run Instructions

```bash
# Development
cd Innoovatum-LMS/client
npm install
npm run dev          # → http://localhost:5173

# Production build
npm run build        # → dist/
npm run preview      # preview production build locally

# Lint
npm run lint
```

### Key Files to Start With

| Purpose | File |
|---|---|
| App entry + routes | `src/App.jsx` |
| All mock data | `src/data/mockData.js` |
| Mock API functions | `src/services/mockApi.js` |
| Real API client | `src/services/api.js` |
| Theme config | `src/context/ThemeContext.jsx` |
| Tailwind theme | `src/index.css` |
