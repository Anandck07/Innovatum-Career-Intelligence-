/**
 * VTUNotes Ranking Leaderboard Modal (V1.0)
 * Interactive leaderboard modal for Class Rank and VTU Rank visualization
 */
import { fetchClassRanking, fetchVTURanking, filterStudents } from './leaderboard-data.js';
import { calculateSemesterAnalyticsAccurate, calculateCumulativeAnalyticsAccurate, generateProgressChartData } from './semester-analytics.js';

let currentRankingData = null;
let currentSearchTerm = '';
let currentFilters = {};
let previousBodyOverflow = '';
let previousHtmlOverflow = '';

function ensureLeaderboardModalStyles() {
    const styleId = 'leaderboard-modal-runtime-style';
    if (document.getElementById(styleId)) return;

    const style = document.createElement('style');
    style.id = styleId;
    style.textContent = `
        .leaderboard-modal-shell {
            max-height: 92vh;
        }

        .leaderboard-scroll {
            overflow-y: auto !important;
            overscroll-behavior: contain;
            scrollbar-width: none;
            -ms-overflow-style: none;
        }

        .leaderboard-scroll::-webkit-scrollbar {
            width: 0 !important;
            height: 0 !important;
            display: none !important;
            background: transparent !important;
        }

        .leaderboard-scroll::-webkit-scrollbar-track,
        .leaderboard-scroll::-webkit-scrollbar-thumb {
            background: transparent !important;
            border: 0 !important;
        }
    `;

    document.head.appendChild(style);
}

/**
 * Open class rank leaderboard modal
 * @param {string} usn - Current user's USN
 * @param {number} semester - Semester number
 */
export async function openClassRankModal(usn, semester = null) {
    try {
        showLoadingModal('Loading Class Rank...');
        const rankingData = await fetchClassRanking(usn, semester);
        currentRankingData = rankingData;
        renderLeaderboardModal(rankingData);
    } catch (error) {
        showErrorModal('Failed to load class ranking. Please try again.');
        console.error('[LEADERBOARD MODAL] Class rank error:', error);
    }
}

/**
 * Open VTU rank leaderboard modal
 * @param {string} usn - Current user's USN
 * @param {number} semester - Semester number
 */
export async function openVTURankModal(usn, semester = null) {
    try {
        showLoadingModal('Loading VTU Rank...');
        const rankingData = await fetchVTURanking(usn, semester);
        currentRankingData = rankingData;
        renderLeaderboardModal(rankingData);
    } catch (error) {
        showErrorModal('Failed to load VTU ranking. Please try again.');
        console.error('[LEADERBOARD MODAL] VTU rank error:', error);
    }
}

/**
 * Render the leaderboard modal
 * @param {Object} rankingData - Ranking data from leaderboard-data.js
 */
