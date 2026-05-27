/**
 * VTUNotes Academic Rank & Analytics Core (V13.0)
 * High-precision calculation for Class Rank, Percentile, Placement Readiness, and Cumulative Analytics.
 */
import { db } from './firebase-config.js';
import { collection, getDocs, query, where, orderBy } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { calculateSemesterAnalyticsAccurate, calculateCumulativeAnalyticsAccurate, generateProgressChartData } from './semester-analytics.js';
import { getCachedStudentAnalytics } from './analytics-cache.js';

let resultsChart = null;

function normalizeBranchCode(value) {
    const raw = String(value || '').trim().toUpperCase();
    const map = {
        'CS': 'CSE',
        'CSE': 'CSE',
        'IS': 'ISE',
        'ISE': 'ISE',
        'EC': 'ECE',
        'ECE': 'ECE',
        'CVL': 'CV',
        'CIVIL': 'CV',
        'CV': 'CV',
        'MECH': 'ME',
        'MECHANICAL': 'ME',
        'ME': 'ME',
        'EE': 'EEE',
        'EEE': 'EEE',
        'AI&ML': 'AIML',
        'AI ML': 'AIML',
        'AIML': 'AIML'
    };
    return map[raw] || raw;
}

function getBranchCandidates(value) {
    const canonical = normalizeBranchCode(value);
    const reverseAliases = {
        'CSE': ['CSE', 'CS'],
        'ISE': ['ISE', 'IS'],
        'ECE': ['ECE', 'EC'],
        'CV': ['CV', 'CVL', 'CIVIL'],
        'ME': ['ME', 'MECH', 'MECHANICAL'],
        'EEE': ['EEE', 'EE'],
        'AIML': ['AIML', 'AI&ML', 'AI ML']
    };
    return [...new Set([String(value || '').toUpperCase(), canonical, ...(reverseAliases[canonical] || [])].filter(Boolean))];
}

export async function initGpaEngine(uid, usn, userData = {}) {
    const resultsRef = collection(db, "users", uid, "results");
    const q = query(resultsRef, orderBy("semester", "asc"));
    const [snapshot, cachedAnalytics] = await Promise.all([
        getDocs(q),
        getCachedStudentAnalytics(usn).catch(() => null)
    ]);

    if (snapshot.empty && !cachedAnalytics) {
        updateAnalyticsUI(0, 0, 0, [], 0, [], { rank: 'N/A', global: 'N/A', percentile: '0' }, 'Low');
        return;
    }

    let allResults = [];
    snapshot.forEach(docSnap => {
        const res = docSnap.data();
        allResults.push(res);
    });

    // Hybrid cache: use precomputed cumulative analytics when available.
    let cumulative = null;
    if (cachedAnalytics?.cumulative) {
        cumulative = {
            cgpa: Number(cachedAnalytics.cumulative.cgpa || 0),
            overallPercentage: Number(cachedAnalytics.cumulative.overallPercentage || 0),
            backlogSubjects: [],
            averageSgpa: Number(cachedAnalytics.cumulative.averageSgpa || 0),
            totalCredits: Number(cachedAnalytics.cumulative.totalCredits || 0)
        };
    }

    if (!cumulative || cumulative.cgpa === 0) {
        cumulative = await calculateCumulativeAnalyticsAccurate(allResults, {
            usn,
            scheme: userData?.scheme,
            branch: userData?.branch
        });
    }

    // Extract individual values
    const cgpa = cumulative.cgpa;
    const percentage = cumulative.overallPercentage;
    const backlogs = cumulative.backlogSubjects;
    // Calculate latest semester SGPA (100% Correct logic)
    let latestSgpa = 0;
    if (allResults.length > 0) {
        // Results are already ordered by semester ASC from the query
        const latestSem = allResults[allResults.length - 1];
        // Ensure we calculate it using the accurate logic
        const semAnalytics = await calculateSemesterAnalyticsAccurate(latestSem);
        latestSgpa = semAnalytics.sgpa;
    }

    // 1. INSTITUTIONAL RANK INTELLIGENCE (V13.0)
    const rankData = await calculateInstitutionalRank(usn, cgpa);

    // 2. Placement Readiness Analytics
    const placementScore = Math.max(0, (cgpa * 10) - (backlogs.length * 10));
    const placementLevel = placementScore > 85 ? 'High (Premium)' : (placementScore > 65 ? 'Moderate' : 'Low');

    updateAnalyticsUI(cgpa, percentage, latestSgpa, backlogs, placementScore, allResults, rankData, placementLevel);
    renderTimelineChart(allResults);
    generateIntelligenceSuggestions(allResults, backlogs, rankData);
}

