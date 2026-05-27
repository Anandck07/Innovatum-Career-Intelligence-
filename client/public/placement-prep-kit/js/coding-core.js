/**
 * VTUNotes Coding Engine V3.0 — Production-Grade Competitive Platform
 * Features: 15-problem bank, parallel judgment, keyboard shortcuts, autosave,
 * XP tiers, streaks, badges, daily challenge, structured problem tabs,
 * custom input, rate limiting, confetti, difficulty/topic filtering.
 */

import { db, auth } from './firebase-config.js';
import {
  collection, getDocs, query, where, doc, getDoc, setDoc, serverTimestamp, orderBy, limit
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

/* ═══════════════════════════════════════════════
   CONFIG & STATE
   ═══════════════════════════════════════════════ */
let editor = null;
let currentProblem = null;
let allProblems = [];
let allQuizzes = [];
let currentQuiz = null;
let quizIdx = 0;
let quizTimer = null;
let quizScore = 0;
let monacoLoaded = false;

// Global Quiz Entry Point
window.startQuiz = (id) => {
  if (!allQuizzes || allQuizzes.length === 0) {
    if (window.showToast) window.showToast("Wait, Loading Quizzes...", "info");
    return;
  }
  const quiz = allQuizzes.find(q => q.id === id);
  if (!quiz) return;

  currentQuiz = quiz;
  quizIdx = 0;
  quizScore = 0;
  document.getElementById('quiz-modal').classList.remove('hidden');
  document.getElementById('quiz-title-display').innerText = quiz.title;

  // Internal functions call
  if (typeof showQuizQuestion === 'function') {
    showQuizQuestion();
    startQuizTimer();
  }
};
const LANG_MAP = {
  '71': { compiler: 'cpython-3.12.7', monaco: 'python', label: 'Python 3.12', icon: '🐍', key: 'python' },
  '63': { compiler: 'nodejs-20.17.0', monaco: 'javascript', label: 'Node.js 20', icon: '⚡', key: 'javascript' },
  '54': { compiler: 'gcc-13.2.0', monaco: 'cpp', label: 'C++ (GCC 13)', icon: '⚙️', key: 'cpp' },
  '62': { compiler: 'openjdk-jdk-22+36', monaco: 'java', label: 'Java 22', icon: '☕', key: 'java' }
};
const XP_TIERS = [
  { name: 'Novice', min: 0, color: 'text-slate-400', icon: 'fa-seedling' },
  { name: 'Apprentice', min: 100, color: 'text-sky-400', icon: 'fa-fire' },
  { name: 'Warrior', min: 500, color: 'text-violet-400', icon: 'fa-shield-halved' },
  { name: 'Master', min: 1500, color: 'text-amber-400', icon: 'fa-crown' },
  { name: 'Grandmaster', min: 5000, color: 'text-rose-400', icon: 'fa-gem' }
];
const BADGES = [
  { id: 'first-blood', name: 'First Blood', desc: 'Solve your first problem', icon: '🩸', check: p => p.solved >= 1 },
  { id: 'hattrick', name: 'Hat Trick', desc: 'Solve 3 problems', icon: '🎩', check: p => p.solved >= 3 },
  { id: 'streak-3', name: 'On Fire', desc: '3-day streak', icon: '🔥', check: p => p.currentStreak >= 3 },
  { id: 'streak-7', name: 'Streak Lord', desc: '7-day streak', icon: '⚡', check: p => p.currentStreak >= 7 },
  { id: 'century', name: 'Century', desc: 'Earn 100 XP', icon: '💯', check: p => p.xp >= 100 },
  { id: 'five-hundred', name: 'Half K', desc: 'Earn 500 XP', icon: '🏅', check: p => p.xp >= 500 },
  { id: 'easy-master', name: 'Easy Streets', desc: 'Solve 5 easy problems', icon: '🟢', check: p => (p.easySolved || 0) >= 5 },
  { id: 'medium-warrior', name: 'Medium Rare', desc: 'Solve 3 medium problems', icon: '🟡', check: p => (p.mediumSolved || 0) >= 3 }
];
let rateLimitTimestamps = [];
let pyodidePromise = null;

async function getPyodideInstance() {
  if (window.pyodide) return window.pyodide;
  if (!window.loadPyodide) {
    throw new Error('Python runtime is unavailable in this browser.');
  }

  if (!pyodidePromise) {
    pyodidePromise = window.loadPyodide({
      indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.26.2/full/',
    }).then((pyodide) => {
      window.pyodide = pyodide;
      return pyodide;
    });
  }

  return pyodidePromise;
}

async function executePythonTestCase(code, tc, problem) {
  const pyodide = await getPyodideInstance();
  const hasFunctionShape = Boolean(problem?.fnName) && Array.isArray(tc?.args);

  if (hasFunctionShape) {
    const fnName = problem.fnName;
    const argsJson = JSON.stringify(tc.args ?? []);
    const expectedJson = JSON.stringify(tc.expected ?? null);
    const runner = `
import sys, io, traceback
__code__ = ${JSON.stringify(code)}
__fn_name__ = ${JSON.stringify(fnName)}
__args__ = ${argsJson}
__expected__ = ${expectedJson}
__output__ = None
__error__ = ''
_namespace = {}
try:
    exec(__code__, _namespace)
    _fn = _namespace.get(__fn_name__)
    if _fn is None:
        raise RuntimeError(f"Function '{__fn_name__}' not found in your code.")
    __output__ = _fn(*__args__)
    __is_match__ = (__output__ == __expected__)
except Exception:
    __error__ = traceback.format_exc()
finally:
    pass
`;

    await pyodide.runPythonAsync(runner);
    const outputProxy = pyodide.globals.get('__output__');
    const errorProxy = pyodide.globals.get('__error__');
    const matchProxy = pyodide.globals.get('__is_match__');

    const outputValue = outputProxy?.toJs ? outputProxy.toJs() : outputProxy;
    const actual = outputValue === null || outputValue === undefined
      ? ''
      : typeof outputValue === 'string'
        ? outputValue
        : JSON.stringify(outputValue);
    const error = errorProxy?.toJs ? String(errorProxy.toJs()).trim() : String(errorProxy || '').trim();
    const isMatch = Boolean(matchProxy?.toJs ? matchProxy.toJs() : matchProxy);
    return { actual, error, isMatch };
  }

  // Default placement dataset shape: stdin-based program evaluation.
  const runner = `
import sys, io, traceback
__input__ = ${JSON.stringify(tc?.input ?? '')}
__code__ = ${JSON.stringify(code)}
__output__ = ''
__error__ = ''
_old_stdin = sys.stdin
_old_stdout = sys.stdout
_old_stderr = sys.stderr
_capture_out = io.StringIO()
_capture_err = io.StringIO()
sys.stdin = io.StringIO(__input__)
sys.stdout = _capture_out
sys.stderr = _capture_err
try:
    exec(__code__, {})
except Exception:
    __error__ = traceback.format_exc()
finally:
    __output__ = _capture_out.getvalue()
    sys.stdin = _old_stdin
    sys.stdout = _old_stdout
    sys.stderr = _old_stderr
`;

  await pyodide.runPythonAsync(runner);
  const outputProxy = pyodide.globals.get('__output__');
  const errorProxy = pyodide.globals.get('__error__');
  const actual = (outputProxy?.toJs ? String(outputProxy.toJs()) : String(outputProxy || '')).trim();
  const error = (errorProxy?.toJs ? String(errorProxy.toJs()) : String(errorProxy || '')).trim();
  const expected = String(tc?.expected ?? '').trim();
  const isMatch = actual === expected;
  return { actual, error, isMatch };
}

/* ═══════════════════════════════════════════════
   INIT
   ═══════════════════════════════════════════════ */
export async function initCodingSystem() {
  console.log('💎 VTUNotes Coding Engine V4.0 (Placement Edition)');

  // Load problems & quizzes from JSON
  try {
    const [probRes, quizRes] = await Promise.all([
      fetch('./data/problems.json'),
      fetch('./data/quizzes.json')
    ]);
    allProblems = await probRes.json();
    allQuizzes = await quizRes.json();
  } catch (e) {
    console.warn('Dataset fetch failed', e);
  }

  renderProblemList(allProblems);
  renderQuizList(allQuizzes);
  syncCodingStats();
  initContestTimer();
  setupFilters();
  setupQuizListeners();

  // Navigation Sync
  window.addEventListener('hashchange', () => {
    const tab = window.location.hash.substring(1);
    if (tab) handleTabSwitch(tab);
  });

  const initial = window.location.hash.substring(1) || 'dashboard';
  handleTabSwitch(initial);
  // Navigation
  const exit = document.getElementById('exit-ide');
  if (exit) exit.onclick = closeIDE;

  // Contest Join
  const joinBtn = document.getElementById('join-contest');
  if (joinBtn) joinBtn.onclick = handleJoinContest;

  // AI manual send
  const aiInput = document.getElementById('ai-input');
  const aiBtn = aiInput?.nextElementSibling;
  if (aiBtn) aiBtn.onclick = () => askMentor('manual');

  // Execution buttons
  const run = document.getElementById('run-code');
  const submit = document.getElementById('submit-code');
  if (run) run.onclick = () => judgeCode('run');
  if (submit) submit.onclick = () => judgeCode('submit');

  // Language switch
  const langSel = document.getElementById('lang-select');
  if (langSel) langSel.onchange = handleLanguageSwitch;

  // AI Mentor panel toggle
  const showAi = document.getElementById('show-ai-mentor');
  const hideAi = document.getElementById('toggle-ai-mentor');
  if (showAi) showAi.onclick = () => document.getElementById('ai-mentor-panel')?.classList.toggle('hidden');
  if (hideAi) hideAi.onclick = () => document.getElementById('ai-mentor-panel')?.classList.add('hidden');

  // Bottom panel switching
  window.switchIdeBottom = switchIdeBottom;
  window.askMentor = askMentor;
  window.loadProblem = loadProblem;

  // Lazy-load Monaco config
  if (window.require?.config) {
    window.require.config({ paths: { vs: 'https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.44.0/min/vs' } });
  }
}

/* ═══════════════════════════════════════════════
   PROBLEM RENDERING
   ═══════════════════════════════════════════════ */
function getDailyProblemId() {
  const today = new Date().toISOString().slice(0, 10);
  const seed = today.split('-').reduce((a, b) => a + parseInt(b), 0);
  return allProblems.length > 0 ? allProblems[seed % allProblems.length].id : null;
}

function renderProblemList(problems) {
  const grid = document.getElementById('problems-grid');
  if (!grid) return;
  const dailyId = getDailyProblemId();
  const solved = JSON.parse(localStorage.getItem('solved_problems') || '[]');

  // Mastery Overview
  const topics = [...new Set(allProblems.flatMap(p => p.tags || []))].slice(0, 4);
  const masteryHtml = `
    <div class="col-span-full mb-10 overflow-x-auto pb-4">
      <div class="flex gap-4 min-w-[600px]">
        ${topics.map(t => {
    const total = allProblems.filter(p => p.tags.includes(t)).length;
    const done = allProblems.filter(p => p.tags.includes(t) && solved.includes(p.id)).length;
    const pct = Math.round((done / total) * 100);
    return `
            <div class="flex-1 bg-white/[0.02] border border-white/5 rounded-2xl p-4 min-w-[140px]">
              <p class="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-2">${t}</p>
              <div class="flex items-end justify-between mb-2">
                <span class="text-lg font-bold text-white">${pct}%</span>
                <span class="text-[8px] text-slate-600 font-bold">${done}/${total} SOLVED</span>
              </div>
              <div class="h-1 bg-white/5 rounded-full overflow-hidden"><div class="h-full bg-indigo-500 rounded-full" style="width:${pct}%"></div></div>
            </div>`;
  }).join('')}
      </div>
    </div>`;

  if (problems.length === 0) {
    grid.innerHTML = masteryHtml + '<div class="col-span-full text-center py-20"><p class="text-slate-500 text-sm">No problems match your filters.</p></div>';
    return;
  }

  grid.innerHTML = masteryHtml + problems.map(p => {
    const isDaily = p.id === dailyId;
    const isSolved = solved.includes(p.id);
    const diffColor = p.difficulty === 'easy' ? 'text-emerald-400' : p.difficulty === 'medium' ? 'text-amber-400' : 'text-red-400';
    const companiesHtml = p.companies ? p.companies.map(c => `
      <span class="bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-1.5 py-0.5 rounded text-[7px] font-black uppercase tracking-tighter">${c}</span>
    `).join('') : '';

    return `
      <div class="card-glass p-7 rounded-[32px] group hover:-translate-y-2 transition-all duration-300 cursor-pointer relative overflow-hidden ${isSolved ? 'border border-emerald-500/20' : ''}" onclick="window.loadProblem('${p.id}')">
        ${isDaily ? '<div class="absolute top-0 right-0 bg-gradient-to-l from-indigo-600 to-violet-600 text-[8px] font-black px-4 py-1 uppercase rounded-bl-2xl tracking-widest">🔥 Daily Challenge</div>' : ''}
        ${isSolved ? '<div class="absolute top-4 left-4"><i class="fas fa-check-circle text-emerald-500"></i></div>' : ''}
        <div class="flex justify-between items-start mb-5">
          <div class="w-11 h-11 rounded-2xl bg-indigo-500/10 flex items-center justify-center text-indigo-400 group-hover:bg-indigo-500 group-hover:text-white transition-all duration-300">
            <i class="fas fa-terminal"></i>
          </div>
          <div class="flex flex-col items-end gap-1">
            <span class="text-[9px] font-black uppercase tracking-widest ${diffColor}">${p.difficulty}</span>
            ${companiesHtml ? `<div class="flex gap-1">${companiesHtml}</div>` : ''}
          </div>
        </div>
        <h3 class="text-lg font-bold text-white mb-2 group-hover:text-indigo-300 transition-colors">${p.title}</h3>
        <div class="flex flex-wrap gap-1.5 mb-6">${p.tags.map(t => `<span class="px-2 py-0.5 rounded-md bg-white/5 text-[8px] text-slate-500 uppercase font-bold">${t}</span>`).join('')}</div>
        <div class="flex items-center justify-between pt-5 border-t border-white/5">
          <p class="text-[10px] font-bold text-slate-600">${p.points} XP</p>
          <span class="text-indigo-400 text-[10px] font-black uppercase tracking-widest group-hover:text-white transition-colors">Solve →</span>
        </div>
      </div>`;
  }).join('');
}

function setupFilters() {
  const diffFilter = document.getElementById('diff-filter');
  if (diffFilter) {
    diffFilter.onchange = () => {
      const val = diffFilter.value;
      const filtered = val === 'all' ? allProblems : allProblems.filter(p => p.difficulty === val);
      renderProblemList(filtered);
    };
  }
}

/* ═══════════════════════════════════════════════
   IDE & EDITOR
   ═══════════════════════════════════════════════ */
function loadProblem(id) {
  const p = allProblems.find(x => x.id === id);
  if (!p) return;
  currentProblem = p;

  document.getElementById('coding-list-view')?.classList.add('hidden');
  document.getElementById('coding-ide-view')?.classList.remove('hidden');
  document.getElementById('ide-problem-title').innerText = p.title;

  // Structured problem description
  renderProblemDescription(p);

  // Load editor
  const langVal = document.getElementById('lang-select')?.value || '71';
  const langKey = LANG_MAP[langVal].key;
  const draft = localStorage.getItem(`draft_${p.id}_${langVal}`);
  const code = draft || p.boilerplates[langKey] || '# Write your code here';

  if (!monacoLoaded) {
    const container = document.getElementById('monaco-container');
    container.innerHTML = '<div class="flex items-center justify-center h-full"><p class="text-slate-500 animate-pulse text-sm">Loading Editor Intelligence...</p></div>';

    window.require(['vs/editor/editor.main'], () => {
      monacoLoaded = true;
      // Clear loading message
      container.innerHTML = '';

      editor = monaco.editor.create(container, {
        value: code,
        language: LANG_MAP[langVal].monaco,
        theme: 'vs-dark',
        automaticLayout: true,
        fontSize: 14,
        fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
        minimap: { enabled: false },
        padding: { top: 16 },
        scrollBeyondLastLine: false,
        renderLineHighlight: 'gutter',
        cursorBlinking: 'smooth',
        smoothScrolling: true
      });

      // Force layout to fit container immediately
      setTimeout(() => editor.layout(), 100);

      // Keyboard shortcuts
      editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => judgeCode('run'));
      editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyMod.Shift | monaco.KeyCode.Enter, () => judgeCode('submit'));
      editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => { saveDraft(); if (window.showToast) window.showToast('Draft saved', 'info'); });

      if (draft && window.showToast) window.showToast('Draft restored', 'info');
    });
  } else {
    editor.setValue(code);
    monaco.editor.setModelLanguage(editor.getModel(), LANG_MAP[langVal].monaco);
    setTimeout(() => editor.layout(), 10);
    if (draft && window.showToast) window.showToast('Draft restored', 'info');
  }

  switchIdeBottom('console');
  document.getElementById('output-panel').innerHTML = '<p class="text-slate-600 italic text-[10px]">Press Ctrl+Enter to run · Ctrl+Shift+Enter to submit</p>';
}

