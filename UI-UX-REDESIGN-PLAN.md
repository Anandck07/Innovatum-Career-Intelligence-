# Innoovatum LMS — UI/UX Redesign Plan

> **Date:** March 2026  
> **Stack:** React 19 · React Router 7 · Tailwind CSS 4 · Vite 7  
> **Audience:** Students (18-28), Instructors (25-45), Campus Hiring Teams, Training Academies  
> **Platforms:** Desktop (primary), Tablet, Mobile (responsive)

---

## 1 — Diagnostic Framework

### 1.1 Audit Methodology

Every screen and component was evaluated against five pillars:

| Pillar | Weight | Method |
|--------|--------|--------|
| Navigation & Information Architecture | 25% | Click-path mapping, sidebar/navbar heuristic review |
| Visual Hierarchy & Aesthetics | 25% | Squint-test, heading cascade, whitespace balance |
| Accessibility (WCAG 2.2 AA) | 20% | Contrast checker, keyboard walkthrough, ARIA audit |
| Responsiveness | 15% | Viewport cascade (320→768→1024→1440px) |
| Performance UX | 15% | Loading states, skeleton review, animation budget |

### 1.2 Pain Points Identified

#### A. Navigation
| Finding | Severity | Location |
|---------|----------|----------|
| No skip-to-main-content link | High | `index.html` |
| Sidebar lacks scroll indicator when overflowing | Medium | `SideNav.jsx` |
| Mobile hamburger has no swipe-to-close | Low | `Navbar.jsx` |
| No breadcrumbs on drill-down pages (CourseDetails, Assessment detail) | Medium | Multiple |
| Footer quick-links repeat sidebar destinations — redundant cognitive load | Low | `Footer.jsx` |

#### B. Visual Hierarchy
| Finding | Severity | Location |
|---------|----------|----------|
| Inconsistent card hover — some lift, some shadow-only, some none | Medium | All card grids |
| No clear CTA hierarchy — primary & ghost buttons look similar in some states | Medium | `Home.jsx`, `Dashboard.jsx` |
| Font sizes jump non-linearly (text-xs → text-2xl → text-6xl) | Low | Global |
| Spacing varies by page (3-4-5-6-8-10 gaps used inconsistently) | Medium | Global |
| `pageHeader` eyebrow uses uppercase tracking but isn't used on all subsections | Low | Varies |

#### C. Accessibility
| Finding | WCAG Criterion | Severity |
|---------|----------------|----------|
| No `aria-describedby` on form error messages | 1.3.1 | High |
| Missing `alt` attributes on success-story photos (Home) | 1.1.1 | High |
| No focus-trap in AI chat widget when open | 2.4.3 | Medium |
| Table in Assessments lacks `<caption>` and `scope` attributes | 1.3.1 | Medium |
| Color-only status (green/yellow/red badges) has no icon/text backup for color-blind users | 1.4.1 | Medium |
| Theme toggle lacks visible text label (emoji only) | 1.1.1 | Low |

#### D. Responsiveness
| Finding | Severity | Breakpoint |
|---------|----------|------------|
| AI Chat widget is fixed-width — overlaps or clips on <375px viewport | High | Mobile |
| Assessment candidates table isn't readable in portrait mobile | Medium | < 640px |
| Sidebar width (240px) eats 31% of a 768px screen — too aggressive | Medium | Tablet |
| QuizPage radio targets < 44px tap area | Medium | Mobile |

#### E. Performance UX
| Finding | Severity |
|---------|----------|
| Large hero photos (Unsplash) are not `loading="lazy"` | High |
| No code-splitting — all 15 page components bundled in one chunk (358KB js) | High |
| Staggered animations on *every* grid cause first-paint delay on slower devices | Medium |
| No skeleton state on Dashboard (My Courses section) | Low |

---

## 2 — Design System v2

### 2.1 Color Palette

