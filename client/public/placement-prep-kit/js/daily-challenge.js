import { auth, db } from './firebase-config.js';
import { doc, getDoc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

let dailyProblems = [];
let dailyQuizzes = [];
let completedTasks = new Set();
let todayKey = '';

export async function initDailyChallenge(uid) {
    console.log('🚀 Daily Challenge System Initialized');
    todayKey = new Date().toISOString().slice(0, 10);
    
    // Load state from local storage or firestore
    const localData = localStorage.getItem(`daily_${todayKey}`);
    if (localData) {
        const parsed = JSON.parse(localData);
        completedTasks = new Set(parsed.completed || []);
    }

    try {
        const [probRes, quizRes] = await Promise.all([
            fetch('/data/problems.json'),
            fetch('/data/quizzes.json')
        ]);
        const allProblems = await probRes.json();
        const allQuizzes = await quizRes.json();

        // Seeded Selection
        const seed = todayKey.split('-').reduce((a, b) => a + parseInt(b), 0);
        dailyProblems = getSeededItems(allProblems, 3, seed);
        
        // Flatten all questions from all quizzes
        const allQuestions = allQuizzes.flatMap(q => q.questions.map(quest => ({ ...quest, subject: q.subject })));
        dailyQuizzes = getSeededItems(allQuestions, 3, seed + 100);

        renderDailyChallenges();
        startDailyTimer();
        updateDailyProgress();
        checkDailyBadge();

    } catch (e) {
        console.error('Daily Challenge loading failed', e);
    }
}

function getSeededItems(items, count, seed) {
    const result = [];
    const tempItems = [...items];
    let currentSeed = seed;
    
    for (let i = 0; i < count; i++) {
        // Simple seeded random
        const x = Math.sin(currentSeed++) * 10000;
        const rand = x - Math.floor(x);
        const index = Math.floor(rand * tempItems.length);
        result.push(tempItems.splice(index, 1)[0]);
    }
    return result;
}

function renderDailyChallenges() {
    const probGrid = document.getElementById('daily-problems-grid');
    const quizGrid = document.getElementById('daily-quizzes-grid');
    if (!probGrid || !quizGrid) return;

    // Render Problems
    probGrid.innerHTML = dailyProblems.map((p, i) => {
        const isDone = completedTasks.has(`prob_${p.id}`);
        const diffColor = p.difficulty === 'easy' ? 'text-emerald-400 bg-emerald-500/10' : p.difficulty === 'medium' ? 'text-amber-400 bg-amber-500/10' : 'text-red-400 bg-red-500/10';
        
        return `
            <div class="card-glass p-6 rounded-[28px] border border-white/5 relative group hover:border-indigo-500/30 transition-all ${isDone ? 'opacity-60 border-emerald-500/20' : ''}">
                <div class="flex justify-between items-start mb-4">
                    <span class="px-2.5 py-0.5 rounded-full text-[8px] font-black uppercase ${diffColor}">${p.difficulty}</span>
                    <span class="text-[9px] font-bold text-slate-500 tracking-wider">+${p.points} XP</span>
                </div>
                <h4 class="text-base font-bold text-white mb-4 flex items-center gap-2">
                    ${isDone ? '<i class="fas fa-check-circle text-emerald-500"></i>' : ''}
                    ${p.title}
                </h4>
                <div class="flex items-center justify-between">
                    <div class="flex gap-1.5">
                        ${p.tags.slice(0, 2).map(t => `<span class="text-[8px] font-bold text-slate-600 uppercase bg-white/5 px-2 py-0.5 rounded">${t}</span>`).join('')}
                    </div>
                    <button onclick="window.loadProblem('${p.id}')" class="bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all">
                        ${isDone ? 'View Solution' : 'Solve Challenge'} 
                    </button>
                </div>
            </div>
        `;
    }).join('');

    // Render Quizzes
    quizGrid.innerHTML = dailyQuizzes.map((q, i) => {
        const isDone = completedTasks.has(`quiz_${i}`);
        return `
            <div class="card-glass p-6 rounded-[28px] border border-white/5 relative group transition-all" id="daily-quiz-card-${i}">
                <div class="flex justify-between items-start mb-4">
                    <span class="text-[9px] font-black uppercase tracking-[0.3em] text-indigo-400 font-bold">${q.subject || 'Theory'}</span>
                    <span class="text-[10px] font-bold text-slate-600">+10 XP</span>
                </div>
                <p class="text-[13px] font-bold text-white mb-6 leading-relaxed">${q.text}</p>
                <div class="grid grid-cols-1 gap-2" id="daily-quiz-options-${i}">
                    ${isDone ? `
                        <div class="p-4 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-[10px] text-indigo-300 italic animate-fadeIn">
                            <i class="fas fa-check-circle mr-2 text-emerald-400"></i>Challenge completed! Answer: ${q.options[q.correct]}
                        </div>
                    ` : q.options.map((opt, optIdx) => `
                        <button onclick="window.checkDailyQuiz(${i}, ${optIdx})" class="text-left p-3.5 rounded-xl bg-white/5 border border-white/10 text-[11px] text-slate-400 hover:bg-white/10 hover:border-white/20 transition-all font-medium">
                            ${opt}
                        </button>
                    `).join('')}
                </div>
            </div>
        `;
    }).join('');
}

window.checkDailyQuiz = async (qIdx, optIdx) => {
    if (completedTasks.has(`quiz_${qIdx}`)) return;

    const q = dailyQuizzes[qIdx];
    const optsDiv = document.getElementById(`daily-quiz-options-${qIdx}`);
    const card = document.getElementById(`daily-quiz-card-${qIdx}`);
    const buttons = optsDiv.querySelectorAll('button');

    // Feedback
    buttons.forEach(b => b.disabled = true);
    const isCorrect = optIdx === q.correct;

    if (isCorrect) {
        buttons[optIdx].classList.add('bg-emerald-500/20', 'border-emerald-500/50', 'text-emerald-400');
        if (window.showToast) window.showToast('Excellent! +10 XP earned.', 'success');
    } else {
        buttons[optIdx].classList.add('bg-red-500/20', 'border-red-500/50', 'text-red-400');
        buttons[q.correct].classList.add('bg-emerald-500/10', 'border-emerald-500/30', 'text-emerald-300');
        if (window.showToast) window.showToast('Wrong answer.', 'error');
    }

    completedTasks.add(`quiz_${qIdx}`);
    saveProgress();

    if (q.explanation) {
        optsDiv.insertAdjacentHTML('beforeend', `
            <div class="mt-4 p-4 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-[10px] text-indigo-300 leading-relaxed italic animate-fadeIn">
                <i class="fas fa-info-circle mr-2 text-indigo-400"></i>${q.explanation}
            </div>
        `);
    }

    updateDailyProgress();
    checkDailyBadge();
};

function saveProgress() {
    localStorage.setItem(`daily_${todayKey}`, JSON.stringify({
        completed: Array.from(completedTasks)
    }));
}

function updateDailyProgress() {
    const total = 6;
    const progressEl = document.getElementById('daily-progress-text');
    if (progressEl) progressEl.innerText = `${completedTasks.size}/${total}`;
}

function startDailyTimer() {
    const timerEl = document.getElementById('daily-timer');
    if (!timerEl) return;

    const updateTimer = () => {
        const now = new Date();
        const tomorrow = new Date();
        tomorrow.setHours(24, 0, 0, 0);
        
        const diff = tomorrow - now;
        const hours = Math.floor(diff / 3600000);
        const mins = Math.floor((diff % 3600000) / 60000);
        const secs = Math.floor((diff % 60000) / 1000);
        
        timerEl.innerText = `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };

    updateTimer();
    setInterval(updateTimer, 1000);
}

function checkDailyBadge() {
    const badge = document.getElementById('daily-badge');
    if (badge) {
        if (completedTasks.size < 6) {
            badge.classList.remove('hidden');
        } else {
            badge.classList.add('hidden');
        }
    }
}

// Observe solve events from coding-core.js via localStorage
setInterval(() => {
    if (document.hidden) return;
    const solved = JSON.parse(localStorage.getItem('solved_problems') || '[]');
    let changed = false;
    dailyProblems.forEach(p => {
        if (solved.includes(p.id) && !completedTasks.has(`prob_${p.id}`)) {
            completedTasks.add(`prob_${p.id}`);
            changed = true;
        }
    });

    if (changed) {
        saveProgress();
        renderDailyChallenges();
        updateDailyProgress();
        checkDailyBadge();
    }
}, 2000);