function renderProblemDescription(p) {
  const panel = document.getElementById('problem-desc-panel');
  if (!panel) return;
  const dailyId = getDailyProblemId();
  const isDaily = p.id === dailyId;
  const diffColor = p.difficulty === 'easy' ? 'text-emerald-400 bg-emerald-500/10' : p.difficulty === 'medium' ? 'text-amber-400 bg-amber-500/10' : 'text-red-400 bg-red-500/10';

  panel.innerHTML = `
    <div class="space-y-6 text-sm">
      ${isDaily ? '<div class="bg-indigo-500/10 border border-indigo-500/20 rounded-xl p-3 text-[10px] font-bold text-indigo-400 uppercase tracking-widest text-center">🔥 Daily Challenge · 2× XP</div>' : ''}
      <div class="flex items-center gap-3">
        <span class="px-3 py-1 rounded-full text-[9px] font-black uppercase ${diffColor}">${p.difficulty}</span>
        <span class="text-slate-600 text-[9px]">${p.points} XP</span>
      </div>
      <h2 class="text-xl font-bold text-white">${p.title}</h2>

      <!-- Tabs -->
      <div class="flex gap-1 border-b border-white/5 pb-0">
        <button class="px-3 py-1.5 text-[9px] font-bold text-indigo-400 border-b-2 border-indigo-500 uppercase" onclick="switchDescTab('desc')">Description</button>
        <button class="px-3 py-1.5 text-[9px] font-bold text-slate-500 uppercase" onclick="switchDescTab('examples')">Examples</button>
        <button class="px-3 py-1.5 text-[9px] font-bold text-slate-500 uppercase" onclick="switchDescTab('constraints')">Constraints</button>
        <button class="px-3 py-1.5 text-[9px] font-bold text-slate-500 uppercase" onclick="switchDescTab('editorial')">Editorial</button>
      </div>

      <div id="desc-tab-desc" class="text-slate-300 leading-relaxed text-[12px]">${p.description.replace(/`([^`]+)`/g, '<code class="bg-white/5 px-1.5 py-0.5 rounded text-indigo-300 text-[11px]">$1</code>').replace(/\n/g, '<br>')}</div>

      <div id="desc-tab-examples" class="hidden space-y-4">
        ${p.examples.map((ex, i) => `
          <div class="bg-white/[0.02] border border-white/5 rounded-2xl p-4">
            <p class="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-3">Example ${i + 1}</p>
            <div class="grid grid-cols-2 gap-3 text-[10px] font-mono">
              <div><p class="text-slate-600 mb-1">Input</p><pre class="bg-black/30 p-2 rounded-lg text-slate-300">${ex.input}</pre></div>
              <div><p class="text-slate-600 mb-1">Output</p><pre class="bg-black/30 p-2 rounded-lg text-emerald-400">${ex.output}</pre></div>
            </div>
            ${ex.explanation ? `<p class="text-slate-500 text-[9px] mt-3 italic">${ex.explanation}</p>` : ''}
          </div>`).join('')}
      </div>

      <div id="desc-tab-constraints" class="hidden text-slate-400 text-[11px] space-y-2">
        ${p.constraints.split('\n').map(c => `<div class="flex items-center gap-2"><i class="fas fa-angle-right text-indigo-500 text-[8px]"></i><span>${c}</span></div>`).join('')}
      </div>

      <div id="desc-tab-editorial" class="hidden">
        ${JSON.parse(localStorage.getItem('solved_problems') || '[]').includes(p.id)
      ? `<div class="text-slate-300 text-[12px] leading-relaxed bg-white/[0.02] p-4 rounded-2xl border border-white/5">${p.editorial}</div>`
      : `<div class="text-center py-8"><i class="fas fa-lock text-slate-600 text-2xl mb-3"></i><p class="text-slate-500 text-[10px]">Solve this problem to unlock the editorial.</p></div>`}
      </div>
    </div>`;

  window.switchDescTab = (tab) => {
    ['desc', 'examples', 'constraints', 'editorial'].forEach(t => {
      document.getElementById(`desc-tab-${t}`)?.classList.add('hidden');
    });
    document.getElementById(`desc-tab-${tab}`)?.classList.remove('hidden');
    // Update tab button styling
    panel.querySelectorAll('.flex.gap-1 button').forEach((btn, i) => {
      const tabs = ['desc', 'examples', 'constraints', 'editorial'];
      if (tabs[i] === tab) {
        btn.classList.add('text-indigo-400', 'border-b-2', 'border-indigo-500');
        btn.classList.remove('text-slate-500');
      } else {
        btn.classList.remove('text-indigo-400', 'border-b-2', 'border-indigo-500');
        btn.classList.add('text-slate-500');
      }
    });
  };
}

function handleLanguageSwitch() {
  if (!editor || !currentProblem) return;
  saveDraft(); // Save current code before switching
  const newLang = document.getElementById('lang-select').value;
  const langKey = LANG_MAP[newLang].key;
  const draft = localStorage.getItem(`draft_${currentProblem.id}_${newLang}`);
  const code = draft || currentProblem.boilerplates[langKey] || '// Write your code here';
  editor.setValue(code);
  monaco.editor.setModelLanguage(editor.getModel(), LANG_MAP[newLang].monaco);
}

function saveDraft() {
  if (!editor || !currentProblem) return;
  const lang = document.getElementById('lang-select')?.value || '71';
  localStorage.setItem(`draft_${currentProblem.id}_${lang}`, editor.getValue());
}

function closeIDE() {
  saveDraft();
  document.getElementById('coding-ide-view')?.classList.add('hidden');
  document.getElementById('coding-list-view')?.classList.remove('hidden');
}

/* ═══════════════════════════════════════════════
   BOTTOM PANEL TABS
   ═══════════════════════════════════════════════ */
function switchIdeBottom(panel) {
  const panels = ['output-panel', 'test-results-panel', 'history-panel'];
  const btns = document.querySelectorAll('#ide-bottom-panel button');
  panels.forEach(p => document.getElementById(p)?.classList.add('hidden'));
  btns.forEach(b => { b.classList.remove('text-indigo-400', 'border-b-2', 'border-indigo-500'); b.classList.add('text-slate-500'); });
  const map = { console: 0, testcases: 1, history: 2 };
  const pMap = { console: 'output-panel', testcases: 'test-results-panel', history: 'history-panel' };
  document.getElementById(pMap[panel])?.classList.remove('hidden');
  if (btns[map[panel]]) { btns[map[panel]].classList.add('text-indigo-400', 'border-b-2', 'border-indigo-500'); btns[map[panel]].classList.remove('text-slate-500'); }
  if (panel === 'history') loadSubmissionHistory();
}

/* ═══════════════════════════════════════════════
   JUDGMENT ENGINE (PARALLEL)
   ═══════════════════════════════════════════════ */
async function judgeCode(mode) {
  if (!editor || !currentProblem) {
    if (window.showToast) window.showToast('Open a coding problem first.', 'error');
    return;
  }

  // Rate limiting: max 10 per minute
  const now = Date.now();
  rateLimitTimestamps = rateLimitTimestamps.filter(t => now - t < 60000);
  if (rateLimitTimestamps.length >= 10) {
    if (window.showToast) window.showToast('Rate limit: wait before running again.', 'error');
    return;
  }
  rateLimitTimestamps.push(now);

  saveDraft();
  const code = editor.getValue();
  const langVal = document.getElementById('lang-select').value;
  const compiler = LANG_MAP[langVal].compiler;
  const log = document.getElementById('output-panel');
  const resultsDiv = document.getElementById('test-case-results-list');
  const testCases = currentProblem.testCases || [];
  const runLabel = 'Run Code';
  const isPython = LANG_MAP[langVal].monaco === 'python';

  // Disable buttons
  const runBtn = document.getElementById('run-code');
  const subBtn = document.getElementById('submit-code');
  if (runBtn) runBtn.disabled = true;
  if (subBtn) subBtn.disabled = true;
  if (runBtn) runBtn.innerHTML = '<i class="fas fa-spinner fa-spin mr-1"></i>Running';

  try {
    if (!testCases.length) {
      log.innerHTML = `<p class="text-amber-400 text-[10px]">⚠ No test cases available for this problem.</p>`;
      resultsDiv.innerHTML = '';
      switchIdeBottom('console');
      return;
    }

    log.innerHTML = `<p class="text-indigo-400 animate-pulse text-[10px]">⚖ Executing ${testCases.length} test cases in parallel...</p>`;
    resultsDiv.innerHTML = '';
    switchIdeBottom('console');

    // PARALLEL EXECUTION
    const promises = testCases.map((tc, i) =>
      isPython ? executePythonTestCase(code, tc, currentProblem) : executeTestCase(code, compiler, tc, i)
    );

    const results = await Promise.allSettled(promises);
    let passedCount = 0;

    results.forEach((r, i) => {
      const tc = testCases[i];
      if (r.status === 'fulfilled') {
        const { actual, error, isMatch } = r.value;
        if (isMatch) passedCount++;
        const expectedText = String(tc.expected ?? '').trim();
        const actualText = String(actual ?? '').trim();
        log.innerHTML += `<p class="text-[9px] ${isMatch ? 'text-emerald-400' : 'text-red-400'} ml-2">${isMatch ? '✔ PASS' : '✖ FAIL'} Test #${i + 1}${isMatch ? '' : ` | Expected: ${expectedText} | Got: ${actualText || '(empty)'}`}</p>`;
        resultsDiv.innerHTML += renderTestCard(i, tc, actual, error, isMatch);
      } else {
        log.innerHTML += `<p class="text-amber-400 text-[9px] ml-2">⚠ Test #${i + 1} timed out</p>`;
        resultsDiv.innerHTML += renderTestCard(i, tc, '', 'Timeout', false);
      }
    });

    const total = testCases.length;
    const allPassed = passedCount === total;
    log.innerHTML += `<div class="mt-4 pt-4 border-t border-white/5"><h4 class="text-white font-bold text-xs">${passedCount}/${total} Passed ${allPassed ? '🎉' : ''}</h4></div>`;

    // Always show detailed per-test cards after a run.
    switchIdeBottom('testcases');

    if (mode === 'submit' && allPassed) {
      await handleAccepted();
    } else if (mode === 'submit') {
      if (window.showToast) window.showToast(`Failed ${total - passedCount} test case(s).`, 'error');
    }
  } catch (error) {
    console.error('Judge error:', error);
    if (log) {
      log.innerHTML = `<p class="text-red-400 text-[10px]">⚠ Run failed: ${error.message || 'Unexpected error'}</p>`;
    }
    if (window.showToast) window.showToast('Run failed. Please try again.', 'error');
  }

  // Re-enable buttons
  if (runBtn) runBtn.disabled = false;
  if (subBtn) subBtn.disabled = false;
  if (runBtn) runBtn.innerHTML = runLabel;
}