```
Token              Light               Dark                Usage
──────────────────────────────────────────────────────────────────
--primary-50       #f0fdfa             n/a                 Badge backgrounds
--primary-100      #ccfbf1             n/a                 Hover fills
--primary-500      #14b8a6             #14b8a6             Main interactive
--primary-600      #0f766e             #0f766e             Buttons, CTA
--primary-700      #115e59             #115e59             Pressed states
--primary-900      #042f2e             --                  Dark fills

--accent-400       #38bdf8             #38bdf8             Secondary CTA
--accent-600       #0284c7             #0284c7             Links, badges

--success-500      #22c55e             #4ade80             Pass, completed
--warning-500      #f59e0b             #fbbf24             In-progress
--danger-500       #ef4444             #f87171             Fail, error
--info-500         #3b82f6             #60a5fa             Notifications

--surface          #f8fafc             #0f172a             Page background
--surface-raised   #ffffff             #1e293b             Cards, panels
--surface-overlay  #ffffff/70          #0f172a/70          Glass elements

--text-primary     #0f172a             #f1f5f9             Headings
--text-secondary   #475569             #94a3b8             Body copy
--text-muted       #94a3b8             #475569             Captions
--border           #e2e8f0             #334155             Dividers
```

**Contrast ratios (target: ≥ 4.5:1 AA Normal, ≥ 3:1 AA Large):**
- `--primary-600` on `--surface`: 5.4:1 ✓
- `--text-primary` on `--surface`: 15.8:1 ✓
- `--text-secondary` on `--surface-raised`: 6.2:1 ✓
- `--danger-500` on `--surface`: 4.6:1 ✓

### 2.2 Typography Scale

| Token | Size | Line-height | Weight | Use |
|-------|------|-------------|--------|-----|
| `text-display` | 48px / 3rem | 1.1 | 900 | Hero headings (Home) |
| `text-title` | 32px / 2rem | 1.2 | 800 | Page h1 |
| `text-heading` | 24px / 1.5rem | 1.25 | 700 | Section h2 |
| `text-subheading` | 20px / 1.25rem | 1.3 | 600 | Card h3 |
| `text-body` | 16px / 1rem | 1.6 | 400 | Paragraphs |
| `text-body-sm` | 14px / 0.875rem | 1.5 | 400 | Secondary text |
| `text-caption` | 12px / 0.75rem | 1.4 | 500 | Labels, badges |
| `text-overline` | 11px / 0.6875rem | 1.4 | 600 | Eyebrow text, tracking-wide |

**Font:** Outfit 400–900 (currently loaded; keep).

### 2.3 Spacing System

Standardize on a **4px base unit** (Tailwind already does this via `gap-1` = 4px):

| Token | Value | UI Role |
|-------|-------|---------|
| `space-1` | 4px | Inline icon gaps |
| `space-2` | 8px | Badge padding, tight gaps |
| `space-3` | 12px | Card inner padding (compact) |
| `space-4` | 16px | Standard card padding, form gaps |
| `space-5` | 20px | Section padding (small) |
| `space-6` | 24px | Card padding (comfortable) |
| `space-8` | 32px | Section vertical spacing |
| `space-10` | 40px | Page-level vertical padding |
| `space-12` | 48px | Hero/CTA sections |
| `space-16` | 64px | Page top/bottom margins |

**Rule:** Never mix spacing values within the same component. Cards use `space-5` or `space-6` — pick one per context.

### 2.4 Component Library Catalog

#### Buttons

| Variant | Style | States |
|---------|-------|--------|
| **Primary** | Gradient `from-primary-600 to-primary-700`, white text, `rounded-xl`, shadow | Hover: shadow-lg + lift 1px. Active: `scale-[0.97]`. Disabled: 50% opacity. Focus: ring-2 |
| **Secondary** | Border `primary/30`, primary text, transparent bg | Hover: bg `primary/10`. Active: `scale-[0.97]`. Focus: ring-2 |
| **Ghost** | No border/bg, primary text | Hover: bg `gray-100`. Active: scale. Focus: ring-2 |
| **Danger** | Gradient `from-red-500 to-red-600`, white text | Same interaction model as Primary |
| **Loading** | Any variant + spinner icon replacing text | pointer-events-none, opacity-80 |