function renderLeaderboardModal(rankingData) {
    ensureLeaderboardModalStyles();

    const { type, students: rawStudents, stats: rawStats, currentUserUsn, filters } = rankingData;
    
    // 1. Accurately patch the local student list for total precision parity
    const metricKey = rankingData.metricKey || (filters.semester ? 'sgpa' : 'cgpa');
    const students = rawStudents.map(s => {
        if (s.usn === currentUserUsn && window.__currentAccurateAnalytics?.[filters.semester]?.[metricKey]) {
            const accurate = window.__currentAccurateAnalytics[filters.semester][metricKey];
            return { ...s, [metricKey]: accurate, percentage: accurate * 10 };
        }
        return s;
    });

    // 2. Re-calculate stats based on patched data
    const values = students.map(s => Number(s[metricKey] || 0));
    const stats = {
        total: students.length,
        avgValue: values.length > 0 ? values.reduce((a, b) => a + b, 0) / values.length : 0,
        highestValue: Math.max(...values, 0),
        lowestValue: Math.min(...values, values.length > 0 ? values[0] : 0)
    };
    const metricLabel = rankingData.metricLabel || (filters.semester ? 'SGPA' : 'CGPA');
    const isClassRank = type === 'class';
    const title = isClassRank ? 'Class Rank Leaderboard' : 'VTU Rank Leaderboard';
    const cohortLabel = [
        filters.scheme ? `${filters.scheme} Scheme` : null,
        filters.batch ? `${filters.batch} Batch` : null,
        filters.semester ? `Sem ${filters.semester}` : null
    ].filter(Boolean).join(' | ');
    const subtitle = isClassRank 
        ? `${filters.college} - ${filters.branch} Branch${cohortLabel ? ` | ${cohortLabel}` : ''}` 
        : `${filters.branch} Branch - All VTU Colleges${cohortLabel ? ` | ${cohortLabel}` : ''}`;

    const currentUser = students.find(s => s.usn === currentUserUsn);
    const userRank = currentUser ? currentUser.rank : 'N/A';

    const html = `
        <div id="leaderboard-modal-overlay" class="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in" onclick="window.closeLeaderboardModal(event)">
            <div class="leaderboard-modal-shell bg-gradient-to-br from-slate-900 to-slate-950 rounded-[32px] border border-white/10 shadow-2xl max-w-7xl w-full max-h-[92vh] overflow-hidden flex flex-col" onclick="event.stopPropagation()">
                
                <div class="bg-gradient-to-r from-indigo-600/20 to-purple-600/20 p-8 border-b border-white/10">
                    <div class="flex items-center justify-between mb-4">
                        <div>
                            <h2 class="text-2xl font-black text-white uppercase tracking-wider mb-2 flex items-center gap-3">
                                <i class="fas fa-trophy text-amber-400"></i>
                                ${title}
                            </h2>
                            <p class="text-sm font-bold text-slate-400 uppercase tracking-widest">${subtitle}</p>
                        </div>
                        <button onclick="window.closeLeaderboardModal()" class="w-12 h-12 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center transition-all active:scale-95">
                            <i class="fas fa-times text-white text-xl"></i>
                        </button>
                    </div>

                    ${currentUser ? `
                        <div class="bg-gradient-to-br from-indigo-500/20 to-purple-500/20 p-6 rounded-[24px] border border-indigo-500/30 mt-6">
                            <div class="flex items-center justify-between">
                                <div class="flex items-center gap-4">
                                    <div class="w-16 h-16 rounded-2xl bg-indigo-500/20 border-2 border-indigo-400 flex items-center justify-center">
                                        <span class="text-2xl font-black text-indigo-300">#${userRank}</span>
                                    </div>
                                    <div>
                                        <div class="text-xs font-black text-slate-400 uppercase tracking-widest mb-1">Your Position</div>
                                        <div class="text-lg font-black text-white">${currentUser.name}</div>
                                        <div class="text-xs font-bold text-slate-400">${currentUser.usn}</div>
                                    </div>
                                </div>
                                <div class="text-right">
                                    <div class="text-3xl font-black text-white mb-1">${(window.__currentAccurateAnalytics?.[filters.semester]?.[metricKey] || Number(currentUser[metricKey] || 0)).toFixed(2)}</div>
                                    <div class="text-xs font-bold text-slate-400 uppercase">${metricLabel}</div>
                                </div>
                            </div>
                        </div>
                    ` : ''}
                </div>

                <div class="overflow-y-auto flex-1 min-h-0 leaderboard-scroll">
                <div class="px-8 py-6 bg-black/20 border-b border-white/5">
                    <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div class="bg-white/5 p-4 rounded-2xl border border-white/5">
                            <div class="text-2xl font-black text-white mb-1">${stats.total}</div>
                            <div class="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Students Analyzed</div>
                        </div>
                        <div class="bg-white/5 p-4 rounded-2xl border border-white/5">
                            <div class="text-2xl font-black text-emerald-400 mb-1">${Number(stats.avgValue ?? stats.avgCgpa ?? 0).toFixed(2)}</div>
                            <div class="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Average ${metricLabel}</div>
                        </div>
                        <div class="bg-white/5 p-4 rounded-2xl border border-white/5">
                            <div class="text-2xl font-black text-amber-400 mb-1">${Number(stats.highestValue ?? stats.highestCgpa ?? 0).toFixed(2)}</div>
                            <div class="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Highest ${metricLabel}</div>
                        </div>
                        <div class="bg-white/5 p-4 rounded-2xl border border-white/5">
                            <div class="text-2xl font-black text-rose-400 mb-1">${Number(stats.lowestValue ?? stats.lowestCgpa ?? 0).toFixed(2)}</div>
                            <div class="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Lowest ${metricLabel}</div>
                        </div>
                    </div>
                </div>

                <div class="px-8 py-4 bg-black/10 border-b border-white/5">
                    <div class="relative">
                        <i class="fas fa-search absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"></i>
                        <input 
                            type="text" 
                            id="leaderboard-search-input"
                            placeholder="Search by name or USN..." 
                            class="w-full bg-white/5 border border-white/10 rounded-2xl pl-12 pr-4 py-3 text-sm font-bold text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                            oninput="window.handleLeaderboardSearch(event)"
                        />
                    </div>
                </div>

                <div class="px-8 py-6">
                    <table class="w-full">
                        <thead class="sticky top-0 bg-slate-900 z-10">
                            <tr class="border-b border-white/10">
                                <th class="text-left p-4 text-[9px] font-black text-slate-400 uppercase tracking-widest">Rank</th>
                                <th class="text-left p-4 text-[9px] font-black text-slate-400 uppercase tracking-widest">Name</th>
                                ${!isClassRank ? '<th class="text-left p-4 text-[9px] font-black text-slate-400 uppercase tracking-widest">College</th>' : ''}
                                <th class="text-left p-4 text-[9px] font-black text-slate-400 uppercase tracking-widest">USN</th>
                                <th class="text-center p-4 text-[9px] font-black text-slate-400 uppercase tracking-widest">${metricLabel}</th>
                                <th class="text-center p-4 text-[9px] font-black text-slate-400 uppercase tracking-widest">Percentage</th>
                            </tr>
                        </thead>
                        <tbody id="leaderboard-table-body">
                            ${renderLeaderboardRows(students, currentUserUsn, isClassRank, metricKey, filters)}
                        </tbody>
                    </table>
                </div>

                <div class="px-8 py-4 bg-black/20 border-t border-white/10 flex items-center justify-between">
                    <div class="text-xs font-bold text-slate-500">
                        <i class="fas fa-info-circle mr-2"></i>
                        ${filters.semester ? 'Rankings based on synced semester results' : 'Rankings updated in real-time based on synced results'}
                    </div>
                    <button onclick="window.closeLeaderboardModal()" class="bg-indigo-600 hover:bg-indigo-500 px-6 py-3 rounded-2xl text-xs font-black uppercase tracking-widest transition-all active:scale-95">
                        Close
                    </button>
                </div>
                </div>
            </div>
        </div>
    `;

    // Remove existing modal if any
    const existingModal = document.getElementById('leaderboard-modal-overlay');
    if (existingModal) {
        existingModal.remove();
    }

    // Append to body
    document.body.insertAdjacentHTML('beforeend', html);

    // Lock page scroll so only modal content scrolls.
    if (!previousBodyOverflow) {
        previousBodyOverflow = document.body.style.overflow || '';
    }
    if (!previousHtmlOverflow) {
        previousHtmlOverflow = document.documentElement.style.overflow || '';
    }
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
}

