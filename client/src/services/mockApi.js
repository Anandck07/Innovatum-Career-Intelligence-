/* ──────────────────────────────────────────────────────
   Mock API layer — mirrors future REST endpoints.
   Replace each function body with real axios calls when
   the Express/MongoDB backend is ready.
   ────────────────────────────────────────────────────── */

import {
  assessments as _assessments,
  careers,
  successStories,
  faqItems,
} from "../data/mockData";

// Deep-clone helper to avoid mutating the original data
const clone = (d) => JSON.parse(JSON.stringify(d));

// Simulated network delay (ms)
const delay = (ms = 300) => new Promise((r) => setTimeout(r, ms));

// In-memory store (mutable copy)
let assessments = clone(_assessments);

/* ── Assessments ─────────────────────────────────────── */

export async function fetchAssessments() {
  await delay();
  return clone(assessments);
}

export async function fetchAssessmentById(id) {
  await delay(200);
  const a = assessments.find((x) => x.id === id);
  if (!a) throw new Error("Assessment not found");
  return clone(a);
}

export async function createAssessment({ title, category, difficulty, questions, duration }) {
  await delay(400);
  const newA = {
    id: `a${Date.now()}`,
    title,
    category,
    difficulty,
    questions: Number(questions),
    duration: Number(duration),
    candidates: [],
    createdAt: new Date().toISOString().slice(0, 10),
  };
  assessments = [newA, ...assessments];
  return clone(newA);
}

export async function inviteCandidate(assessmentId, { name, email }) {
  await delay(300);
  const a = assessments.find((x) => x.id === assessmentId);
  if (!a) throw new Error("Assessment not found");
  const candidate = {
    id: `c${Date.now()}`,
    name,
    email,
    status: "invited",
    score: null,
  };
  a.candidates.push(candidate);
  return clone(candidate);
}

export async function simulateTest(assessmentId, candidateId) {
  await delay(800);
  const a = assessments.find((x) => x.id === assessmentId);
  if (!a) throw new Error("Assessment not found");
  const c = a.candidates.find((x) => x.id === candidateId);
  if (!c) throw new Error("Candidate not found");
  c.status = "completed";
  c.score = Math.floor(Math.random() * 41) + 60; // 60-100
  return clone(c);
}

/* ── Careers ─────────────────────────────────────────── */

// In-memory applications store: { jobId, applicantName, email, phone, resume, coverLetter, status, appliedAt }
let applications = [];

export async function fetchCareers() {
  const { default: api } = await import("./api");
  const { data } = await api.get("/admin/careers");
  return data;
}

export async function applyToJob({ jobId, userId, applicantName, email, phone, resume, coverLetter }) {
  await delay(500);
  if (applications.find((a) => a.jobId === jobId && a.userId === userId)) {
    throw new Error("You have already applied for this role.");
  }
  const application = {
    id: `app${Date.now()}`,
    jobId,
    userId,
    applicantName,
    email,
    phone,
    resume,
    coverLetter,
    status: "Under Review",
    appliedAt: new Date().toISOString().slice(0, 10),
  };
  applications = [application, ...applications];
  return clone(application);
}

export async function fetchMyApplications(userId) {
  await delay(300);
  const myApps = applications.filter((a) => a.userId === userId);
  return myApps.map((a) => ({
    ...a,
    job: careers.find((j) => j.id === a.jobId) || null,
  }));
}

/* ── Success Stories ─────────────────────────────────── */

export async function fetchSuccessStories() {
  await delay(200);
  return clone(successStories);
}

/* ── FAQ ─────────────────────────────────────────────── */

export async function fetchFaq() {
  await delay(150);
  return clone(faqItems);
}

/* ── Real-time stubs (Phase 2) ───────────────────────── */

/**
 * Placeholder: in Phase 2 connect a WebSocket to receive
 * live assessment updates for >5000 concurrent users.
 *
 * Usage:
 *   const unsub = subscribeAssessmentUpdates(assessmentId, (event) => { ... });
 *   unsub(); // cleanup
 */
export function subscribeAssessmentUpdates(_assessmentId, _onEvent) {
  // eslint-disable-next-line no-console
  console.info("[mock] WebSocket subscription stub — no-op in MVP");
  return () => {};
}