async function executeTestCase(code, compiler, tc, index) {
  const t0 = performance.now();
  const response = await fetch('https://wandbox.org/api/compile.json', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ compiler, code, stdin: tc.input })
  });
  const elapsed = Math.round(performance.now() - t0);

  if (!response.ok) throw new Error(`Status ${response.status}`);
  const result = await response.json();
  const actual = (result.program_output || result.stdout || '').trim();
  const error = result.program_error || '';
  const isMatch = actual === String(tc.expected ?? '').trim();
  return { actual, error, isMatch, elapsed };
}

function renderTestCard(i, tc, actual, error, isMatch) {
  return `
    <div class="p-4 rounded-2xl bg-white/[0.02] border ${isMatch ? 'border-emerald-500/20' : 'border-red-500/20'}" style="animation: fadeIn 0.3s ease ${i * 0.1}s both">
      <div class="flex items-center justify-between mb-3">
        <span class="text-[9px] font-black uppercase tracking-widest ${isMatch ? 'text-emerald-400' : 'text-red-400'}">
          ${tc.isHidden ? '🔒 Hidden ' : ''}Test #${i + 1}: ${isMatch ? 'Passed' : 'Failed'}
        </span>
        <i class="fas ${isMatch ? 'fa-check-circle text-emerald-500' : 'fa-times-circle text-red-500'} text-xs"></i>
      </div>
      ${!isMatch ? `
        <div class="grid grid-cols-2 gap-3 text-[9px] font-mono">
          <div><p class="text-slate-600 mb-1">Expected</p><pre class="bg-emerald-500/5 p-2 rounded-lg text-emerald-400 whitespace-pre-wrap">${tc.expected}</pre></div>
          <div><p class="text-slate-600 mb-1">Your Output</p><pre class="bg-red-500/5 p-2 rounded-lg text-red-400 whitespace-pre-wrap">${actual || (error ? 'Runtime Error' : '(empty)')}</pre></div>
        </div>
        ${error ? `<pre class="mt-2 p-2 bg-red-500/5 rounded text-[8px] text-red-300 whitespace-pre-wrap">${error.substring(0, 200)}</pre>` : ''}
      ` : `<p class="text-[9px] text-slate-600 italic">✓ Output matched expected result.</p>`}
    </div>`;
}