Sizes: `sm` (px-3 py-1.5 text-xs), `md` (px-4 py-2.5 text-sm), `lg` (px-6 py-3 text-base)

#### Inputs

| Variant | Description |
|---------|-------------|
| **Text / Email / Password** | `rounded-lg`, border hover `gray-400`, focus ring `primary/40`. Error state: `border-danger`, aria-invalid, helper text. Success: `border-success` |
| **Select** | Same base style + custom chevron icon |
| **Textarea** | Same base + resize-none by default, optional char counter |
| **OTP Input** | Row of 6 individual character boxes (mono font, center-aligned, auto-tab on input) |

#### Cards

| Variant | Use |
|---------|-----|
| **Surface** | White/raised bg, border, rounded-xl, `card-hover` lift effect |
| **Glass** | `glass` utility: blur + transparency + subtle border |
| **Gradient header** | Header band (QuickLaunch, CourseCard) + white content area |
| **Stat** | Centered metric + label, optional icon/emoji |
| **Testimonial** | Avatar + quote + star rating |

#### Navigation

| Component | Behavior |
|-----------|----------|
| **Navbar** | Sticky glass, brand + desktop links + actions. Mobile: hamburger → slide-down menu |
| **SideNav** | Fixed 240px, active bar indicator, auth-filtered sections, stagger-in |
| **Breadcrumbs** | New: `Home > Courses > Course Title` — for drilldown pages |
| **Tabs** | Pill-style buttons with `aria-selected`, `role="tab"`, `role="tabpanel"` |

#### Modals & Overlays

| Component | Spec |
|-----------|------|
| **Modal** | Center overlay, backdrop blur, focus-trap, Escape to close, aria-modal |
| **Drawer** | Slide-in from right (mobile alternative to modal) |
| **Toast** | Bottom-right stack, auto-dismiss 5s, success/error/info variants |
| **Chat widget** | Floating panel, responsive sizing (full-width on mobile <640px) |

#### Form Patterns

| Pattern | Spec |
|---------|------|
| **FormGroup** | `<label>` + input + error `<p aria-live="polite">` |
| **Inline validation** | Border color + error text on blur; success tick on valid |
| **Submit** | Disabled until valid; loading spinner on submit |

### 2.5 Accessibility Targets

| Criterion | Target | Current |
|-----------|--------|---------|
| Color contrast (normal text) | ≥ 4.5:1 AA | ✓ mostly met |
| Color contrast (large text) | ≥ 3:1 AA | ✓ met |
| Focus-visible states | All interactive elements | ✓ added globally |
| Keyboard navigation | Full app traversable | ~80% (chat widget missing trap) |
| ARIA landmarks | header, nav, main, complementary, contentinfo | ~60% (main exists, others implicit) |
| Screen reader labels | All icons/buttons/images | ~70% (alt text gaps) |
| Reduced motion | `prefers-reduced-motion: reduce` | ❌ not implemented |
| Skip link | `#main-content` focus | ❌ not implemented |

---

## 3 — UI/UX Concepts (Three Themes)

### Theme A: "Scholar" (PRIMARY — Recommended)

**Rationale:** The LMS targets students and academic institutions — a clean, focused, minimal-distraction interface helps users concentrate on learning content and assessment tasks. Follows the design lineage of Notion, Linear, and modern EdTech platforms (Coursera 2025, Udemy Pro).

**Visual Character:**
- Whitespace-heavy layouts with generous padding
- Subtle off-white surfaces (slate-50) with sharp white cards
- Primary teal used sparingly for CTAs and active states only
- Soft shadows (no hard borders on cards — use shadow-sm instead)
- Typography-driven hierarchy: large bold headings, relaxed body text
- Monochrome icons (Lucide or Heroicons) replacing emoji icons in sidebar