export async function calculateInstitutionalRank(usn, cgpa) {
    if (!usn || cgpa === 0) return { rank: 'N/A', percentile: '0', global: 'N/A' };

    const usnUpper = usn.toUpperCase();
    const branchCode = normalizeBranchCode(usn.substring(5, 7));
    const branchCandidates = getBranchCandidates(usn.substring(5, 7));
    const collegeCode5 = usnUpper.substring(0, 5);
    const collegeCode3 = usnUpper.substring(0, 3);

    try {
        const leaderboardRef = collection(db, "global_leaderboard");
        const branchSnapshots = await Promise.all(branchCandidates.map((candidate) =>
            getDocs(query(leaderboardRef, where("branch", "==", candidate)))
        ));

        const peersByUsn = new Map();
        branchSnapshots.forEach((snapshot) => {
            snapshot.forEach((docSnap) => {
                const peer = docSnap.data() || {};
                const peerUsn = String(peer.usn || '').toUpperCase();
                if (!peerUsn) return;
                if (normalizeBranchCode(peer.branch) !== branchCode) return;
                peersByUsn.set(peerUsn, peer);
            });
        });

        const peers = [...peersByUsn.values()];
        const globalRank = peers.filter((peer) => Number(peer.cgpa || 0) > cgpa).length + 1;

        // Count peers in same college + branch (Class Rank), supporting
        // both legacy and current college code storage formats.
        let classRankHigherCount = 0;
        peers.forEach((peer) => {
            const peerCollege = String(peer.college || '').toUpperCase();
            const sameCollege = peerCollege === collegeCode5 || peerCollege === collegeCode3;
            if (sameCollege && Number(peer.cgpa || 0) > cgpa) {
                classRankHigherCount += 1;
            }
        });
        const classRank = classRankHigherCount + 1;

        // Percentile estimation relative to total synced students in branch
        const totalInBranch = peers.length || 1;
        const percentile = Math.max(0, 100 - (globalRank / totalInBranch * 100));

        return {
            rank: classRank,
            global: globalRank,
            percentile: percentile.toFixed(1),
            totalInBranch
        };
    } catch (e) {
        console.warn("[RANK] Query restricted or index missing. Returning estimates.", e);
        return { rank: "---", global: "---", percentile: "---" };
    }
}