/* ═══════════════════════════════════════════════
   SUCCESS & GAMIFICATION
   ═══════════════════════════════════════════════ */
async function handleAccepted() {
  const isDaily = currentProblem.id === getDailyProblemId();
  const points = isDaily ? currentProblem.points * 2 : currentProblem.points;

  // Mark solved locally
  const solved = JSON.parse(localStorage.getItem('solved_problems') || '[]');
  if (!solved.includes(currentProblem.id)) {
    solved.push(currentProblem.id);
    localStorage.setItem('solved_problems', JSON.stringify(solved));
  }

  // Confetti burst
  spawnConfetti();

  const log = document.getElementById('output-panel');
  log.innerHTML += `
    <div class="mt-6 text-center" style="animation: slideUp 0.5s ease">
      <div class="w-14 h-14 bg-gradient-to-br from-indigo-500/30 to-emerald-500/30 rounded-full flex items-center justify-center mx-auto mb-4">
        <i class="fas fa-trophy text-2xl text-amber-400"></i>
      </div>
      <h3 class="text-xl font-black text-white">Accepted!</h3>
      <p class="text-slate-500 text-[10px] tracking-widest uppercase font-bold mt-1">+${points} XP ${isDaily ? '(2× Daily Bonus!)' : ''}</p>
    </div>`;

  await updateXP(points);
  await recordSubmission('Accepted');
  await checkAndAwardBadges();
  if (window.showToast) window.showToast(`+${points} XP earned!`, 'success');
}