/**
 * Render leaderboard table rows
 * @param {Array} students - Array of student data
 * @param {string} currentUserUsn - Current user's USN
 * @param {boolean} isClassRank - Whether this is class rank (hides college column)
 * @returns {string} HTML string for table rows
 */
function renderLeaderboardRows(students, currentUserUsn, isClassRank, metricKey = 'cgpa', filters = {}) {
    if (students.length === 0) {
        return `
            <tr>
                <td colspan="${isClassRank ? 5 : 6}" class="text-center py-12">
                    <div class="text-slate-500 font-bold">No students found</div>
                </td>
            </tr>
        `;
    }

    return students.map(student => {
        const isCurrentUser = student.usn === currentUserUsn;
        const rowClass = isCurrentUser 
            ? 'bg-indigo-500/20 border-l-4 border-l-indigo-500' 
            : 'hover:bg-white/[0.02]';
        
        const rankBadgeClass = student.rank <= 3 
            ? 'bg-gradient-to-br from-amber-500 to-amber-600 text-white' 
            : 'bg-white/5 text-slate-300';

        return `
            <tr class="${rowClass} border-b border-white/5 transition-colors">
                <td class="p-4">
                    <div class="flex items-center gap-2">
                        <div class="w-10 h-10 rounded-xl ${rankBadgeClass} flex items-center justify-center font-black text-sm">
                            ${student.rank <= 3 ? '🏆' : student.rank}
                        </div>
                        ${isCurrentUser ? '<span class="px-2 py-1 bg-indigo-500 text-white text-[8px] font-black uppercase rounded-full">You</span>' : ''}
                    </div>
                </td>
                <td class="p-4">
                    <div class="font-black text-white text-sm uppercase">${student.name}</div>
                </td>
                ${!isClassRank ? `<td class="p-4"><div class="text-xs font-bold text-slate-400 uppercase">${student.college}</div></td>` : ''}
                <td class="p-4">
                    <div class="text-xs font-mono font-bold text-indigo-300 uppercase">${student.usn}</div>
                </td>
                <td class="p-4 text-center">
                    <div class="text-lg font-black text-white">${(isCurrentUser && window.__currentAccurateAnalytics?.[filters.semester]?.[metricKey] ? window.__currentAccurateAnalytics[filters.semester][metricKey] : Number(student[metricKey] || 0)).toFixed(2)}</div>
                </td>
                <td class="p-4 text-center">
                    <div class="text-sm font-bold text-emerald-400">${Number(student.percentage || 0).toFixed(1)}%</div>
                </td>
            </tr>
        `;
    }).join('');
}