function updateAnalyticsUI(cgpa, perc, latest, backlogs, placement, results, rankData, level) {
    // Analytics Dashboard Widgets
    const pScoreEl = document.getElementById('placement-score');
    const pLevelEl = document.getElementById('placement-level');
    const rankEl = document.getElementById('class-rank');
    const globalRankEl = document.getElementById('global-rank');
    const percentileEl = document.getElementById('rank-percentile');
    const backlogsMainEl = document.getElementById('backlogs-count');
    const backlogCountVault = document.getElementById('backlog-count-vault');
    const sgpaAvgEl = document.getElementById('sgpa-avg');

    if (pScoreEl) pScoreEl.innerText = placement.toFixed(0);
    if (pLevelEl) {
        pLevelEl.innerHTML = `Readiness: <span class="text-indigo-400">${level}</span>`;
    }
    if (rankData) {
        if (rankEl) rankEl.innerText = rankData.rank !== 'N/A' ? `#${rankData.rank}` : "---";
        if (globalRankEl) globalRankEl.innerText = rankData.global !== 'N/A' ? `#${rankData.global}` : "---";
        if (percentileEl) percentileEl.innerText = `${rankData.percentile}%`;
    } else {
        if (rankEl) rankEl.innerText = "---";
        if (globalRankEl) globalRankEl.innerText = "---";
        if (percentileEl) percentileEl.innerText = "---";
    }

    if (backlogsMainEl) backlogsMainEl.innerText = backlogs.length;
    if (backlogCountVault) backlogCountVault.innerText = backlogs.length;
    if (sgpaAvgEl) sgpaAvgEl.innerText = latest.toFixed(2);

    // Vault Master Stats
    const cgpaDisplay = document.getElementById('vault-cgpa-display');
    const cgpaRing = document.getElementById('vault-cgpa-ring');
    const percDisplay = document.getElementById('vault-percentage');

    if (cgpaDisplay) cgpaDisplay.innerText = cgpa.toFixed(2);
    if (percDisplay) percDisplay.innerText = `${perc.toFixed(1)}% Conversion`;

    // Average Marks (Institutional Average)
    const avgMarksEl = document.getElementById('avg-marks-display');
    if (avgMarksEl && results.length > 0) {
        let allSubjects = [];
        results.forEach(r => { if (r.subjects) allSubjects = allSubjects.concat(r.subjects); });
        const totalMarks = allSubjects.reduce((sum, s) => sum + (parseInt(s.total) || 0), 0);
        const count = allSubjects.filter(s => (parseInt(s.total) || 0) > 0).length;
        avgMarksEl.innerText = count > 0 ? (totalMarks / count).toFixed(1) : "00";
    }

    if (cgpaRing) {
        const offset = Math.max(0, 465 - (cgpa / 10) * 465);
        cgpaRing.style.strokeDashoffset = offset;
    }

    // Mini Backlog Radar
    const backlogList = document.getElementById('backlog-mini-list');
    if (backlogList) {
        backlogList.innerHTML = backlogs.length > 0
            ? backlogs.slice(0, 5).map(b => `<div class="p-2 bg-red-500/5 rounded-xl border border-red-500/10 text-[9px] font-black text-red-500 uppercase tracking-widest">${b.code} - ${b.name} [F]</div>`).join('')
            : `<div class="p-4 text-center text-[10px] text-emerald-500 font-bold italic opacity-60">Excellent! All subjects cleared.</div>`;
    }
}

function generateIntelligenceSuggestions(results, backlogs, rank) {
    const list = document.getElementById('ai-suggestions');
    if (!list) return;
    list.innerHTML = '';

    const tips = [];
    if (backlogs.length > 0) tips.push({ msg: "Immediate Priority: Clearance of 2022-Scheme backlogs required to improve institutional percentile.", color: "red" });
    if (rank.percentile > 90) tips.push({ msg: "Exceptional Performance: You are in the top 10% of synced VTU candidates. Maintain consistency for university rank.", color: "emerald" });
    else if (rank.percentile < 50) tips.push({ msg: "Performance Alert: Your CGPA is below the branch median. Re-sync academic records to refine global rank.", color: "amber" });

    tips.push({ msg: "Placement Readiness: Focus on professional subjects to increase your evaluation index.", color: "blue" });

    list.innerHTML = tips.map(t => `
        <div class="bg-white/5 p-4 rounded-2xl border border-white/5 flex gap-4 animate-slide-up">
            <div class="w-1.5 h-auto bg-${t.color}-500 rounded-full"></div>
            <p class="text-[10px] font-bold text-slate-400 uppercase leading-relaxed tracking-wider">${t.msg}</p>
        </div>
    `).join('');
}

function renderTimelineChart(data) {
    const canvas = document.getElementById('sgpa-timeline-chart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    if (resultsChart) {
        resultsChart.destroy();
        resultsChart = null;
    }

    // Use new analytics engine for chart data
    const chartData = generateProgressChartData(data);

    resultsChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: chartData.labels,
            datasets: [{
                label: 'SGPA Trend',
                data: chartData.sgpaData,
                borderColor: '#6366f1',
                borderWidth: 5,
                tension: 0.4,
                pointRadius: 6,
                pointBackgroundColor: '#fff',
                fill: true,
                backgroundColor: 'rgba(99, 102, 241, 0.05)'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                y: { min: 0, max: 10, ticks: { color: '#64748b', font: { weight: 'black' } }, grid: { borderDash: [4, 4], color: 'rgba(255,255,255,0.05)' } },
                x: { ticks: { color: '#64748b', font: { weight: 'black' } }, grid: { display: false } }
            }
        }
    });
}