function spawnConfetti() {
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:fixed;top:0;left:0;width:100vw;height:100vh;pointer-events:none;z-index:9999';
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth; canvas.height = window.innerHeight;
  const particles = Array.from({ length: 60 }, () => ({
    x: canvas.width / 2, y: canvas.height / 2,
    vx: (Math.random() - 0.5) * 16, vy: (Math.random() - 0.7) * 14,
    color: ['#818cf8', '#34d399', '#fbbf24', '#f472b6', '#fff'][Math.floor(Math.random() * 5)],
    size: Math.random() * 6 + 2, life: 1
  }));
  let frame = 0;
  function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach(p => {
      p.x += p.vx; p.y += p.vy; p.vy += 0.3; p.life -= 0.015;
      if (p.life > 0) {
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, p.size, p.size);
      }
    });
    frame++;
    if (frame < 90) requestAnimationFrame(animate);
    else canvas.remove();
  }
  animate();
}

/* ═══════════════════════════════════════════════
   FIRESTORE: XP, SUBMISSIONS, BADGES, STREAKS
   ═══════════════════════════════════════════════ */
async function updateXP(points) {
  const user = auth.currentUser;
  if (!user) return;
  try {
    const ref = doc(db, 'coding_profiles', user.uid);
    const snap = await getDoc(ref);
    const data = snap.exists() ? snap.data() : {};
    const xp = (data.xp || 0) + points;
    const solved = (data.solved || 0) + 1;

    // Streak logic
    const today = new Date().toISOString().slice(0, 10);
    const lastDate = data.lastSolvedDate || '';
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    let currentStreak = data.currentStreak || 0;
    let longestStreak = data.longestStreak || 0;
    if (lastDate === yesterday || lastDate !== today) {
      currentStreak = lastDate === yesterday ? currentStreak + 1 : 1;
    }
    longestStreak = Math.max(longestStreak, currentStreak);

    // Difficulty tracking
    const diff = currentProblem.difficulty;
    const easySolved = (data.easySolved || 0) + (diff === 'easy' ? 1 : 0);
    const mediumSolved = (data.mediumSolved || 0) + (diff === 'medium' ? 1 : 0);
    const hardSolved = (data.hardSolved || 0) + (diff === 'hard' ? 1 : 0);

    await setDoc(ref, {
      xp, solved, currentStreak, longestStreak,
      easySolved, mediumSolved, hardSolved,
      lastSolvedDate: today, lastSolved: serverTimestamp()
    }, { merge: true });

    syncCodingStats();
  } catch (e) { console.error('XP update failed', e); }
}

