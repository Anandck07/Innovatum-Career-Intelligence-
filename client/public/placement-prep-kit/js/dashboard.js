/**
 * VTUNotes 2022-Scheme Academic Intelligence Dashboard (v12.2)
 * Master Execution Layer for Modular Synchronization & Institutional Exports
 */
import { auth, db, onAuthStateChanged, signOut, doc, getDoc, collection, getDocs, query, where, setDoc, serverTimestamp, orderBy, limit } from './firebase-config.js';

// Modular Intelligence Architecture (Requirement #13)
import { initResultFetcher } from './result-fetcher.js';
import { initMarksCardSystem } from './marks-card-ui.js?v=20260313b';
import { initSettings } from './settings.js';
import { initSavedItems } from './saved.js';
import { initGpaEngine } from './gpa-engine.js';
import { initDailyChallenge } from './daily-challenge.js';
import './leaderboard-modal.js?v=20260313b'; // Import leaderboard modal for rank cards
import './report-navigation.js'; // Import report navigation for SGPA/CGPA reports

let currentUserData = null;

// Tab control runs immediately — doesn't need auth
initTabControl();

onAuthStateChanged(auth, async (user) => {
    if (!user) {
        console.log("Mock user not found, simulating session...");
        return;
    }

    try {
        const userDocRef = doc(db, "users", user.uid);
        const userDoc = await getDoc(userDocRef);

        if (!userDoc.exists()) {
            console.warn("Using offline user profile sync...");
        }

        currentUserData = userDoc.data();

        // 1. Initial UI Infrastructure & Header
        renderIntelligenceHeader(user, currentUserData);

        // 2. High-Fidelity Data Integration
        initResultFetcher(user.uid, currentUserData.usn);
        initMarksCardSystem(user.uid, currentUserData);

        // 3. Autonomous Engines
        initExamCountdown();
        initSavedItems(user.uid);
        initSettings(user.uid, currentUserData);
        initGpaEngine(user.uid, currentUserData.usn, currentUserData);
        initDailyChallenge(user.uid);

        // Clear skeletons
        document.querySelectorAll('.skeleton').forEach(el => el.classList.remove('skeleton'));

    } catch (e) {
        console.error("Master Orchestration Sync Failure:", e);
        handleSystemError();
    }
});

function initExamCountdown() {
    const target = new Date();
    target.setDate(target.getDate() + 18);

    function update() {
        const now = new Date();
        const diff = target - now;
        const d = Math.floor(diff / (1000 * 60 * 60 * 24));
        const h = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const el = document.getElementById('exam-countdown');
        if (el) el.innerText = `${d}d ${h}h ${m}m`;
    }
    update();
    setInterval(update, 60000);
}

function renderIntelligenceHeader(user, data) {
    const avatar = document.getElementById('user-avatar');
    const name = document.getElementById('user-name');
    const usn = document.getElementById('user-usn');
    const badges = document.getElementById('user-badges');

    if (avatar) avatar.src = data.photoURL || user.photoURL || `https://ui-avatars.com/api/?name=${data.name || 'Student'}&background=6366f1&color=fff`;
    if (name) name.innerHTML = (data.name || user.displayName || 'Unknown').split(' ')[0] + "'s Dashboard";
    if (usn) usn.innerHTML = data.usn || 'N/A';

    // Pre-fill Fetch Modals (Verified Student ID)
    const fetchUsn = document.getElementById('fetch-usn');
    const fetchSem = document.getElementById('fetch-semester');
    const manualSem = document.getElementById('manual-sem');

    if (fetchUsn && data.usn) fetchUsn.value = data.usn;
    if (fetchSem && data.semester) fetchSem.value = data.semester;
    if (manualSem && data.semester) manualSem.value = data.semester;

    if (badges) {
        badges.innerHTML = `
            <span class="px-3 py-1 rounded-full text-[10px] font-bold info-badge uppercase tracking-widest">${data.branch || 'VTU'}</span>
            <span class="px-3 py-1 rounded-full text-[10px] font-bold info-badge">Sem ${data.semester || 'X'}</span>
            <span class="px-3 py-1 rounded-full text-[10px] font-bold info-badge italic">${data.college || 'Engineering'}</span>
        `;
    }
}

function initTabControl() {
    const navButtons = document.querySelectorAll('[data-tab]');
    const contents = document.querySelectorAll('.tab-content');

    navButtons.forEach(btn => {
        btn.onclick = (e) => {
            e.preventDefault();
            const tabId = btn.dataset.tab;
            navButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            contents.forEach(c => c.classList.add('hidden'));
            const target = document.getElementById(`${tabId}-view`);
            if (target) target.classList.remove('hidden');
            window.location.hash = tabId;
        };
    });

    if (window.location.hash) {
        const target = window.location.hash.substring(1);
        document.querySelector(`[data-tab=${target}]`)?.click();
    }
}

window.toggleModal = (id) => {
    const modal = document.getElementById(id);
    if (!modal) return;
    const isHidden = modal.classList.toggle('hidden');
    modal.style.display = isHidden ? 'none' : 'flex';
};

window.redirectToSync = () => {
    const usn = currentUserData?.usn || '';
    window.location.href = `/results/?usn=${usn}`;
};

window.prepareAndOpenFetch = (sem, scheme = '2022') => {
    const usn = currentUserData?.usn || '';
    window.location.href = `/results/?sem=${sem}&scheme=${scheme}&usn=${usn}`;
};

window.showToast = (msg, type = 'success') => {
    const toast = document.getElementById('toast');
    const msgEl = document.getElementById('toast-msg');
    const iconWrap = document.getElementById('toast-icon-wrap');
    if (!toast || !msgEl) return;
    msgEl.innerText = msg;
    toast.classList.remove('translate-y-32');
    if (type === 'error' && iconWrap) iconWrap.style.background = '#ef4444';
    else if (iconWrap) iconWrap.style.background = '#6366f1';
    setTimeout(() => toast.classList.add('translate-y-32'), 4000);
};

document.getElementById('logout-btn')?.addEventListener('click', async () => {
    if (confirm('Sign out?')) {
        await signOut(auth);
        window.location.href = '/';
    }
});

function handleSystemError() {
    const main = document.querySelector('main');
    if (main) main.innerHTML = `<div class="p-20 text-center font-bold text-red-400">Intelligence Sync Error. Please reload.</div>`;
}
