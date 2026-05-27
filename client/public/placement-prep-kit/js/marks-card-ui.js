/**
 * Institutional Result UI (V13.0 Renderer)
 * High-fidelity rendering of verified academic marks cards with comprehensive analytics.
 */
import { db } from './firebase-config.js';
import { collection, query, orderBy, getDocs, doc, getDoc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { downloadMarksCardPDF } from './pdf-export.js';
import { calculateInstitutionalRank } from './gpa-engine.js';
import { calculateSemesterAnalytics, calculateSemesterAnalyticsAccurate, calculateCumulativeAnalyticsAccurate } from './semester-analytics.js';
import { openClassRankModal, openVTURankModal } from './leaderboard-modal.js?v=20260313b';
import { fetchClassRanking, fetchVTURanking } from './leaderboard-data.js';

const schemeFileMap = {
    '2018': '/syllabus-engine/2018_scheme.json',
    '2021': '/syllabus-engine/2021_scheme.json',
    '2022': '/syllabus-engine/2022_scheme.json',
    '2025': '/syllabus-engine/2025_scheme.json'
};
const schemeDataCache = {};

function ensureMarksCardRuntimeStyles() {
    const styleId = 'marks-card-runtime-style';
    if (document.getElementById(styleId)) return;

    const style = document.createElement('style');
    style.id = styleId;
    style.textContent = `
        .marks-scroll-hidden {
            scrollbar-width: none !important;
            -ms-overflow-style: none !important;
            overflow-y: hidden !important;
        }

        .marks-scroll-hidden::-webkit-scrollbar {
            width: 0px !important;
            height: 0px !important;
            display: none !important;
            background: transparent !important;
            appearance: none !important;
        }

        .marks-scroll-hidden::-webkit-scrollbar-track {
            display: none !important;
            background: transparent !important;
        }

        .marks-scroll-hidden::-webkit-scrollbar-thumb {
            display: none !important;
            background: transparent !important;
        }
    `;

    document.head.appendChild(style);
}

function normalizeScheme(value) {
    return String(value || '2022').trim();
}

function normalizeBranchForScheme(branch, scheme) {
    const value = String(branch || '').trim().toUpperCase();
    const branchAliases = {
        'AIML': 'AIML',
        'AI&ML': 'AIML',
        'AI ML': 'AIML',
        'CSE': 'CSE',
        'ISE': 'ISE',
        'ECE': 'ECE',
        'EEE': scheme === '2018' ? 'EE' : 'EEE',
        'EE': scheme === '2018' ? 'EE' : 'EEE',
        'CV': 'CV',
        'CIVIL': 'CV',
        'ME': 'ME',
        'MECH': 'ME',
        'MECHANICAL': 'ME',
        'MT': 'MT'
    };

    return branchAliases[value] || value;
}

async function getSchemeData(scheme) {
    const normalizedScheme = normalizeScheme(scheme);
    if (schemeDataCache[normalizedScheme]) return schemeDataCache[normalizedScheme];

    const filePath = schemeFileMap[normalizedScheme];
    if (!filePath) {
        throw new Error(`Unsupported scheme: ${normalizedScheme}`);
    }

    const response = await fetch(filePath);
    if (!response.ok) {
        throw new Error(`Unable to load scheme file: ${filePath}`);
    }

    const data = await response.json();
    schemeDataCache[normalizedScheme] = data;
    return data;
}

function convertTotalToGradePoints(totalMarks) {
    const marks = parseInt(totalMarks, 10);
    if (Number.isNaN(marks)) return 0;
    if (marks >= 90) return 10;
    if (marks >= 80) return 9;
    if (marks >= 70) return 8;
    if (marks >= 60) return 7;
    if (marks >= 55) return 6;
    if (marks >= 50) return 5;
    if (marks >= 40) return 4;
    return 0;
}

async function buildCreditLookup(scheme, branch, semester) {
    const normalizedScheme = normalizeScheme(scheme);
    const normalizedBranch = normalizeBranchForScheme(branch, normalizedScheme);
    const data = await getSchemeData(normalizedScheme);
    const lookup = new Map();
    const semesterLookup = new Map();

    data
        .filter(subject => Number(subject.semester) === Number(semester))
        .forEach(subject => {
            const code = String(subject.subject_code || '').trim().toUpperCase();
            if (!code) return;

            if (!semesterLookup.has(code)) {
                semesterLookup.set(code, Number(subject.credits) || 0);
            }

            if ((subject.branch === normalizedBranch || subject.branch === 'COMMON') && (!lookup.has(code) || subject.branch !== 'COMMON')) {
                lookup.set(code, Number(subject.credits) || 0);
            }
        });

    return { lookup, semesterLookup };
}

function getCreditFromLookup(subject, creditSources) {
    const directCredit = Number(subject?.credits ?? subject?.credit ?? 0);
    if (Number.isFinite(directCredit) && directCredit > 0) return directCredit;

    const code = String(subject.code || subject.subject_code || '').trim().toUpperCase();
    const lookups = [creditSources.lookup, creditSources.semesterLookup].filter(Boolean);

    for (const currentLookup of lookups) {
        if (currentLookup.has(code)) return currentLookup.get(code);
    }

    const compactCode = code.replace(/\s+/g, '');
    for (const currentLookup of lookups) {
        if (currentLookup.has(compactCode)) return currentLookup.get(compactCode);
    }

    const withoutSuffix = compactCode.replace(/[A-Z]$/, '');
    for (const currentLookup of lookups) {
        if (currentLookup.has(withoutSuffix)) return currentLookup.get(withoutSuffix);
    }

    const candidatePrefixes = [compactCode, withoutSuffix]
        .filter(Boolean)
        .map(value => value.substring(0, 6))
        .filter(Boolean);
    for (const currentLookup of lookups) {
        for (const lookupCode of currentLookup.keys()) {
            const normalizedLookupCode = String(lookupCode || '').toUpperCase().replace(/\s+/g, '');
            const lookupPrefix = normalizedLookupCode.substring(0, 6);
            if (lookupPrefix && candidatePrefixes.includes(lookupPrefix)) {
                return Number(currentLookup.get(lookupCode)) || 0;
            }
        }
    }

    const extractNumericCore = (value = '') => {
        const match = String(value || '').toUpperCase().match(/(\d{3})/);
        return match ? match[1] : '';
    };
    const targetCore = extractNumericCore(compactCode);
    if (targetCore) {
        for (const currentLookup of lookups) {
            for (const lookupCode of currentLookup.keys()) {
                const normalizedLookupCode = String(lookupCode || '').toUpperCase().replace(/\s+/g, '');
                if (extractNumericCore(normalizedLookupCode) === targetCore) {
                    return Number(currentLookup.get(lookupCode)) || 0;
                }
            }
        }
    }

    // 6. Mandatory Non-Credit Course Protection
    if (compactCode.startsWith('BPE') || compactCode.startsWith('BYO') || 
        compactCode.startsWith('BNS') || compactCode.startsWith('BNC')) {
        return 0;
    }

    return 0;
}

function getSubjectMarks(subject) {
    return parseInt(subject?.total ?? subject?.total_marks ?? subject?.marks, 10) || 0;
}

function getSubjectMaxMarks(subject = {}) {
    const explicit = parseInt(subject?.max_marks ?? subject?.maximum_marks ?? subject?.maxMarks ?? subject?.out_of, 10);
    if (Number.isFinite(explicit) && explicit > 0) return explicit;

    const internal = parseInt(subject?.internal ?? subject?.internal_marks ?? subject?.internals, 10);
    const external = parseInt(subject?.external ?? subject?.external_marks ?? subject?.externals, 10);
    if (Number.isFinite(internal) && Number.isFinite(external) && (internal + external) > 100) {
        return 200;
    }

    const marks = getSubjectMarks(subject);
    if (marks > 100) return 200;

    const code = String(subject?.code || subject?.subject_code || '').toUpperCase();
    const name = String(subject?.name || subject?.subject || '').toUpperCase();
    if (code.endsWith('786') || name.includes('MAJOR PROJECT') || name.includes('PHASE-II')) {
        return 200;
    }

    return 100;
}

function getStoredSemesterAnalytics(semesterData = {}) {
    const sgpa = Number(semesterData.sgpa || 0);
    const percentage = Number(semesterData.percentage || 0);
    const totalMarks = Number(semesterData.totalMarks || 0);
    const totalCredits = Number(semesterData.totalCredits ?? semesterData.credits ?? 0);
    const passedCredits = Number(semesterData.passedCredits ?? totalCredits);
    const backlogCount = Number(semesterData.backlogCount || 0);
    const status = String(semesterData.status || '').trim();

    const maxMarks = Array.isArray(semesterData.subjects) && semesterData.subjects.length > 0
        ? semesterData.subjects.reduce((sum, subject) => sum + getSubjectMaxMarks(subject), 0)
        : Array.isArray(semesterData.total)
            ? semesterData.total.reduce((sum, total, index) => {
                const synthesizedSubject = {
                    total,
                    code: semesterData.subject_code?.[index],
                    name: semesterData.subject_name?.[index],
                    internals: semesterData.internals?.[index],
                    externals: semesterData.externals?.[index]
                };
                return sum + getSubjectMaxMarks(synthesizedSubject);
            }, 0)
            : 0;

    const hasStoredValues = sgpa > 0 || percentage > 0 || totalMarks > 0 || totalCredits > 0;
    if (!hasStoredValues) return null;

    return {
        sgpa: Number(sgpa.toFixed(2)),
        percentage: Number(percentage.toFixed(2)),
        totalMarks,
        maxMarks,
        backlogs: [],
        backlogCount: backlogCount > 0 ? backlogCount : (status.toUpperCase() === 'BACKLOG' ? 1 : 0),
        totalCredits,
        passedCredits,
        status: status || (backlogCount > 0 ? 'Backlog' : 'Clear')
    };
}

function calculateSemesterAnalyticsFromCredits(subjects, creditSources) {
    const safeSubjects = Array.isArray(subjects) ? subjects : [];
    let totalGradePoints = 0;
    let totalCredits = 0;
    let totalMarks = 0;
    let maxMarks = 0;
    let passedCredits = 0;
    const backlogs = [];
    const backlogResults = new Set(['F', 'FAIL', 'AB', 'ABSENT']);

    safeSubjects.forEach(subject => {
        const marks = getSubjectMarks(subject);
        const grade = convertTotalToGradePoints(marks);
        const credits = getCreditFromLookup(subject, creditSources);
        const result = String(subject.result || '').trim().toUpperCase();
        const isBacklog = backlogResults.has(result);
        const effectiveGrade = isBacklog ? 0 : grade;

        totalMarks += marks;
        maxMarks += getSubjectMaxMarks(subject);
        totalCredits += credits;
        totalGradePoints += credits * effectiveGrade;

        if (isBacklog) {
            backlogs.push({
                code: subject.code,
                name: subject.name,
                marks,
                result: subject.result
            });
        } else {
            passedCredits += credits;
        }
    });

    const sgpa = totalCredits > 0 ? (totalGradePoints / totalCredits) : 0;
    const percentage = maxMarks > 0 ? ((totalMarks / maxMarks) * 100) : 0;

    return {
        sgpa: Number(sgpa.toFixed(2)),
        percentage: Number(percentage.toFixed(2)),
        totalMarks,
        maxMarks,
        backlogs,
        backlogCount: backlogs.length,
        totalCredits,
        passedCredits,
        status: backlogs.length === 0 ? 'Clear' : 'Backlog'
    };
}

export async function initMarksCardSystem(uid, userData) {
    const resultView = document.getElementById('active-marks-card-ui');
    const analyticsView = document.getElementById('semester-analytics-panel');
    const tabs = document.querySelectorAll('#sem-explorer-tabs .sem-tab');
    if (!uid || !resultView) return;

    try {
        // STEP 1: LOAD VERIFIED ACADEMIC RECORDS
        const resultsRef = collection(db, "users", uid, "results");
        const querySnapshot = await getDocs(resultsRef);

        // Cache data locally for fast switching
        const resultsMap = {};
        const allSemesterResults = [];

        querySnapshot.forEach(doc => {
            const semesterData = doc.data();
            resultsMap[doc.id] = semesterData;
            allSemesterResults.push({
                semester: parseInt(doc.id),
                ...semesterData
            });

            // Highlight tabs that have data
            const tab = document.querySelector(`#sem-explorer-tabs .sem-tab[data-sem="${doc.id}"]`);
            if (tab) {
                tab.classList.add('border-b-2', 'border-indigo-500');
            }
        });

        const renderSemesterView = async (sem) => {
            const activeTab = document.querySelector(`#sem-explorer-tabs .sem-tab[data-sem="${sem}"]`);

            // UI State
            tabs.forEach(t => t.classList.remove('active'));
            if (activeTab) activeTab.classList.add('active');

            if (resultsMap[sem] && (resultsMap[sem].subject_code || []).length > 0) {
                // Render marks card
                await renderMarksCard(resultView, resultsMap[sem]);

                // Calculate and render semester analytics in real-time
                if (analyticsView) {
                    await renderSemesterAnalytics(analyticsView, resultsMap[sem], userData?.usn, userData);
                }
            } else {
                resultView.innerHTML = `
                        <div class="card-glass border border-white/10 rounded-[32px] overflow-hidden">
                            <div class="text-center py-24 animate-fade-in bg-black/40 backdrop-blur-xl">
                                <div class="w-20 h-20 bg-indigo-500/10 rounded-3xl flex items-center justify-center mx-auto mb-8 border border-indigo-500/20 shadow-inner">
                                    <i class="fas fa-satellite-dish text-3xl text-indigo-400"></i>
                                </div>
                                <h3 class="text-sm font-black text-white uppercase tracking-[0.2em] mb-3">Sem ${sem} Not Fetched Yet</h3>
                                <p class="text-[11px] text-slate-500 font-bold max-w-[280px] mx-auto leading-relaxed mb-10 px-6">
                                    This academic record is currently empty. Please synchronize with VTU portal to verify your results.
                                </p>
                                <button onclick="window.prepareAndOpenFetch('${sem}')" 
                                    class="bg-indigo-600 hover:bg-indigo-500 text-white px-12 py-5 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all shadow-xl shadow-indigo-600/30 border border-white/10 flex items-center gap-3 mx-auto active:scale-95 group">
                                    <i class="fas fa-bolt text-amber-400 group-hover:animate-pulse"></i>
                                    Fetch Sem ${sem} Result
                                </button>
                            </div>
                        </div>
                    `;
                if (analyticsView) {
                    analyticsView.innerHTML = '';
                }
            }
        };

        // STEP 2: SETUP TAB CLICKS WITH REAL-TIME ANALYTICS
        tabs.forEach(tab => {
            tab.onclick = async () => {
                const sem = tab.dataset.sem;
                await renderSemesterView(sem);
            };
        });

        // Cache all semester results globally for CGPA calculations before first render.
        window.__allSemesterResults = allSemesterResults.sort((a, b) => a.semester - b.semester);

        // Auto-select latest available semester OR Sem 1
        const availableSems = Object.keys(resultsMap).sort((a, b) => b - a);
        if (availableSems.length > 0) {
            await renderSemesterView(availableSems[0]);
        } else {
            const firstSem = tabs[0]?.dataset?.sem;
            if (firstSem) await renderSemesterView(firstSem);
        }

        // Export all results (all semesters) into one consolidated PDF report.
        const multiDownloadBtn = document.getElementById('multi-download-btn');
        if (multiDownloadBtn) {
            multiDownloadBtn.onclick = async () => {
                if (!window.__allSemesterResults || window.__allSemesterResults.length === 0) {
                    window.showToast?.('No synced results found to export.', 'error');
                    return;
                }

                const originalHtml = multiDownloadBtn.innerHTML;
                multiDownloadBtn.disabled = true;
                multiDownloadBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Preparing Export...';

                try {
                    await exportAllResultsPdf(window.__allSemesterResults, userData || {});
                    window.showToast?.('All semester results exported successfully!', 'success');
                } catch (e) {
                    console.error('[EXPORT ALL FAIL]', e);
                    window.showToast?.('Failed to export all results.', 'error');
                } finally {
                    multiDownloadBtn.disabled = false;
                    multiDownloadBtn.innerHTML = originalHtml;
                }
            };
        }

    } catch (error) {
        console.error("[MARKS CARD SYSTEM FAIL]", error);
    }
}

export async function renderMarksCard(container, data) {
    if (!container || !data) return;

    ensureMarksCardRuntimeStyles();

    const verifiedOn = new Date(data.lastSynced?.toDate?.() || data.createdAt || Date.now());
    const shortDate = verifiedOn.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
    });
    const longDate = verifiedOn.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
    });
    const scheme = data.scheme || '2022';
    const reportId = `VTU-${(data.usn || 'NA').toUpperCase()}-S${data.semester || '1'}-${Date.now().toString(36).toUpperCase()}`;

    // FORCE ACCURATE CALCULATION (100% Correct logic)
    let analytics = await calculateSemesterAnalyticsAccurate({
        ...data,
        usn: data.usn || 'student',
        scheme: data.scheme || '2022',
        branch: data.branch || (data.usn || '').substring(5, 7)
    });

    // First-open safety fallback: if SGPA is zero, hydrate from authoritative global semester cache.
    if (Number(analytics?.sgpa || 0) <= 0) {
        const contextUsn = String(data?.usn || '').toUpperCase();
        const contextSemester = Number(data?.semester || 0);
        if (contextUsn && contextSemester > 0) {
            try {
                const globalRef = doc(db, 'results_global', contextUsn, 'semesters', String(contextSemester));
                const globalSnap = await getDoc(globalRef);
                if (globalSnap.exists()) {
                    const globalData = globalSnap.data() || {};
                    const globalSgpa = Number(globalData.sgpa || 0);
                    if (Number.isFinite(globalSgpa) && globalSgpa > 0) {
                        analytics = {
                            ...(analytics || {}),
                            sgpa: Number(globalSgpa.toFixed(2)),
                            percentage: Number((Number(globalData.percentage || analytics?.percentage || 0)).toFixed(2)),
                            totalMarks: Number(globalData.totalMarks || analytics?.totalMarks || 0),
                            maxMarks: Number(analytics?.maxMarks || ((Array.isArray(globalData.subjects) ? globalData.subjects.length : 0) * 100)),
                            totalCredits: Number(globalData.totalCredits || analytics?.totalCredits || 0),
                            passedCredits: Number(globalData.passedCredits || analytics?.passedCredits || analytics?.totalCredits || 0),
                            backlogCount: Number(globalData.backlogCount || analytics?.backlogCount || 0),
                            status: String(globalData.status || analytics?.status || 'Clear')
                        };
                    }
                }
            } catch (error) {
                console.warn('[MARKS-CARD] Global semester fallback failed:', error?.message || error);
            }
        }
    }

    // Calculate CGPA if all semester results are available
    let cgpa = null;
    if (window.__allSemesterResults && window.__allSemesterResults.length > 0) {
        const contextUsn = data?.usn || '';
        const contextScheme = data?.scheme || '2022';
        const contextBranch = data?.branch || contextUsn.substring(5, 7);
        const cumulativeAnalytics = await calculateCumulativeAnalyticsAccurate(window.__allSemesterResults, {
            usn: contextUsn,
            scheme: contextScheme,
            branch: contextBranch
        });
        cgpa = cumulativeAnalytics.cgpa;
    }

    const html = `
        <div class="bg-white p-6 md:p-8 rounded-2xl border border-indigo-100 space-y-6 animate-slide-up shadow-2xl text-slate-900">
            <div class="grid grid-cols-1 md:grid-cols-[1fr_2fr_1fr] gap-4 items-start pb-4 border-b-2 border-blue-800">
                <div class="text-left">
                    <a href="https://vtunotes.org" target="_blank" rel="noopener noreferrer" class="flex items-center gap-2 mb-1 hover:opacity-80 transition-opacity cursor-pointer group">
                        <i class="fas fa-graduation-cap text-blue-800 text-lg group-hover:scale-110 transition-transform"></i>
                        <div>
                            <div class="text-[15px] font-black tracking-wide text-blue-800">VTUNotes</div>
                            <div class="text-[8px] font-semibold uppercase tracking-wide text-slate-500">Student Academic Analytics Platform</div>
                        </div>
                    </a>
                </div>

                <div class="text-center">
                    <div class="text-[14px] font-black tracking-wide text-blue-800">VISVESVARAYA TECHNOLOGICAL UNIVERSITY</div>
                    <div class="text-[9px] font-semibold text-slate-600 mb-1">BELAGAVI, KARNATAKA, INDIA</div>
                    <div class="text-[11px] font-bold text-slate-700">Semester ${data.semester || '1'} Marks Card - <span>${scheme}</span> Scheme</div>
                </div>

                <div class="text-right">
                    <div class="text-[8px] mb-1"><span class="font-bold uppercase tracking-wide text-slate-500">Generated</span><div class="font-semibold text-slate-800">${shortDate}</div></div>
                    <div class="text-[8px] mb-1"><span class="font-bold uppercase tracking-wide text-slate-500">Report ID</span><div class="font-semibold text-slate-800">${reportId}</div></div>
                    <div class="inline-block bg-emerald-100 text-emerald-800 px-2 py-1 rounded text-[8px] font-bold"><i class="fas fa-check-circle"></i> VERIFIED</div>
                </div>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
                <div class="bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <span class="text-[9px] font-bold text-slate-500 uppercase tracking-wide block mb-1">Student Name</span>
                    <span class="text-[12px] font-black uppercase text-slate-900 tracking-wide">${data.student_name || 'N/A'}</span>
                </div>
                <div class="bg-slate-50 p-4 rounded-xl border border-slate-200 md:text-right">
                    <span class="text-[9px] font-bold text-slate-500 uppercase tracking-wide block mb-1">University Seat Number</span>
                    <span class="text-[12px] font-black uppercase text-blue-800 tracking-wide">${data.usn || 'N/A'}</span>
                </div>
                <div class="bg-slate-50 p-4 rounded-xl border border-slate-200 md:col-span-2 flex justify-between items-center gap-3">
                    <div>
                        <span class="text-[9px] font-bold text-slate-500 uppercase tracking-wide block mb-1">Academic Cycle</span>
                        <span class="text-[12px] font-black text-slate-900 uppercase tracking-wide">Semester ${data.semester || '1'} - Provisional Marks Card</span>
                    </div>
                    <div class="text-right">
                        <span class="text-[9px] font-bold text-slate-500 uppercase tracking-wide block mb-1">Verified On</span>
                        <span class="text-[10px] font-bold text-blue-700">${longDate}</span>
                    </div>
                </div>
            </div>

            <!-- Subject Table (Requirement #9) -->
            <div class="overflow-x-auto marks-scroll-hidden rounded-2xl border border-slate-200 bg-white" style="scrollbar-width:none;-ms-overflow-style:none;overflow-y:hidden;">
                <table class="w-full text-left border-collapse">
                    <thead>
                        <tr class="bg-purple-100 border-b border-slate-200">
                            <th class="p-4 text-[9px] font-black text-slate-700 uppercase tracking-widest">Subject Code</th>
                            <th class="p-4 text-[9px] font-black text-slate-700 uppercase tracking-widest">Subject Name</th>
                            <th class="p-4 text-[9px] font-black text-slate-700 uppercase tracking-widest text-center">Int</th>
                            <th class="p-4 text-[9px] font-black text-slate-700 uppercase tracking-widest text-center">Ext</th>
                            <th class="p-4 text-[9px] font-black text-slate-700 uppercase tracking-widest text-center">Total</th>
                            <th class="p-4 text-[9px] font-black text-slate-700 uppercase tracking-widest text-center">Res</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-200">
                        ${(data.subject_code || []).map((code, i) => `
                            <tr class="hover:bg-slate-50 transition-colors">
                                <td class="p-4 text-[10px] font-black font-mono text-blue-700 uppercase tracking-widest">${code}</td>
                                <td class="p-4 text-[10px] font-black text-slate-900 uppercase tracking-tight">${data.subject_name[i]}</td>
                                <td class="p-4 text-[10px] font-bold text-slate-700 text-center">${data.internals[i]}</td>
                                <td class="p-4 text-[10px] font-bold text-slate-700 text-center">${data.externals[i]}</td>
                                <td class="p-4 text-[10px] font-black text-slate-900 text-center">${data.total[i]}</td>
                                <td class="p-4 text-center">
                                    <span class="px-3 py-1 rounded-full text-[9px] font-black uppercase ${data.result[i] === 'P' ? 'bg-emerald-100 text-emerald-700 border border-emerald-200' : 'bg-rose-100 text-rose-700 border border-rose-200'}">${data.result[i]}</span>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>

            <!-- Semester Summary Analytics -->
            <div class="grid grid-cols-${cgpa !== null ? '3' : '2'} gap-3">
                <div class="bg-gradient-to-br from-indigo-50 to-indigo-100 p-3 rounded-lg border border-indigo-200 text-center">
                    <div class="text-[8px] font-bold text-indigo-600 uppercase tracking-wide mb-1">Percentage</div>
                    <div class="text-lg font-black text-indigo-900">${analytics.percentage.toFixed(2)}%</div>
                    <div class="text-[7px] font-semibold text-indigo-500 mt-0.5">${analytics.totalMarks}/${analytics.maxMarks}</div>
                </div>
                <div class="bg-gradient-to-br from-emerald-50 to-emerald-100 p-3 rounded-lg border border-emerald-200 text-center">
                    <div class="text-[8px] font-bold text-emerald-600 uppercase tracking-wide mb-1">SGPA</div>
                    <div class="text-lg font-black text-emerald-900">${analytics.sgpa.toFixed(2)}</div>
                    <div class="text-[7px] font-semibold text-emerald-500 mt-0.5">Sem ${data.semester || '1'}</div>
                </div>
                ${cgpa !== null ? `
                <div class="bg-gradient-to-br from-purple-50 to-purple-100 p-3 rounded-lg border border-purple-200 text-center">
                    <div class="text-[8px] font-bold text-purple-600 uppercase tracking-wide mb-1">CGPA</div>
                    <div class="text-lg font-black text-purple-900">${cgpa.toFixed(2)}</div>
                    <div class="text-[7px] font-semibold text-purple-500 mt-0.5">Overall</div>
                </div>
                ` : ''}
            </div>

            <div id="marks-card-actions" class="flex justify-end items-center pt-5">
                <button id="download-pdf-btn" 
                    class="bg-gradient-to-r from-blue-700 to-blue-600 hover:from-blue-800 hover:to-blue-700 text-white px-8 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all shadow-lg shadow-blue-700/20 flex items-center gap-3 active:scale-95 group">
                    <i class="fas fa-file-pdf text-sm transition-transform group-hover:scale-110"></i>
                    Download Marks Card
                </button>
            </div>

            <div class="report-footer pt-3 border-t border-slate-200 text-center">
                <a href="https://vtunotes.org" target="_blank" rel="noopener noreferrer" class="text-[9px] font-bold text-blue-800 mb-1 hover:text-blue-600 transition-colors inline-block">VTUNotes - Academic Result Analytics Platform</a>
                <div class="text-[7px] text-slate-500 font-semibold">Confidential Academic Record | Generated digitally by VTUNotes</div>
            </div>
        </div>
    `;

    container.innerHTML = html;

    // Attach PDF download event handler
    const downloadBtn = document.getElementById('download-pdf-btn');
    if (downloadBtn) {
        downloadBtn.onclick = () => {
            const usn = data.usn || 'student';
            const semester = data.semester || '1';
            downloadMarksCardPDF(container, usn, semester);
        };
    }
}

/**
 * Render semester analytics panel
 * @param {HTMLElement} container - Container element
 * @param {Object} semesterData - Semester result data
 * @param {string} usn - Student USN
 */
export async function renderSemesterAnalytics(container, semesterData, usn, userData = {}) {
    if (!container || !semesterData) return;

    const contextUsn = (semesterData?.usn || usn || '').toUpperCase();
    const contextSemester = Number(semesterData?.semester || 0);

    const hydrateSubjectsFromLegacyArrays = (data = {}) => {
        if (Array.isArray(data.subjects) && data.subjects.length > 0) return data.subjects;

        const subjectCodes = Array.isArray(data.subject_code) ? data.subject_code : [];
        if (!subjectCodes.length) return [];

        return subjectCodes.map((code, index) => ({
            code,
            name: data.subject_name?.[index] || '',
            total: data.total?.[index] ?? 0,
            result: data.result?.[index] || '',
            credits: data.credits?.[index] ?? 0
        }));
    };

    // FORCE RECALCULATION (100% Correct logic)
    let analytics = null;
    try {
        analytics = await calculateSemesterAnalyticsAccurate({
            ...semesterData,
            usn: contextUsn,
            scheme: userData?.scheme || semesterData?.scheme || '2022',
            branch: userData?.branch || semesterData?.branch || ''
        });
    } catch (error) {
        console.warn('[ANALYTICS] Accurate calculator failed, using fallback:', error?.message || error);
        analytics = calculateSemesterAnalytics(semesterData);
    }

    if (Number(analytics?.sgpa || 0) <= 0) {
        try {
            const hydratedSubjects = hydrateSubjectsFromLegacyArrays(semesterData);
            if (hydratedSubjects.length > 0) {
                analytics = await calculateSemesterAnalyticsAccurate({
                    ...semesterData,
                    subjects: hydratedSubjects,
                    usn: contextUsn,
                    scheme: userData?.scheme || semesterData?.scheme || '2022',
                    branch: userData?.branch || semesterData?.branch || ''
                });
            }
        } catch (error) {
            console.warn('[ANALYTICS] Hydrated accurate fallback failed:', error?.message || error);
        }
    }

    // Expose to global context for leaderboard parity
    if (analytics && analytics.sgpa > 0) {
        window.__currentAccurateAnalytics = window.__currentAccurateAnalytics || {};
        window.__currentAccurateAnalytics[contextSemester] = analytics;
    }

    if (Number(analytics?.sgpa || 0) <= 0 && contextUsn && contextSemester > 0) {
        try {
            const globalRef = doc(db, 'results_global', contextUsn, 'semesters', String(contextSemester));
            const globalSnap = await getDoc(globalRef);
            if (globalSnap.exists()) {
                const globalData = globalSnap.data() || {};
                const globalSgpa = Number(globalData.sgpa || 0);
                if (Number.isFinite(globalSgpa) && globalSgpa > 0) {
                    analytics = {
                        ...(analytics || {}),
                        sgpa: Number(globalSgpa.toFixed(2)),
                        percentage: Number((Number(globalData.percentage || 0)).toFixed(2)),
                        totalMarks: Number(globalData.totalMarks || 0),
                        maxMarks: Number(analytics?.maxMarks || ((Array.isArray(globalData.subjects) ? globalData.subjects.length : 0) * 100)),
                        totalCredits: Number(globalData.totalCredits || 0),
                        passedCredits: Number(globalData.passedCredits || globalData.totalCredits || 0),
                        backlogCount: Number(globalData.backlogCount || 0),
                        status: String(globalData.status || 'Clear')
                    };
                }
            }
        } catch (error) {
            console.warn('[ANALYTICS] Global semester fallback failed:', error?.message || error);
        }
    }

    // Calculate ranks (if USN available)
    let classRank = { rank: '---', total: '---', percentile: 0 };
    let vtuRank = { rank: '---', total: '---', percentile: 0 };

    if (usn && analytics.sgpa > 0) {
        try {
            const [classRanking, vtuRanking] = await Promise.all([
                fetchClassRanking(usn, semesterData.semester),
                fetchVTURanking(usn, semesterData.semester)
            ]);

            const classStudent = classRanking.students.find(student => student.usn === usn.toUpperCase());
            const vtuStudent = vtuRanking.students.find(student => student.usn === usn.toUpperCase());

            // Keep analytics display aligned with calculated source of truth for 100% Correct parity.

            classRank = {
                rank: classStudent?.rank || '---',
                total: classRanking.students.length || '---',
                percentile: classStudent && classRanking.students.length > 0
                    ? Number((((classRanking.students.length - classStudent.rank + 1) / classRanking.students.length) * 100).toFixed(1))
                    : 0
            };

            vtuRank = {
                rank: vtuStudent?.rank || '---',
                total: vtuRanking.students.length || '---',
                percentile: vtuStudent && vtuRanking.students.length > 0
                    ? Number((((vtuRanking.students.length - vtuStudent.rank + 1) / vtuRanking.students.length) * 100).toFixed(1))
                    : 0
            };
        } catch (e) {
            console.warn("[ANALYTICS] Rank calculation failed:", e.message);
        }
    }

    const html = `
        <div class="space-y-6 animate-slide-up">
            <!-- Semester Analytics Header -->
            <div class="bg-gradient-to-br from-indigo-500/10 to-purple-500/10 p-6 rounded-[32px] border border-white/10">
                <h3 class="text-sm font-black text-white uppercase tracking-wider mb-4 flex items-center gap-2">
                    <i class="fas fa-chart-line text-indigo-400"></i>
                    Semester ${semesterData.semester} Analytics
                </h3>
            </div>
            
            <!-- SGPA Card (Clickable) -->
            <div onclick="window.openSGPAReport('${usn}', ${semesterData.semester})" class="bg-white/5 p-6 rounded-[32px] border border-white/5 hover:border-indigo-500/30 transition-all cursor-pointer hover:scale-[1.02] active:scale-[0.98] group">
                <div class="flex items-center justify-between mb-3">
                    <span class="text-[9px] font-black text-slate-400 uppercase tracking-widest">SGPA</span>
                    <div class="flex items-center gap-2">
                        <i class="fas fa-graduation-cap text-indigo-400"></i>
                        <i class="fas fa-external-link-alt text-[8px] text-slate-500 opacity-0 group-hover:opacity-100 transition-opacity"></i>
                    </div>
                </div>
                <div class="text-4xl font-black text-white mb-1">${analytics.sgpa.toFixed(2)}</div>
                <div class="text-[10px] font-bold text-slate-500 uppercase">Grade Point Average</div>
                <div class="mt-3 h-2 bg-black/20 rounded-full overflow-hidden">
                    <div class="h-full bg-gradient-to-r from-indigo-500 to-purple-500" style="width: ${(analytics.sgpa / 10 * 100).toFixed(0)}%"></div>
                </div>
                <div class="mt-3 text-[8px] font-bold text-indigo-400/60 uppercase tracking-wider group-hover:text-indigo-400 transition-colors">Click to view full report →</div>
            </div>
            
            <!-- Percentage Card -->
            <div class="bg-white/5 p-6 rounded-[32px] border border-white/5 hover:border-emerald-500/30 transition-all">
                <div class="flex items-center justify-between mb-3">
                    <span class="text-[9px] font-black text-slate-400 uppercase tracking-widest">Percentage</span>
                    <i class="fas fa-percent text-emerald-400"></i>
                </div>
                <div class="text-4xl font-black text-white mb-1">${analytics.percentage.toFixed(2)}%</div>
                <div class="text-[10px] font-bold text-slate-500 uppercase">${analytics.totalMarks} / ${analytics.maxMarks} Marks</div>
                <div class="mt-3 h-2 bg-black/20 rounded-full overflow-hidden">
                    <div class="h-full bg-gradient-to-r from-emerald-500 to-teal-500" style="width: ${analytics.percentage.toFixed(0)}%"></div>
                </div>
            </div>
            
            <!-- Backlogs Card -->
            <div class="bg-white/5 p-6 rounded-[32px] border border-white/5 ${analytics.backlogCount > 0 ? 'border-rose-500/30 bg-rose-500/5' : 'border-emerald-500/30 bg-emerald-500/5'}">
                <div class="flex items-center justify-between mb-3">
                    <span class="text-[9px] font-black text-slate-400 uppercase tracking-widest">Backlogs</span>
                    <i class="fas fa-${analytics.backlogCount > 0 ? 'exclamation-triangle text-rose-400' : 'check-circle text-emerald-400'}"></i>
                </div>
                <div class="text-4xl font-black ${analytics.backlogCount > 0 ? 'text-rose-400' : 'text-emerald-400'} mb-1">${analytics.backlogCount}</div>
                <div class="text-[10px] font-bold text-slate-500 uppercase">${analytics.backlogCount === 0 ? 'All Clear!' : 'Subjects Pending'}</div>
                ${analytics.backlogCount > 0 ? `
                    <div class="mt-4 space-y-2">
                        ${analytics.backlogs.slice(0, 3).map(b => `
                            <div class="bg-rose-500/10 p-2 rounded-xl border border-rose-500/20">
                                <div class="text-[9px] font-black text-rose-400 uppercase">${b.code}</div>
                                <div class="text-[8px] text-slate-400">${b.name}</div>
                            </div>
                        `).join('')}
                        ${analytics.backlogCount > 3 ? `<div class="text-[8px] text-slate-500 text-center pt-2">+${analytics.backlogCount - 3} more</div>` : ''}
                    </div>
                ` : ''}
            </div>
            
            <!-- Class Rank Card (Clickable) -->
            <div onclick="window.openClassRankModal('${usn}', ${semesterData.semester})" class="bg-white/5 p-6 rounded-[32px] border border-white/5 hover:border-amber-500/30 transition-all cursor-pointer hover:scale-[1.02] active:scale-[0.98] group">
                <div class="flex items-center justify-between mb-3">
                    <span class="text-[9px] font-black text-slate-400 uppercase tracking-widest">Class Rank</span>
                    <div class="flex items-center gap-2">
                        <i class="fas fa-trophy text-amber-400"></i>
                        <i class="fas fa-external-link-alt text-[8px] text-slate-500 opacity-0 group-hover:opacity-100 transition-opacity"></i>
                    </div>
                </div>
                <div class="text-4xl font-black text-white mb-1">${classRank.rank === '---' ? '---' : '#' + classRank.rank}</div>
                <div class="text-[10px] font-bold text-slate-500 uppercase">
                    ${classRank.total === '---' ? 'Not Available' : `Out of ${classRank.total} Students`}
                </div>
                ${classRank.percentile > 0 ? `
                    <div class="mt-3 flex items-center gap-2">
                        <div class="flex-1 h-2 bg-black/20 rounded-full overflow-hidden">
                            <div class="h-full bg-gradient-to-r from-amber-500 to-orange-500" style="width: ${classRank.percentile}%"></div>
                        </div>
                        <span class="text-[10px] font-black text-amber-400">${classRank.percentile}%</span>
                    </div>
                ` : ''}
                ${classRank.total !== '---' ? '<div class="mt-3 text-[8px] font-bold text-amber-400/60 uppercase tracking-wider group-hover:text-amber-400 transition-colors">Click to view full leaderboard →</div>' : ''}
            </div>
            
            <!-- VTU Rank Card (Clickable) -->
            <div onclick="window.openVTURankModal('${usn}', ${semesterData.semester})" class="bg-white/5 p-6 rounded-[32px] border border-white/5 hover:border-blue-500/30 transition-all cursor-pointer hover:scale-[1.02] active:scale-[0.98] group">
                <div class="flex items-center justify-between mb-3">
                    <span class="text-[9px] font-black text-slate-400 uppercase tracking-widest">VTU Rank Estimate</span>
                    <div class="flex items-center gap-2">
                        <i class="fas fa-university text-blue-400"></i>
                        <i class="fas fa-external-link-alt text-[8px] text-slate-500 opacity-0 group-hover:opacity-100 transition-opacity"></i>
                    </div>
                </div>
                <div class="text-4xl font-black text-white mb-1">${vtuRank.rank === '---' ? '---' : '#' + vtuRank.rank}</div>
                <div class="text-[10px] font-bold text-slate-500 uppercase">
                    ${vtuRank.total === '---' ? 'Not Available' : `Out of ${vtuRank.total} in Branch`}
                </div>
                ${vtuRank.percentile > 0 ? `
                    <div class="mt-3 flex items-center gap-2">
                        <div class="flex-1 h-2 bg-black/20 rounded-full overflow-hidden">
                            <div class="h-full bg-gradient-to-r from-blue-500 to-cyan-500" style="width: ${vtuRank.percentile}%"></div>
                        </div>
                        <span class="text-[10px] font-black text-blue-400">${vtuRank.percentile}%</span>
                    </div>
                ` : ''}
                ${vtuRank.total !== '---' ? '<div class="mt-3 text-[8px] font-bold text-blue-400/60 uppercase tracking-wider group-hover:text-blue-400 transition-colors">Click to view full leaderboard →</div>' : ''}
            </div>
            
            <!-- Credits Summary -->
            <div class="bg-gradient-to-br from-slate-500/10 to-slate-600/10 p-6 rounded-[32px] border border-white/5">
                <div class="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-4">Credit Summary</div>
                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <div class="text-2xl font-black text-white">${analytics.totalCredits}</div>
                        <div class="text-[9px] font-bold text-slate-500 uppercase">Total Credits</div>
                    </div>
                    <div>
                        <div class="text-2xl font-black text-emerald-400">${analytics.passedCredits}</div>
                        <div class="text-[9px] font-bold text-slate-500 uppercase">Passed Credits</div>
                    </div>
                </div>
            </div>

            <!-- Cumulative CGPA Card (Clickable) -->
            <div onclick="window.openCGPAReport('${usn}')" class="bg-white/5 p-6 rounded-[32px] border border-white/5 hover:border-purple-500/30 transition-all cursor-pointer hover:scale-[1.02] active:scale-[0.98] group">
                <div class="flex items-center justify-between mb-3">
                    <span class="text-[9px] font-black text-slate-400 uppercase tracking-widest">Cumulative CGPA</span>
                    <div class="flex items-center gap-2">
                        <i class="fas fa-chart-bar text-purple-400"></i>
                        <i class="fas fa-external-link-alt text-[8px] text-slate-500 opacity-0 group-hover:opacity-100 transition-opacity"></i>
                    </div>
                </div>
                <div class="text-4xl font-black text-white mb-1" id="cumulative-sgpa-display">N/A</div>
                <div class="text-[10px] font-bold text-slate-500 uppercase">Cumulative GPA (All Semesters)</div>
                <div class="mt-3 text-[8px] font-bold text-purple-400/60 uppercase tracking-wider group-hover:text-purple-400 transition-colors">Click to view detailed analytics →</div>
            </div>
        </div>
    `;

    container.innerHTML = html;

    // Calculate CGPA from all semesters available in window (if any)
    if (usn && window.__allSemesterResults) {
        try {
            const { calculateCumulativeAnalyticsAccurate } = await import('./semester-analytics.js');
            const cumulativeAnalytics = await calculateCumulativeAnalyticsAccurate(window.__allSemesterResults, {
                usn,
                scheme: userData?.scheme || semesterData?.scheme,
                branch: userData?.branch || semesterData?.branch
            });
            const cgpaDisplay = container.querySelector('#cumulative-sgpa-display');
            if (cgpaDisplay) {
                cgpaDisplay.textContent = cumulativeAnalytics.cgpa.toFixed(2);
            }
        } catch (e) {
            console.warn("[CGPA Display] Could not load cumulative analytics:", e.message);
        }
    }
}

async function exportAllResultsPdf(allSemesterResults, userData) {
    if (!allSemesterResults || allSemesterResults.length === 0) {
        throw new Error('No semester results available');
    }

    const sorted = [...allSemesterResults].sort((a, b) => a.semester - b.semester);
    const cumulative = await calculateCumulativeAnalyticsAccurate(sorted, {
        usn: userData?.usn,
        scheme: userData?.scheme,
        branch: userData?.branch
    });
    const generatedAt = new Date();
    const generatedOn = generatedAt.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
    });

    const rows = sorted.map((result) => {
        const analytics = calculateSemesterAnalytics({
            ...result,
            scheme: result.scheme || userData?.scheme,
            branch: result.branch || userData?.branch,
            usn: result.usn || userData?.usn
        });
        const status = analytics.backlogCount === 0 ? 'Clear' : `Backlogs (${analytics.backlogCount})`;
        const marks = `${analytics.totalMarks} / ${analytics.maxMarks}`;

        return `
            <tr>
                <td>${result.semester}</td>
                <td>${(result.subject_code || []).length}</td>
                <td>${marks}</td>
                <td>${analytics.percentage.toFixed(2)}%</td>
                <td>${analytics.sgpa.toFixed(2)}</td>
                <td>${status}</td>
            </tr>
        `;
    }).join('');

    const exportRoot = document.createElement('div');
    exportRoot.style.position = 'fixed';
    exportRoot.style.left = '-99999px';
    exportRoot.style.top = '0';
    exportRoot.style.width = '210mm';
    exportRoot.style.background = '#ffffff';
    exportRoot.style.color = '#0f172a';
    exportRoot.style.padding = '10mm';
    exportRoot.style.fontFamily = "'Inter', sans-serif";

    exportRoot.innerHTML = `
        <div style="border-bottom:2px solid #1e40af; padding-bottom:10px; margin-bottom:24px; display:grid; grid-template-columns:1fr 2fr 1fr; gap:10px; align-items:start;">
            <div>
                <div style="font-size:16px; font-weight:900; color:#1e40af;">VTUNotes</div>
                <div style="font-size:8px; color:#64748b; font-weight:600; text-transform:uppercase;">Student Academic Analytics Platform</div>
            </div>
            <div style="text-align:center;">
                <div style="font-size:14px; font-weight:900; color:#1e40af;">VISVESVARAYA TECHNOLOGICAL UNIVERSITY</div>
                <div style="font-size:9px; color:#475569; font-weight:600;">BELAGAVI, KARNATAKA, INDIA</div>
                <div style="font-size:11px; font-weight:700; color:#334155; margin-top:4px;">All Semester Results Report - ${userData.scheme || '2022'} Scheme</div>
            </div>
            <div style="text-align:right; font-size:8px;">
                <div><span style="font-weight:700; color:#64748b; text-transform:uppercase;">Generated</span></div>
                <div style="font-weight:600; color:#1e293b; margin-bottom:4px;">${generatedOn}</div>
                <div><span style="font-weight:700; color:#64748b; text-transform:uppercase;">USN</span></div>
                <div style="font-weight:600; color:#1e293b;">${(userData.usn || 'N/A').toUpperCase()}</div>
            </div>
        </div>

        <div style="display:grid; grid-template-columns:repeat(4,1fr); gap:8px; margin-bottom:24px;">
            <div style="border:2px solid #22c55e; border-radius:8px; padding:8px; text-align:center;">
                <div style="font-size:9px; font-weight:700; color:#64748b; text-transform:uppercase;">CGPA</div>
                <div style="font-size:16px; font-weight:900; color:#16a34a;">${cumulative.cgpa.toFixed(2)}</div>
            </div>
            <div style="border:2px solid #22c55e; border-radius:8px; padding:8px; text-align:center;">
                <div style="font-size:9px; font-weight:700; color:#64748b; text-transform:uppercase;">Overall %</div>
                <div style="font-size:16px; font-weight:900; color:#16a34a;">${cumulative.overallPercentage.toFixed(2)}%</div>
            </div>
            <div style="border:2px solid #22c55e; border-radius:8px; padding:8px; text-align:center;">
                <div style="font-size:9px; font-weight:700; color:#64748b; text-transform:uppercase;">Total Credits</div>
                <div style="font-size:16px; font-weight:900; color:#16a34a;">${cumulative.totalCredits}</div>
            </div>
            <div style="border:2px solid #22c55e; border-radius:8px; padding:8px; text-align:center;">
                <div style="font-size:9px; font-weight:700; color:#64748b; text-transform:uppercase;">Semesters</div>
                <div style="font-size:16px; font-weight:900; color:#16a34a;">${sorted.length}</div>
            </div>
        </div>

        <table style="width:100%; border-collapse:collapse; font-size:10px; margin-bottom:10px;">
            <thead>
                <tr style="background:#e8e5ff; color:#0f172a;">
                    <th style="padding:8px; border:1px solid #e2e8f0; text-align:center;">Sem</th>
                    <th style="padding:8px; border:1px solid #e2e8f0; text-align:center;">Subjects</th>
                    <th style="padding:8px; border:1px solid #e2e8f0; text-align:center;">Marks</th>
                    <th style="padding:8px; border:1px solid #e2e8f0; text-align:center;">Percentage</th>
                    <th style="padding:8px; border:1px solid #e2e8f0; text-align:center;">SGPA</th>
                    <th style="padding:8px; border:1px solid #e2e8f0; text-align:center;">Status</th>
                </tr>
            </thead>
            <tbody>${rows}</tbody>
        </table>

        <div style="margin-top:10px; padding-top:8px; border-top:1px solid #cbd5e1; text-align:center;">
            <div style="font-size:9px; font-weight:700; color:#1e40af;">VTUNotes - Academic Result Analytics Platform</div>
            <div style="font-size:7px; color:#64748b; font-weight:600;">Confidential Academic Record | Generated digitally by VTUNotes</div>
        </div>
    `;

    // Add consistent row borders/striping after HTML injection.
    Array.from(exportRoot.querySelectorAll('tbody tr')).forEach((tr, idx) => {
        tr.style.background = idx % 2 === 0 ? '#ffffff' : '#f8fafc';
        Array.from(tr.children).forEach((td) => {
            td.style.padding = '8px';
            td.style.border = '1px solid #e2e8f0';
            td.style.textAlign = 'center';
            td.style.fontWeight = '600';
        });
    });

    document.body.appendChild(exportRoot);

    try {
        if (document.fonts && document.fonts.ready) {
            await document.fonts.ready;
        }

        const canvas = await html2canvas(exportRoot, {
            backgroundColor: '#ffffff',
            scale: 2,
            useCORS: true,
            logging: false,
            allowTaint: true,
            removeContainer: false
        });

        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

        const imgData = canvas.toDataURL('image/png');
        const pageWidth = pdf.internal.pageSize.getWidth();
        const pageHeight = pdf.internal.pageSize.getHeight();
        const imgWidth = pageWidth;
        const imgHeight = (canvas.height * imgWidth) / canvas.width;

        let heightLeft = imgHeight;
        let position = 0;

        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;

        while (heightLeft > 0) {
            position = heightLeft - imgHeight;
            pdf.addPage();
            pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
            heightLeft -= pageHeight;
        }

        const filename = `${(userData.usn || 'STUDENT').toUpperCase()}_ALL_RESULTS_REPORT_${Date.now()}.pdf`;
        pdf.save(filename);
    } finally {
        exportRoot.remove();
    }
}

export async function renderGlobalAnalytics(usn) {
    const container = document.getElementById('global-analytics-container');
    if (!container) return;

    try {
        // Fetch baseline CGPA from global leaderboard
        const leadeboardDoc = await getDoc(doc(db, "global_leaderboard", usn.toUpperCase()));

        if (!leadeboardDoc.exists()) {
            container.innerHTML = `
                <div class="bg-indigo-500/5 border border-indigo-500/10 p-6 rounded-[32px] text-center">
                    <p class="text-[10px] font-black text-slate-500 uppercase tracking-widest">Global Analytics Pending</p>
                    <p class="text-xs text-slate-400 mt-2">Sync all semesters to activate Class & VTU Ranking.</p>
                </div>
            `;
            return;
        }

        const data = leadeboardDoc.data();
        const cgpa = data.cgpa || 0;
        const rankData = await calculateInstitutionalRank(usn, cgpa);

        container.innerHTML = `
            <div class="grid grid-cols-1 md:grid-cols-3 gap-6 animate-slide-up">
                <div class="card-glass p-6 rounded-[32px] border-l-4 border-l-indigo-500">
                    <p class="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-2">Class Rank</p>
                    <h3 class="text-2xl font-black text-white">#${rankData.rank}</h3>
                    <p class="text-[8px] text-slate-500 mt-1 uppercase font-bold">In Local College Branch</p>
                </div>
                <div class="card-glass p-6 rounded-[32px] border-l-4 border-l-emerald-500">
                    <p class="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-2">VTU Branch Rank</p>
                    <h3 class="text-2xl font-black text-white">#${rankData.global}</h3>
                    <p class="text-[8px] text-slate-500 mt-1 uppercase font-bold">Across All VTU Colleges</p>
                </div>
                <div class="card-glass p-6 rounded-[32px] border-l-4 border-l-amber-500">
                    <p class="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-2">Percentile</p>
                    <h3 class="text-2xl font-black text-white">${rankData.percentile}%</h3>
                    <p class="text-[8px] text-slate-500 mt-1 uppercase font-bold">Relative Performance</p>
                </div>
            </div>
        `;
    } catch (e) {
        console.warn("[ANALYTICS] Rank fetch failed:", e);
    }
}