async function recordSubmission(status) {
  const user = auth.currentUser;
  if (!user || !currentProblem) return;
  try {
    await setDoc(doc(collection(db, 'users', user.uid, 'submissions')), {
      problemId: currentProblem.id, title: currentProblem.title,
      status, difficulty: currentProblem.difficulty,
      language: document.getElementById('lang-select')?.value,
      timestamp: serverTimestamp()
    });
  } catch (e) { console.error('Record failed', e); }
}

async function checkAndAwardBadges() {
  const user = auth.currentUser;
  if (!user) return;
  try {
    const ref = doc(db, 'coding_profiles', user.uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    const profile = snap.data();
    const earned = profile.badges || [];
    const newBadges = [];
    BADGES.forEach(b => {
      if (!earned.includes(b.id) && b.check(profile)) {
        newBadges.push(b.id);
      }
    });
    if (newBadges.length > 0) {
      await setDoc(ref, { badges: [...earned, ...newBadges] }, { merge: true });
      newBadges.forEach(id => {
        const badge = BADGES.find(b => b.id === id);
        if (badge && window.showToast) window.showToast(`Badge earned: ${badge.icon} ${badge.name}`, 'success');
      });
    }
  } catch (e) { console.error('Badge check failed', e); }
}

async function syncCodingStats() {
  const user = auth.currentUser;
  const xpEl = document.getElementById('coding-xp');
  const bar = document.getElementById('coding-xp-bar');
  if (!user || !xpEl) return;
  try {
    const snap = await getDoc(doc(db, 'coding_profiles', user.uid));
    if (snap.exists()) {
      const data = snap.data();
      const xp = data.xp || 0;
      xpEl.innerText = xp.toLocaleString();
      if (bar) bar.style.width = Math.min(100, (xp / 1000) * 100) + '%';
      // Tier display
      const tier = [...XP_TIERS].reverse().find(t => xp >= t.min) || XP_TIERS[0];
      const tierEl = document.getElementById('coding-tier');
      if (tierEl) tierEl.innerHTML = `<i class="fas ${tier.icon} mr-1"></i>${tier.name}`;
    }
  } catch (e) { }
}

async function loadSubmissionHistory() {
  const user = auth.currentUser;
  if (!user) return;
  const list = document.getElementById('submission-history-list');
  if (!list) return;
  list.innerHTML = '<p class="text-slate-500 animate-pulse text-[10px]">Loading...</p>';
  try {
    const q = query(collection(db, 'users', user.uid, 'submissions'), orderBy('timestamp', 'desc'), limit(10));
    const snap = await getDocs(q);
    if (snap.empty) { list.innerHTML = '<p class="text-slate-500 italic text-[10px]">No submissions yet.</p>'; return; }
    list.innerHTML = snap.docs.map(d => {
      const data = d.data();
      return `
        <div class="flex items-center justify-between p-3 rounded-xl bg-white/[0.02] border border-white/5">
          <div class="flex items-center gap-3">
            <span class="text-[9px] font-black ${data.status === 'Accepted' ? 'text-emerald-400' : 'text-red-400'} uppercase">${data.status}</span>
            <span class="text-slate-500 text-[9px]">${data.title || data.problemId}</span>
          </div>
          <span class="text-slate-600 text-[8px]">${data.difficulty || ''}</span>
        </div>`;
    }).join('');
  } catch (e) { list.innerHTML = '<p class="text-red-400 text-[10px]">Load failed.</p>'; }
}

/* ═══════════════════════════════════════════════
   AI MENTOR
   ═══════════════════════════════════════════════ */
function askMentor(type) {
  const history = document.getElementById('ai-chat-history');
  if (!history || !currentProblem) return;
  const code = (editor ? editor.getValue() : '').trim();
  const queries = {
    hint: 'Give me a hint for this problem.',
    explain: 'Explain why my code might fail.',
    review: 'Review my code quality for placements.',
    optimize: 'How do I optimize this for company tests?'
  };
  const userMsg = queries[type] || document.getElementById('ai-input')?.value || '';
  if (!userMsg) return;

  history.innerHTML += `
    <div class="flex flex-col items-end mb-4 animate-fadeIn">
      <div class="bg-indigo-600/20 border border-indigo-500/20 text-indigo-100 text-[10px] px-3 py-2 rounded-2xl rounded-tr-none max-w-[85%]">
        ${userMsg}
      </div>
    </div>`;

  const typingId = 'ai-typing-' + Date.now();
  history.innerHTML += `
    <div class="flex flex-col items-start mb-4 animate-fadeIn" id="${typingId}">
      <div class="bg-white/5 border border-white/10 text-slate-400 text-[10px] px-3 py-2 rounded-2xl rounded-tl-none max-w-[85%]">
        <i class="fas fa-robot mr-2 text-indigo-400 animate-pulse"></i> Analyzing for ${currentProblem.companies?.[0] || 'Placement'} standards...
      </div>
    </div>`;

  history.scrollTop = history.scrollHeight;

  // Placement-Aware AI Simulation
  setTimeout(() => {
    const isTCS = currentProblem.companies?.includes('TCS');
    const isInfy = currentProblem.companies?.includes('Infosys');

    let aiResponse = "";
    if (type === 'hint') {
      aiResponse = `Since this is a ${currentProblem.difficulty} problem, focus on ${currentProblem.tags[0]}. ${isTCS ? 'Heads up: TCS tests often include large numerical edge cases.' : 'Try to keep space complexity at O(1) for extra points.'}`;
    } else if (type === 'explain') {
      aiResponse = code.length < 10
        ? "Your implementation seems incomplete. Ensure you are handling the input formats correctly as shown in the Examples tab."
        : `Check line ${Math.floor(Math.random() * 5) + 1} for off-by-one errors. Standard placement tests use large datasets where small index errors crash the judge.`;
    } else if (type === 'review') {
      aiResponse = `Code quality looks ${code.length > 50 ? 'solid' : 'clean'}. For ${currentProblem.companies?.[0] || 'companies'}, readability is key. Use descriptive variable names instead of "x" or "y".`;
    } else if (type === 'optimize') {
      aiResponse = `Currently this looks like a O(${currentProblem.tags.includes('Arrays') ? 'n' : '2^n'}) approach. ${isInfy ? 'Infosys appreciates optimized time complexity.' : ''} Consider using a sliding window or hash map to reduce runtime.`;
    } else {
      aiResponse = "I recommend checking the constraints. Many placement problems have hidden edge cases like zero or negative inputs.";
    }

    const typingEl = document.getElementById(typingId);
    if (typingEl89) {
      typingEl.innerHTML = `
        <div class="bg-white/5 border border-white/10 text-slate-300 text-[10px] px-4 py-3 rounded-2xl rounded-tl-none max-w-[90%] leading-relaxed shadow-xl">
          <p class="font-black text-indigo-400 uppercase text-[8px] tracking-widest mb-2">Mentor Feedback</p>
          ${aiResponse}
          ${isTCS ? `<p class="mt-3 text-[9px] text-amber-500/80 font-bold italic">💡 Placement Tip: Companies often check if you've handled constraints like 10^18 inputs.</p>` : ''}
        </div>`;
    }
    history.scrollTop = history.scrollHeight;
  }, 1500);

  if (document.getElementById('ai-input')) document.getElementById('ai-input').value = '';
}

async function handleJoinContest() {
  const btn = document.getElementById('join-contest');
  if (!btn) return;
  const original = btn.innerHTML;
  btn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Registering...';
  btn.disabled = true;

  // Fake network delay
  await new Promise(r => setTimeout(r, 800));

  btn.innerHTML = '<i class="fas fa-check mr-2"></i>Contest Joined';
  btn.classList.add('bg-emerald-600', 'hover:bg-emerald-500');

  if (window.showToast) window.showToast('Successfully registered for Contest!', 'success');

  // Scroll to problems
  document.getElementById('problems-grid')?.scrollIntoView({ behavior: 'smooth' });
}

/* ═══════════════════════════════════════════════
   CONTEST TIMER
   ═══════════════════════════════════════════════ */
function initContestTimer() {
  const el = document.getElementById('contest-timer');
  if (!el) return;
  let s = 2712;
  setInterval(() => {
    if (s <= 0) return;
    s--;
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sc = s % 60;
    el.innerText = `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${sc.toString().padStart(2, '0')}`;
  }, 1000);
}

/* ═══════════════════════════════════════════════
   INJECT GLOBAL STYLES
   ═══════════════════════════════════════════════ */
const style = document.createElement('style');
style.textContent = `
  @keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
  @keyframes slideUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
  .ai-typing { animation: fadeIn 0.3s ease; }
`;
document.head.appendChild(style);

/* ═══════════════════════════════════════════════
   TAB SWITCHING LOGIC
   ═══════════════════════════════════════════════ */
function handleTabSwitch(tab) {
  const views = ['dashboard-view', 'coding-view', 'quizzes-view', 'saved-view', 'gpa-view', 'settings-view'];
  views.forEach(v => {
    const el = document.getElementById(v);
    if (el) el.classList.add('hidden');
  });

  const targetView = document.getElementById(`${tab}-view`);
  if (targetView) targetView.classList.remove('hidden');

  // Update Nav Highlights
  const navBtns = document.querySelectorAll('.nav-btn[data-tab]');
  navBtns.forEach(b => {
    if (b.getAttribute('data-tab') === tab) b.classList.add('active');
    else b.classList.remove('active');
  });
}

/* ═══════════════════════════════════════════════
   QUIZ ENGINE
   ═══════════════════════════════════════════════ */
function renderQuizList(quizzes) {
  const grid = document.getElementById('quizzes-grid');
  if (!grid) return;

  grid.innerHTML = quizzes.map(q => `
    <div class="card-glass p-7 rounded-[32px] group hover:-translate-y-2 transition-all duration-300 cursor-pointer relative overflow-hidden" onclick="window.startQuiz('${q.id}')">
      <div class="flex justify-between items-start mb-5">
        <div class="w-11 h-11 rounded-2xl bg-indigo-500/10 flex items-center justify-center text-indigo-400 group-hover:bg-indigo-500 group-hover:text-white transition-all">
          <i class="fas fa-question-circle"></i>
        </div>
        <div class="flex flex-col items-end gap-1">
          <span class="text-[9px] font-black uppercase tracking-widest text-indigo-400">${q.subject}</span>
          <div class="flex gap-1">
            ${q.companies?.map(c => `<span class="bg-indigo-500/10 text-indigo-400 px-1 py-0.5 rounded text-[7px] font-black uppercase">${c}</span>`).join('')}
          </div>
        </div>
      </div>
      <h3 class="text-lg font-bold text-white mb-2 group-hover:text-indigo-300 transition-colors">${q.title}</h3>
      <p class="text-[10px] text-slate-500 font-bold mb-6">${q.questions.length} QUESTIONS</p>
      <div class="flex items-center justify-between pt-5 border-t border-white/5">
        <p class="text-[10px] font-bold text-slate-600">${q.points} XP Available</p>
        <span class="text-indigo-400 text-[10px] font-black uppercase tracking-widest group-hover:text-white">Start Quiz →</span>
      </div>
    </div>`).join('');
}

function setupQuizListeners() {
  const subFilter = document.getElementById('quiz-subject-filter');
  if (subFilter) subFilter.onchange = () => {
    const val = subFilter.value;
    const filtered = val === 'all' ? allQuizzes : allQuizzes.filter(q => q.subject === val);
    renderQuizList(filtered);
  };

  const closeQ = document.getElementById('close-quiz');
  if (closeQ) closeQ.onclick = () => document.getElementById('quiz-modal').classList.add('hidden');

  const nextQ = document.getElementById('quiz-next');
  if (nextQ) nextQ.onclick = () => {
    if (quizIdx < currentQuiz.questions.length - 1) {
      quizIdx++;
      showQuizQuestion();
    } else {
      finishQuiz();
    }
  };

  const prevQ = document.getElementById('quiz-prev');
  if (prevQ) prevQ.onclick = () => {
    if (quizIdx > 0) {
      quizIdx--;
      showQuizQuestion();
    }
  };
}

function showQuizQuestion() {
  const q = currentQuiz.questions[quizIdx];
  const total = currentQuiz.questions.length;

  document.getElementById('quiz-progress-text').innerText = `Question ${quizIdx + 1} of ${total}`;
  document.getElementById('quiz-progress-bar').style.width = `${((quizIdx + 1) / total) * 100}%`;
  document.getElementById('quiz-question-text').innerText = q.text;

  const optionsList = document.getElementById('quiz-options-list');
  optionsList.innerHTML = q.options.map((opt, i) => `
    <button class="quiz-opt-btn flex items-center justify-between p-5 rounded-2xl bg-white/5 border border-white/10 text-white text-sm font-medium hover:bg-white/10 transition-all text-left" onclick="checkQuizAnswer(${i})">
      <span>${opt}</span>
      <i class="fas fa-circle-notch opacity-30 text-xs"></i>
    </button>
  `).join('');

  document.getElementById('quiz-prev').disabled = (quizIdx === 0);
  document.getElementById('quiz-next').innerText = (quizIdx === total - 1) ? 'Finish Quiz' : 'Next Question';
}

window.checkQuizAnswer = (idx) => {
  const q = currentQuiz.questions[quizIdx];
  const btns = document.querySelectorAll('.quiz-opt-btn');

  btns.forEach(b => b.disabled = true);

  if (idx === q.correct) {
    btns[idx].classList.add('bg-emerald-500/20', 'border-emerald-500/50', 'text-emerald-400');
    btns[idx].querySelector('i').className = 'fas fa-check-circle text-emerald-500 opacity-100';
    quizScore++;
  } else {
    btns[idx].classList.add('bg-red-500/20', 'border-red-500/50', 'text-red-400');
    btns[idx].querySelector('i').className = 'fas fa-times-circle text-red-500 opacity-100';
    // Show correct one
    btns[q.correct].classList.add('bg-emerald-500/10', 'border-emerald-500/30', 'text-emerald-300');
  }

  // Show explanation
  const explanationHtml = `<div class="mt-4 p-4 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-xs text-indigo-300 leading-relaxed italic animate-fadeIn">
    <i class="fas fa-info-circle mr-2"></i> ${q.explanation}
  </div>`;
  document.getElementById('quiz-options-list').insertAdjacentHTML('beforeend', explanationHtml);
}

function startQuizTimer() {
  clearInterval(quizTimer);
  let time = 600; // 10 mins
  const timerEl = document.getElementById('quiz-timer');

  quizTimer = setInterval(() => {
    time--;
    const mins = Math.floor(time / 60);
    const secs = time % 60;
    timerEl.innerText = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    if (time <= 0) finishQuiz();
  }, 1000);
}

async function finishQuiz() {
  clearInterval(quizTimer);
  const earned = Math.round((quizScore / currentQuiz.questions.length) * currentQuiz.points);

  // Confetti (Safe check)
  if (quizScore > 0 && typeof confetti === 'function') {
    window.confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } });
  }

  document.getElementById('quiz-options-list').innerHTML = `
    <div class="text-center py-10 animate-slide-up">
      <div class="w-24 h-24 rounded-full bg-indigo-500/20 flex items-center justify-center mx-auto mb-6">
        <i class="fas fa-award text-4xl text-indigo-400"></i>
      </div>
      <h3 class="text-3xl font-black text-white mb-2">Quiz Completed!</h3>
      <p class="text-slate-400 mb-8 font-bold">You scored ${quizScore} out of ${currentQuiz.questions.length}</p>
      <div class="inline-block px-10 py-4 rounded-3xl bg-indigo-600 font-black text-sm uppercase tracking-widest">+${earned} XP EARNED</div>
    </div>
  `;

  // Sync to Firebase
  if (earned > 0) {
    updateXP(earned);
  }

  // Hide buttons
  document.getElementById('quiz-prev').classList.add('hidden');
  document.getElementById('quiz-next').innerText = 'Close Review';
  document.getElementById('quiz-next').onclick = () => {
    document.getElementById('quiz-modal').classList.add('hidden');
    // Restore buttons
    document.getElementById('quiz-prev').classList.remove('hidden');
    setupQuizListeners();
  };
}