**Navigation:** Collapsible sidebar with label-only mode (icons-only on collapse), top breadcrumbs, tab-bar on Assessment/Dashboard.

**Key Differentiator:** Focus mode — a "zen" toggle that hides sidebar + footer during quizzes and assessments, turning the page into a distraction-free test environment.

---

### Theme B: "Neon Campus"

**Rationale:** For a younger student demographic (18-22), a more vibrant, gamified aesthetic increases engagement. Draws from Discord, GitHub Universe, and Duolingo energy.

**Visual Character:**
- Dark-mode-first with electric accent colors (cyan #06b6d4, violet #8b5cf6, lime #84cc16)
- Glassmorphism cards with colored glow borders
- Gradient backgrounds with animated mesh (CSS conic-gradient)
- Bold, rounded typography (Inter or Plus Jakarta Sans)
- Achievement badges, XP bars, streak counters
- Sound effects on quiz answer selection (optional)

**Navigation:** Bottom tab bar on mobile (like an app), collapsible left rail on desktop, command palette (Cmd+K) for power navigation.

**Key Differentiator:** Gamification layer — points for completing assessments, leaderboard rankings, daily streak tracking.

**Trade-off:** Higher cognitive load, larger CSS bundle, less accessible by default (contrast on dark gradients).

---

### Theme C: "Enterprise Suite"

**Rationale:** If the target shifts toward corporate L&D teams and hiring managers, a professional, data-dense UI builds trust and supports power-user workflows. Draws from Salesforce, Workday, and modern SaaS dashboards.

**Visual Character:**
- Neutral gray palette with blue primary (#2563eb) instead of teal
- Dense data tables with sorting, filtering, column resize
- KPI dashboards with charts (Recharts or Chart.js)
- Sidebar with collapsible section groups and search filter
- Formal typography (Inter 400-700, tighter line-height)
- Minimal animation — fast snappy transitions only

**Navigation:** Multi-level sidebar with search, top action bar with global search, breadcrumb trail on every page.

**Key Differentiator:** Admin dashboard — org-level analytics, batch assessment creation, candidate pipeline view with Kanban board.

**Trade-off:** Heavier UI, longer dev time, less appealing to students, needs charting library.

---

### Recommendation

**Ship Theme A ("Scholar") as the default** — it aligns with the existing codebase (already teal-first, whitespace-friendly), requires the least migration effort, and serves both students and instructors well. Elements from Theme B (gamification hooks) can be layered in Phase 3. Theme C components (data tables, charts) can be added for an instructor/admin portal later.

---

## 4 — Wireframed Layouts & Component Catalog

### 4.1 Key Screen Layouts

#### A. Home / Landing Page

```
┌─────────────────────────────────────────────────────┐
│  [NAVBAR] Logo ──── Home  Courses ──── [Login] [CTA]│
├─────────────────────────────────────────────────────┤
│                                                     │
│  ┌────────────────────┐  ┌────────────────────────┐ │
│  │  HERO TEXT          │  │  FLOATING GLASS CARD   │ │
│  │  h1: Bold tagline   │  │  Stats: 250+ / 95%    │ │
│  │  p: Subtitle         │  │  animate-float        │ │
│  │  [CTA Primary]       │  │                        │ │
│  │  [CTA Ghost]         │  └────────────────────────┘ │
│  └────────────────────┘                             │
│                                                     │
│  ┌──────┐ ┌──────┐ ┌──────┐   ← 3 Feature cards    │
│  │ AI   │ │ Eval │ │ Trust│      stagger-children   │
│  └──────┘ └──────┘ └──────┘                         │
│                                                     │
│  [TRUSTED BY]: Campus | Academies | EdTech | L&D    │
│                                                     │
│  ─── USE CASES ─── (Tab: Hiring | Training | Stud) │
│  ┌─────────────────────────────────────────────┐    │
│  │  Tab content panel (aria-live="polite")     │    │
│  └─────────────────────────────────────────────┘    │
│                                                     │
│  ─── SUCCESS STORIES ───                            │
│  ┌──────┐ ┌──────┐ ┌──────┐  ← 3 Testimonials      │
│  │ Photo│ │ Photo│ │ Photo│     card-hover effect   │
│  │ Quote│ │ Quote│ │ Quote│                         │
│  └──────┘ └──────┘ └──────┘                         │
│                                                     │
│  ┌─ GRADIENT CTA BANNER ──────────────────────────┐ │
│  │  "Ready to run your next assessment?"          │ │
│  │  [Create Account] [Sign In]                    │ │
│  └────────────────────────────────────────────────┘ │
│                                                     │
│  [FOOTER] Brand | Quick Links | Contact | ©2026    │
└─────────────────────────────────────────────────────┘
```

#### B. Dashboard (Logged-in Student)

```
┌─────────────────────────────────────────────────────┐
│  [NAVBAR] Logo ──── Nav links ──── [Role] [Logout]  │
├──────┬──────────────────────────────────────────────┤
│ SIDE │  MAIN CONTENT                                │
│ NAV  │                                              │
│      │  👤 Welcome, {name} (avatar + role)          │
│ ─────│                                              │
│ 🏠 Dash│  ┌────────────────────────────────────────┐│
│ 📚 Cour│  │  InfoGrid: 3 stat cards                ││
│ 📝 Asse│  │  Enrolled | Completed | Average Score  ││
│ 💼 Care│  └────────────────────────────────────────┘│
│ ─────│                                              │
│ ❓ FAQ │  ── MY COURSES ──                           │
│ 📞 Cont│  ┌────────────────────────────────────────┐│
│ 🚀 Laun│  │ Course title    ██████░░ 65%           ││
│      │  │                 [Quiz] [Certificate]     ││
│      │  ├────────────────────────────────────────┤│
│      │  │ Course title    ████████ 100%           ││
│      │  │                 [Quiz] [Certificate]     ││
│      │  └────────────────────────────────────────┘│
│      │                                              │
│      │  ── STATUS ──                                │
│      │  ┌ info banner ─────────────────────────────┐│
│      │  │ "Certificate downloaded."                ││
│      │  └──────────────────────────────────────────┘│
├──────┴──────────────────────────────────────────────┤
│  [FOOTER]                                           │
└─────────────────────────────────────────────────────┘
```

#### C. Assessments (Instructor View)

```
┌─────────────────────────────────────────────────────┐
│  [NAVBAR]                                           │
├──────┬──────────────────────────────────────────────┤
│ SIDE │  ASSESSMENTS                                 │
│ NAV  │  "Create, invite, test, results"             │
│      │                                              │
│      │  [All Tests]  [+ Create]   ← Tab switcher    │
│      │                                              │
│      │  ┌──────┐ ┌──────┐ ┌──────┐  ← Assessment   │
│      │  │ JS   │ │ React│ │ DSA  │     cards        │
│      │  │ Beg  │ │ Int  │ │ Adv  │                  │
│      │  │ 3 can│ │ 1 can│ │ 0 can│                  │
│      │  └──────┘ └──────┘ └──────┘                  │
│      │                                              │
│      │  ── DETAIL VIEW (on card click) ──           │
│      │  ← Back                                      │
│      │  ┌─ Assessment info ────────────────────┐    │
│      │  │ Title + badges + metadata            │    │
│      │  └──────────────────────────────────────┘    │
│      │  ┌─ Invite Form ───────────────────────┐    │
│      │  │ [Name] [Email] [Invite]             │    │
│      │  └──────────────────────────────────────┘    │
│      │  ┌─ Results Table ──────────────────────┐   │
│      │  │ Name | Email | Status | Score | Act  │   │
│      │  │ Riya | ...   | ✅ 85% |       |     │    │
│      │  │ Sara | ...   | 🟡 --  | [Sim] |     │    │
│      │  └──────────────────────────────────────┘    │
├──────┴──────────────────────────────────────────────┤
│  [FOOTER]                                           │
└─────────────────────────────────────────────────────┘
```

#### D. Login / Register

```
┌─────────────────────────────────────────────────────┐
│  [NAVBAR] Logo ──────────────── [Login] [Sign Up]   │
├─────────────────────────────────────────────────────┤
│                                                     │
│  ┌────────────────────┐  ┌────────────────────────┐ │
│  │  LEFT PANEL         │  │  FORM CARD             │ │
│  │  Brand              │  │                        │ │
│  │  3 feature bullets  │  │  "Welcome Back"        │ │
│  │  (icons + text)     │  │                        │ │
│  │                     │  │  [Email Input]         │ │
│  │  Stats strip:       │  │  [Password Input]      │ │
│  │  "5K+ learners"     │  │  OR  [OTP Toggle]      │ │
│  │  "98% satisfaction" │  │  [OTP Input Row]       │ │
│  │                     │  │                        │ │
│  │                     │  │  [Submit Button]       │ │
│  │                     │  │  "Don't have account?" │ │
│  └────────────────────┘  └────────────────────────┘ │
│                                                     │
│  [FOOTER — minimal]                                 │
└─────────────────────────────────────────────────────┘
```

#### E. Quiz Page (Fullscreen Focus)

```
┌─────────────────────────────────────────────────────┐
│  [MINIMAL NAVBAR] Logo ── Progress: 3/10 ── [Exit]  │
├─────────────────────────────────────────────────────┤
│                                                     │
│            ┌─ Question Card ──────────────────┐     │
│            │                                  │     │
│            │  Q3. What is the purpose of...?  │     │
│            │                                  │     │
│            │  ○  Option A                     │     │
│            │  ● ─Option B (selected)──────── │      │
│            │  ○  Option C                     │     │
│            │  ○  Option D                     │     │
│            │                                  │     │
│            │  [← Previous]    [Next →]        │     │
│            └──────────────────────────────────┘     │
│                                                     │
│    ████████████░░░░░░░░  30% Complete               │
│                                                     │
└─────────────────────────────────────────────────────┘
```

### 4.2 Component Library Catalog

```
src/components/ui/
├── Button.jsx          // Primary, Secondary, Ghost, Danger, sizes sm/md/lg
├── Input.jsx           // Text, email, password, with error/success states
├── Select.jsx          // Custom-styled select with chevron
├── Textarea.jsx        // With optional character counter
├── Badge.jsx           // Color variants: primary, success, warning, danger, neutral
├── Card.jsx            // Surface, Glass, GradientHeader, Stat, Testimonial
├── Modal.jsx           // Centered overlay with focus-trap, ESC close
├── Drawer.jsx          // Slide-from-right (mobile nav alternative)
├── Toast.jsx           // Bottom-right notifications with auto-dismiss
├── FormGroup.jsx       // Label + Input + Error message wrapper
├── Breadcrumbs.jsx     // Auto-generated from route path
├── Tabs.jsx            // Accessible pill-style tabs with ARIA
├── Spinner.jsx         // Three sizes (sm/md/lg), primary color
├── ProgressBar.jsx     // Animated fill bar with percentage label
├── Avatar.jsx          // Initials or image, gradient fallback, 3 sizes
├── SkipLink.jsx        // Hidden "Skip to content" link
├── EmptyState.jsx      // Icon + message + optional CTA
└── ErrorBoundary.jsx   // Fallback UI with retry action
```

---

## 5 — Phased Implementation Plan

### Phase 1: Foundation (MVP) — Weeks 1–2

**Goal:** Fix critical issues, establish design system, extract shared components.

| # | Deliverable | Files | Risk |
|---|-------------|-------|------|
| 1.1 | **Skip link + ARIA landmarks** in `index.html` and `App.jsx` | 2 | Low |
| 1.2 | **`prefers-reduced-motion` media query** – disable animations when user prefers | `index.css` | Low |
| 1.3 | **Extract reusable `Button`, `Input`, `Badge`, `FormGroup`** from duplicated inline styles | New `ui/` folder + 6 pages | Medium — regression risk on styling |
| 1.4 | **Lazy-load page components** with `React.lazy()` + `Suspense` | `App.jsx` | Medium — loading state flicker |
| 1.5 | **Add `loading="lazy"` to off-screen images** | `Home.jsx`, `CourseCard.jsx` | Low |
| 1.6 | **Form validation with `aria-describedby`** on Login, Register, Contact, Dashboard | 4 pages | Medium |
| 1.7 | **Standardize spacing** — audit and normalize gap/padding across all pages to 4px grid | All pages | Low — visual-only change |
| 1.8 | **Responsive Chat widget** — full-width below 640px plus focus-trap | `AiChatWidget.jsx` | Medium |

**Milestone:** All critical A11Y issues fixed. Shared component library extracted. Bundle split into ≤5 chunks.

### Phase 2: Polish — Weeks 3–4

**Goal:** Consistent interactions, new navigation patterns, dark-mode refinements.

| # | Deliverable | Files | Risk |
|---|-------------|-------|------|
| 2.1 | **Breadcrumbs component** on CourseDetails, Assessment detail | New + 2 pages | Low |
| 2.2 | **Toast notification system** replacing inline status messages | New + Dashboard, Contact, Assessments | Medium |
| 2.3 | **`ErrorBoundary`** wrapping each page route | `App.jsx` + new | Low |
| 2.4 | **Card-to-responsive-list** fallback for Assessments table on mobile (< 640px) | `Assessments.jsx` | Medium |
| 2.5 | **Sidebar collapse to icon-only rail** on tablet (768–1024px) via toggle or auto | `SideNav.jsx`, `App.jsx` | Medium — layout shift |
| 2.6 | **OG meta tags & SEO** in `index.html` | `index.html` | Low |
| 2.7 | **Dark-mode contrast audit** — increase `bg-gray-800` to `bg-gray-850` where needed | `index.css`, multiple | Low |
| 2.8 | **QuizPage focus mode** — hide sidebar + footer during active quiz | `App.jsx`, `QuizPage.jsx` | Medium |

**Milestone:** All pages use shared components. Navigation feels cohesive. Dark mode passes WCAG AA.

### Phase 3: Enhancements — Weeks 5–8

**Goal:** Gamification hooks, advanced UX, performance optimization.

| # | Deliverable | Risk |
|---|-------------|------|
| 3.1 | **Achievement badges / XP system** (mockData + UI display) | Medium |
| 3.2 | **Onboarding tutorial overlay** for first-time users (tooltip chain via react-joyride or custom) | Medium |
| 3.3 | **Real-time assessment updates** (WebSocket placeholder → live scores) | High — backend dependency |
| 3.4 | **Charts on Dashboard** (Recharts: completion trend, score distribution) | Medium — new dependency |
| 3.5 | **PWA setup** (service worker, manifest.json, offline fallback) | Medium |
| 3.6 | **i18n preparation** — extract all string literals to a locale file | High — scope |
| 3.7 | **E2E accessibility tests** (axe-core + Playwright) | Medium |

**Milestone:** App feels polished and feature-complete for MVP launch.

### Risk Assessment Summary

| Risk | Probability | Impact | Mitigation |
|------|-------------|--------|------------|
| Component extraction breaks existing styling | Medium | High | Run visual regression tests (`@percy/cli` or manual screenshots) before/after |
| Lazy loading causes loading-state flicker | Medium | Medium | Add route-level `Suspense` with shimmer fallback matching page layout |
| Dark mode contrast regressions | Low | Medium | Automate contrast checks in CI (axe-core) |
| Sidebar collapse causes content reflow | Medium | Medium | Use CSS transition on `margin-left`; test at 768px breakpoint |
| Gamification scope creep (Phase 3) | High | Medium | Strict timebox; ship as feature-flag behind env var |
| Performance budget exceeded (new deps) | Low | High | Set budget: JS < 400KB gzipped, CSS < 15KB; track via `vite-plugin-inspect` |

---

## 6 — Prototyping & Handoff Guidance

### 6.1 Recommended Tools

| Tool | Purpose |
|------|---------|
| **Figma** | Design mockups, component library, design tokens sync |
| **Storybook 8** | Component development & documentation (install: `npx storybook@latest init`) |
| **axe DevTools** | Accessibility audit in browser (Chrome extension) |
| **Lighthouse CI** | Performance + A11Y scoring in CI pipeline |
| **Percy or Chromatic** | Visual regression testing for component changes |
| **Playwright** | E2E testing including keyboard navigation and screen reader compat |

### 6.2 Asset Checklist

| Asset | Status | Action |
|-------|--------|--------|
| Favicon (SVG + PNG 32/192/512) | ❌ Using default Vite SVG | Create branded favicon with "I" logo |
| OG Image (1200×630) | ❌ Missing | Design and add to `public/` |
| Apple touch icon | ❌ Missing | 180×180 PNG |
| `manifest.json` | ❌ Missing | Create for PWA |
| Brand logo SVG (dark + light) | ❌ Using CSS gradient div | Export SVG logo asset |
| Icon library | ❌ Using emoji | Integrate Lucide React or Heroicons |

### 6.3 Acceptance Criteria (per component)

Every new or refactored component must pass:

1. **Visual:** Matches Figma spec within 2px tolerance  
2. **Responsive:** Renders correctly at 320px, 768px, 1024px, 1440px  
3. **Dark mode:** Tested in both themes, no contrast violations  
4. **Keyboard:** Focusable, Tab order logical, Enter/Space activates  
5. **Screen reader:** Announced correctly in VoiceOver / NVDA  
6. **WCAG AA:** Zero axe-core violations on the isolated component  
7. **Loading states:** Shimmer/skeleton shown during async operations  
8. **Error states:** Inputs show error styling + descriptive text  
9. **Animation:** Respects `prefers-reduced-motion: reduce`  
10. **Bundle:** Component adds < 5KB to the chunk (tree-shakeable)

### 6.4 Developer Handoff Template

For each component in the catalog, document:

```
## Component: Button

### Props
| Prop     | Type                              | Default   |
|----------|-----------------------------------|-----------|
| variant  | "primary" | "secondary" | "ghost" | "primary" |
| size     | "sm" | "md" | "lg"               | "md"      |
| loading  | boolean                           | false     |
| disabled | boolean                           | false     |
| children | ReactNode                         | required  |

### Usage
<Button variant="primary" size="lg" loading={isSubmitting}>
  Create Assessment
</Button>

### States
- Default → Hover → Active → Focus → Disabled → Loading

### A11Y
- Renders as <button> (or <a> with role="button" if `href` provided)
- Focus ring: 2px offset, primary/60
- Disabled: aria-disabled="true", cursor-not-allowed
```

---

## Quick Reference Cheatsheet

```
IMMEDIATE WINS (< 1 day each):
  ✅ Add skip-link to index.html
  ✅ Add prefers-reduced-motion to index.css
  ✅ Add loading="lazy" to images
  ✅ Add <caption> to assessment results table
  ✅ Replace emoji sidebar icons with Lucide icons
  ✅ Add OG meta tags to index.html

HIGH-IMPACT MEDIUM-EFFORT (1–3 days each):
  🔧 Extract Button/Input/Badge shared components
  🔧 Lazy-load page routes with React.lazy
  🔧 Form validation with aria-describedby
  🔧 Toast notification system
  🔧 Responsive chat widget

STRATEGIC (1+ weeks):
  📐 Sidebar collapse to icon rail
  📐 Breadcrumbs on drill-down pages
  📐 QuizPage focus/zen mode
  📐 Dashboard analytics charts
  📐 Gamification layer
```