/**
 * Show loading modal
 * @param {string} message - Loading message
 */
function showLoadingModal(message) {
    const html = `
        <div id="leaderboard-modal-overlay" class="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center">
            <div class="bg-slate-900 rounded-[32px] border border-white/10 p-12 text-center">
                <div class="animate-spin w-16 h-16 border-4 border-indigo-500 border-t-transparent rounded-full mx-auto mb-6"></div>
                <div class="text-white font-bold text-lg">${message}</div>
            </div>
        </div>
    `;
    
    const existingModal = document.getElementById('leaderboard-modal-overlay');
    if (existingModal) {
        existingModal.remove();
    }
    
    document.body.insertAdjacentHTML('beforeend', html);
}

/**
 * Show error modal
 * @param {string} message - Error message
 */
function showErrorModal(message) {
    const html = `
        <div id="leaderboard-modal-overlay" class="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center" onclick="window.closeLeaderboardModal(event)">
            <div class="bg-slate-900 rounded-[32px] border border-rose-500/30 p-12 text-center max-w-md" onclick="event.stopPropagation()">
                <div class="w-16 h-16 bg-rose-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
                    <i class="fas fa-exclamation-triangle text-rose-500 text-3xl"></i>
                </div>
                <div class="text-white font-bold text-lg mb-6">${message}</div>
                <button onclick="window.closeLeaderboardModal()" class="bg-rose-600 hover:bg-rose-500 px-8 py-3 rounded-2xl text-sm font-black uppercase tracking-widest transition-all">
                    Close
                </button>
            </div>
        </div>
    `;
    
    const existingModal = document.getElementById('leaderboard-modal-overlay');
    if (existingModal) {
        existingModal.remove();
    }
    
    document.body.insertAdjacentHTML('beforeend', html);
}

/**
 * Close leaderboard modal
 * @param {Event} event - Click event (optional)
 */
export function closeLeaderboardModal(event) {
    if (event && event.target.id !== 'leaderboard-modal-overlay') {
        return; // Only close when clicking overlay
    }
    
    const modal = document.getElementById('leaderboard-modal-overlay');
    if (modal) {
        modal.classList.add('animate-fade-out');
        setTimeout(() => {
            modal.remove();
            document.body.style.overflow = previousBodyOverflow;
            document.documentElement.style.overflow = previousHtmlOverflow;
            previousBodyOverflow = '';
            previousHtmlOverflow = '';
        }, 200);
    } else {
        document.body.style.overflow = previousBodyOverflow;
        document.documentElement.style.overflow = previousHtmlOverflow;
        previousBodyOverflow = '';
        previousHtmlOverflow = '';
    }
    
    // Reset state
    currentRankingData = null;
    currentSearchTerm = '';
    currentFilters = {};
}

/**
 * Handle search input
 * @param {Event} event - Input event
 */
export function handleLeaderboardSearch(event) {
    if (!currentRankingData) return;
    
    const searchTerm = event.target.value;
    currentSearchTerm = searchTerm;
    
    // Filter students
    const filtered = filterStudents(
        currentRankingData.students, 
        searchTerm, 
        currentFilters
    );
    
    // Re-render table body
    const tbody = document.getElementById('leaderboard-table-body');
    if (tbody) {
        const isClassRank = currentRankingData.type === 'class';
        const metricKey = currentRankingData.metricKey || (currentRankingData.filters?.semester ? 'sgpa' : 'cgpa');
        tbody.innerHTML = renderLeaderboardRows(filtered, currentRankingData.currentUserUsn, isClassRank, metricKey, currentRankingData.filters);
    }
}

// Expose functions to window for onclick handlers
window.closeLeaderboardModal = closeLeaderboardModal;
window.handleLeaderboardSearch = handleLeaderboardSearch;
window.openClassRankModal = openClassRankModal;
window.openVTURankModal = openVTURankModal;
