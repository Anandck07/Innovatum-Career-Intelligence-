/**
 * VTUNotes Semester Analytics Engine (V1.0)
 * Comprehensive academic analytics for each semester and cumulative records
 * Provides SGPA, Percentage, Backlogs, Class Rank, VTU Rank, CGPA, and Academic Overview
 */
import { db } from './firebase-config.js';
import { collection, collectionGroup, query, where, getDocs, orderBy, limit, doc, setDoc, getDoc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { convertTotalToGradePoints } from './sgpa-engine.js';

const schemeFileMap = {
    '2018': '/syllabus-engine/2018_scheme.json',
    '2021': '/syllabus-engine/2021_scheme.json',
    '2022': '/syllabus-engine/2022_scheme.json',
    '2025': '/syllabus-engine/2025_scheme.json'
};
const schemeDataCache = {};

function getBatchFromUsn(usn) {
    return String(usn || '').toUpperCase().substring(3, 5);
}

function getSchemeFromBatch(batch) {
    const map = {
        '18': '2018',
        '21': '2021',
        '22': '2022',
        '25': '2025'
    };
    return map[String(batch || '')] || null;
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

function buildCreditLookup(scheme, branch, semester) {
    const normalizedScheme = normalizeScheme(scheme);
    const normalizedBranch = normalizeBranchForScheme(branch, normalizedScheme);
    const lookup = new Map();
    const semesterLookup = new Map();

    const cachedSchemeData = schemeDataCache[normalizedScheme];
    if (!Array.isArray(cachedSchemeData)) return { lookup, semesterLookup };

    cachedSchemeData
        .filter(subject => Number(subject.semester) === Number(semester))
        .forEach(subject => {
        const code = String(subject.subject_code || '').trim().toUpperCase();
        if (!code) return;

        if (!semesterLookup.has(code)) {
            semesterLookup.set(code, Number(subject.credits) || 0);
        }

        if ((subject.branch === normalizedBranch || subject.branch === 'COMMON' || subject.branch === 'ALL') && (!lookup.has(code) || subject.branch !== 'COMMON')) {
            lookup.set(code, Number(subject.credits) || 0);
        }
    });

    return { lookup, semesterLookup };
}

async function buildCreditLookupAccurate(scheme, branch, semester) {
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

    if (!creditSources) return 0;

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

    // 5. Pattern-based Fallback (Institutional Resilience V1.1)
    if (compactCode.includes('L')) return 1; // Labs
    
    // Mandatory Non-Credit Courses (PE, Yoga, NSS, etc.)
    if (compactCode.startsWith('BPE') || compactCode.startsWith('BYO') || 
        compactCode.startsWith('BNS') || compactCode.startsWith('BNC')) {
        return 0;
    }

    if (compactCode.startsWith('B')) {
        // Most 2022 scheme core subjects are 3 or 4
        if (compactCode.endsWith('1') || compactCode.endsWith('2')) return 4;
        if (compactCode.includes('786')) return 6; // Phase 2 project
        return 3;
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

function calculateSemesterAnalyticsFromCreditSources(subjects, creditSources) {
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

    const sgpaRaw = totalCredits > 0 ? (totalGradePoints / totalCredits) : 0;
    const percentage = maxMarks > 0 ? ((totalMarks / maxMarks) * 100) : 0;

    return {
        sgpa: Number(sgpaRaw.toFixed(2)),
        sgpaRaw: sgpaRaw,
        totalGradePoints: totalGradePoints,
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

export async function calculateSemesterAnalyticsAccurate(semesterData) {
    if (!semesterData || !Array.isArray(semesterData.subjects) || semesterData.subjects.length === 0) {
        return calculateSemesterAnalytics(semesterData);
    }

    const scheme = semesterData.scheme || getSchemeFromBatch(getBatchFromUsn(semesterData.usn || '')) || '2022';
    const branch = semesterData.branch || String(semesterData.usn || '').substring(5, 7);
    const semester = Number(semesterData.semester || 0);
    const creditSources = await buildCreditLookupAccurate(scheme, branch, semester);
    return calculateSemesterAnalyticsFromCreditSources(semesterData.subjects || [], creditSources);
}

export async function calculateCumulativeAnalyticsAccurate(allSemesterResults, context = {}) {
    if (!allSemesterResults || allSemesterResults.length === 0) {
        return calculateCumulativeAnalytics(allSemesterResults, context);
    }

    let totalWeightedGradePoints = 0;
    let totalCredits = 0;
    let completedCredits = 0;
    let totalMarks = 0;
    let maxMarks = 0;
    let allBacklogs = [];
    let sgpaSum = 0;

    for (const semResult of allSemesterResults) {
        const analytics = await calculateSemesterAnalyticsAccurate({
            ...semResult,
            scheme: semResult.scheme || context.scheme,
            branch: semResult.branch || context.branch,
            usn: semResult.usn || context.usn
        });

        totalWeightedGradePoints += analytics.totalGradePoints;
        totalCredits += analytics.totalCredits;
        completedCredits += analytics.passedCredits;
        totalMarks += analytics.totalMarks;
        maxMarks += analytics.maxMarks;
        allBacklogs = allBacklogs.concat(analytics.backlogs);
        sgpaSum += analytics.sgpa; // Keep sum for average if needed
    }

    const cgpa = totalCredits > 0 ? (totalWeightedGradePoints / totalCredits) : 0;
    const overallPercentage = maxMarks > 0 ? ((totalMarks / maxMarks) * 100) : 0;
    const averageSgpa = allSemesterResults.length > 0 ? (sgpaSum / allSemesterResults.length) : 0;

    return {
        cgpa: Number(cgpa.toFixed(2)),
        overallPercentage: Number(overallPercentage.toFixed(2)),
        totalBacklogs: allBacklogs.length,
        completedCredits,
        totalCredits,
        semesterCount: allSemesterResults.length,
        averageSgpa: Number(averageSgpa.toFixed(2)),
        backlogSubjects: allBacklogs
    };
}

function buildSemesterRankStudent(docSnap, semester, branchCode) {
    const data = docSnap.data();
    const usn = String(data.usn || docSnap.ref.parent.parent?.id || '').toUpperCase();
    if (!usn) return null;

    const normalizeBranchCode = (value) => {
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
    };

    const derivedBranch = normalizeBranchCode(data.branch || usn.substring(5, 7) || branchCode);
    const derivedScheme = data.scheme || getSchemeFromBatch(getBatchFromUsn(usn));

    const analytics = calculateSemesterAnalytics({
        ...data,
        usn,
        branch: derivedBranch,
        scheme: derivedScheme,
        semester: Number(data.semester ?? semester),
        subjects: Array.isArray(data.subjects) ? data.subjects : []
    });

    return {
        usn,
        branch: derivedBranch,
        college: usn.substring(0, 5),
        sgpa: Number(analytics.sgpa ?? data.sgpa ?? 0)
    };
}

async function fetchSemesterRankStudents(usn, semester, type) {
    const usnUpper = String(usn || '').toUpperCase();
    const semesterNumber = Number(semester);
    const normalizeBranchCode = (value) => {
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
    };
    const branchCode = normalizeBranchCode(usnUpper.substring(5, 7));
    const batchCode = getBatchFromUsn(usnUpper);
    const schemeCode = getSchemeFromBatch(batchCode);
    const collegeCode5 = usnUpper.substring(0, 5);
    const collegeCode3 = usnUpper.substring(0, 3);

    const snapshot = await getDocs(collectionGroup(db, 'semesters'));
    const students = [];

    snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        const docSemester = Number(data?.semester ?? NaN);
        if (docSemester !== semesterNumber) return;

        const student = buildSemesterRankStudent(docSnap, semesterNumber, branchCode);
        if (!student) return;

        const sameBranch = normalizeBranchCode(student.branch) === branchCode;
        const sameBatch = getBatchFromUsn(student.usn) === batchCode;
        const sameScheme = getSchemeFromBatch(getBatchFromUsn(student.usn)) === schemeCode;
        const storedCollege = String(student.college || '').toUpperCase();
        const sameCollege = storedCollege === collegeCode5 || storedCollege === collegeCode3;

        if (!sameBranch || !sameBatch || !sameScheme) return;
        if (type === 'class' && !sameCollege) return;

        students.push(student);
    });

    students.sort((a, b) => b.sgpa - a.sgpa);
    return students;
}

/**
 * Calculate semester analytics
 * @param {Object} semesterData - Result data from Firestore
 * @returns {Object} Analytics including SGPA, percentage, backlogs
 */
export function calculateSemesterAnalytics(semesterData) {
    if (!semesterData || !semesterData.subjects || semesterData.subjects.length === 0) {
        return {
            sgpa: 0,
            percentage: 0,
            totalMarks: 0,
            maxMarks: 0,
            backlogs: [],
            backlogCount: 0,
            totalCredits: 0,
            passedCredits: 0,
            status: 'No Data'
        };
    }

    const subjects = semesterData.subjects;
    const creditsArray = semesterData.credits || []; // Legacy stored credits
    const derivedScheme = semesterData.scheme || getSchemeFromBatch(getBatchFromUsn(semesterData.usn || '')) || '2022';
    const derivedBranch = semesterData.branch || String(semesterData.usn || '').substring(5, 7);
    const creditSources = buildCreditLookup(derivedScheme, derivedBranch, semesterData.semester);
    
    let totalGradePoints = 0;
    let totalCredits = 0;
    let totalMarks = 0;
    let maxMarks = 0;
    let passedCredits = 0;
    const backlogs = [];
    
    let vtuCreditCount = 0;
    let fallbackCreditCount = 0;

    subjects.forEach((subject, index) => {
        let credits = getCreditFromLookup(subject, creditSources);

        if (credits > 0) {
            fallbackCreditCount++;
        } else if (creditsArray[index] !== null && creditsArray[index] !== undefined) {
            credits = parseInt(creditsArray[index], 10) || 0;
            vtuCreditCount++;
        }
        
        const marks = getSubjectMarks(subject);
        const gradePoints = convertTotalToGradePoints(marks);
        const result = (subject.result || '').toUpperCase();
        const isBacklog = result === 'F' || result === 'FAIL' ||
            result === 'AB' || result === 'ABSENT';
        const effectiveGradePoints = isBacklog ? 0 : gradePoints;
        
        // SGPA Calculation
        totalGradePoints += credits * effectiveGradePoints;
        totalCredits += credits;
        
        // Percentage Calculation
        totalMarks += marks;
        maxMarks += getSubjectMaxMarks(subject);
        
        // Backlog Detection - Only F/FAIL/AB subjects are backlogs
        
        if (isBacklog) {
            backlogs.push({
                code: subject.code,
                name: subject.name,
                marks: marks,
                result: subject.result
            });
        } else {
            passedCredits += credits;
        }
    });
    
    // Log credit source for debugging
    if (vtuCreditCount > 0 || fallbackCreditCount > 0) {
        console.log(`[SGPA] Credit sources: ${vtuCreditCount} from VTU, ${fallbackCreditCount} from fallback`);
    }

    const sgpa = totalCredits > 0 ? (totalGradePoints / totalCredits) : 0;
    const percentage = maxMarks > 0 ? ((totalMarks / maxMarks) * 100) : 0;
    
    console.log(`[SGPA] Calculated: ${sgpa.toFixed(2)} | Grade Points: ${totalGradePoints} / Credits: ${totalCredits}`);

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

/**
 * Calculate cumulative analytics across all semesters
 * @param {Array} allSemesterResults - Array of all semester result objects
 * @returns {Object} Cumulative analytics including CGPA, overall percentage, total backlogs
 */
export function calculateCumulativeAnalytics(allSemesterResults, context = {}) {
    if (!allSemesterResults || allSemesterResults.length === 0) {
        return {
            cgpa: 0,
            overallPercentage: 0,
            totalBacklogs: 0,
            completedCredits: 0,
            totalCredits: 0,
            semesterCount: 0,
            averageSgpa: 0,
            backlogSubjects: []
        };
    }

    let totalWeightedGradePoints = 0;
    let totalCredits = 0;
    let completedCredits = 0;
    let totalMarks = 0;
    let maxMarks = 0;
    let allBacklogs = [];
    let sgpaSum = 0;

    allSemesterResults.forEach(semResult => {
        const analytics = calculateSemesterAnalytics({
            ...semResult,
            scheme: semResult.scheme || context.scheme,
            branch: semResult.branch || context.branch,
            usn: semResult.usn || context.usn
        });
        
        // CGPA calculation
        totalWeightedGradePoints += analytics.totalGradePoints;
        totalCredits += analytics.totalCredits;
        completedCredits += analytics.passedCredits;
        
        // Overall percentage
        totalMarks += analytics.totalMarks;
        maxMarks += analytics.maxMarks;
        
        // Backlogs
        allBacklogs = allBacklogs.concat(analytics.backlogs);
        
        // Average SGPA
        sgpaSum += analytics.sgpa;
    });

    const cgpa = totalCredits > 0 ? (totalWeightedGradePoints / totalCredits) : 0;
    const overallPercentage = maxMarks > 0 ? ((totalMarks / maxMarks) * 100) : 0;
    const averageSgpa = allSemesterResults.length > 0 ? (sgpaSum / allSemesterResults.length) : 0;

    return {
        cgpa: Number(cgpa.toFixed(2)),
        overallPercentage: Number(overallPercentage.toFixed(2)),
        totalBacklogs: allBacklogs.length,
        completedCredits,
        totalCredits,
        semesterCount: allSemesterResults.length,
        averageSgpa: Number(averageSgpa.toFixed(2)),
        backlogSubjects: allBacklogs
    };
}

/**
 * Calculate class rank (within same college and branch)
 * @param {string} usn - Student USN
 * @param {number} cgpa - Student CGPA
 * @param {number} semester - Semester number
 * @returns {Object} Class rank information
 */
export async function calculateClassRank(usn, cgpa, semester = null) {
    if (!usn || cgpa === 0 || !semester) {
        return { rank: '---', total: '---', percentile: 0 };
    }

    try {
        const usnUpper = usn.toUpperCase();
        const students = await fetchSemesterRankStudents(usnUpper, semester, 'class');
        
        // Find rank
        const rank = students.findIndex(s => s.usn === usnUpper) + 1;
        const total = students.length;
        const percentile = total > 0 ? ((total - rank + 1) / total * 100) : 0;
        
        return {
            rank: rank || '---',
            total: total || '---',
            percentile: Number(percentile.toFixed(1))
        };
    } catch (error) {
        console.warn("[CLASS RANK] Calculation error:", error.message);
        return { rank: '---', total: '---', percentile: 0 };
    }
}

/**
 * Calculate VTU rank estimate (across all colleges for same branch)
 * @param {string} usn - Student USN
 * @param {number} cgpa - Student CGPA
 * @param {number} semester - Semester number
 * @returns {Object} VTU rank information
 */
export async function calculateVTURank(usn, cgpa, semester = null) {
    if (!usn || cgpa === 0 || !semester) {
        return { rank: '---', total: '---', percentile: 0 };
    }

    try {
        const usnUpper = usn.toUpperCase();
        const students = await fetchSemesterRankStudents(usnUpper, semester, 'vtu');
        
        // Find rank
        const rank = students.findIndex(s => s.usn === usnUpper) + 1;
        const total = students.length;
        const percentile = total > 0 ? ((total - rank + 1) / total * 100) : 0;
        
        return {
            rank: rank || '---',
            total: total || '---',
            percentile: Number(percentile.toFixed(1))
        };
    } catch (error) {
        console.warn("[VTU RANK] Calculation error:", error.message);
        return { rank: '---', total: '---', percentile: 0 };
    }
}

/**
 * Cache analytics to Firestore for performance
 * @param {string} usn - Student USN
 * @param {Object} analyticsData - Analytics data to cache
 */
export async function cacheAnalytics(usn, analyticsData) {
    if (!usn || !analyticsData) return;
    
    try {
        const cacheRef = doc(db, "analytics", usn.toUpperCase());
        await setDoc(cacheRef, {
            ...analyticsData,
            lastUpdated: new Date().toISOString(),
            timestamp: Date.now()
        }, { merge: true });
        
        console.log(`[ANALYTICS CACHE] Saved for ${usn}`);
    } catch (error) {
        console.warn("[ANALYTICS CACHE] Save error:", error.message);
    }
}

/**
 * Get cached analytics
 * @param {string} usn - Student USN
 * @param {number} maxAge - Maximum age in milliseconds (default 1 hour)
 * @returns {Object|null} Cached analytics or null
 */
export async function getCachedAnalytics(usn, maxAge = 3600000) {
    if (!usn) return null;
    
    try {
        const cacheRef = doc(db, "analytics", usn.toUpperCase());
        const cacheDoc = await getDoc(cacheRef);
        
        if (cacheDoc.exists()) {
            const data = cacheDoc.data();
            const age = Date.now() - (data.timestamp || 0);
            
            if (age < maxAge) {
                console.log(`[ANALYTICS CACHE] Hit for ${usn} (age: ${Math.floor(age/1000)}s)`);
                return data;
            } else {
                console.log(`[ANALYTICS CACHE] Expired for ${usn}`);
            }
        }
    } catch (error) {
        console.warn("[ANALYTICS CACHE] Fetch error:", error.message);
    }
    
    return null;
}

/**
 * Generate semester progress data for charts
 * @param {Array} allSemesterResults - Array of all semester results
 * @returns {Object} Chart data
 */
export function generateProgressChartData(allSemesterResults) {
    if (!allSemesterResults || allSemesterResults.length === 0) {
        return {
            labels: [],
            sgpaData: [],
            percentageData: [],
            backlogData: []
        };
    }
    
    const sorted = [...allSemesterResults].sort((a, b) => a.semester - b.semester);
    
    const labels = sorted.map(r => `Sem ${r.semester}`);
    const sgpaData = sorted.map(r => {
        const analytics = calculateSemesterAnalytics(r);
        return analytics.sgpa;
    });
    const percentageData = sorted.map(r => {
        const analytics = calculateSemesterAnalytics(r);
        return analytics.percentage;
    });
    const backlogData = sorted.map(r => {
        const analytics = calculateSemesterAnalytics(r);
        return analytics.backlogCount;
    });
    
    return {
        labels,
        sgpaData,
        percentageData,
        backlogData
    };
}

/**
 * Calculate complete analytics for a student
 * @param {string} uid - User ID
 * @param {string} usn - Student USN
 * @returns {Object} Complete analytics
 */
export async function calculateCompleteAnalytics(uid, usn) {
    if (!uid || !usn) {
        return null;
    }
    
    try {
        // Check cache first
        const cached = await getCachedAnalytics(usn);
        if (cached) {
            return cached;
        }
        
        // Fetch all semester results
        const resultsRef = collection(db, "users", uid, "results");
        const snapshot = await getDocs(resultsRef);
        
        if (snapshot.empty) {
            return null;
        }
        
        const allResults = [];
        snapshot.forEach(doc => {
            allResults.push(doc.data());
        });
        
        // Calculate cumulative analytics
        const cumulative = calculateCumulativeAnalytics(allResults);
        
        // Calculate ranks
        const classRank = await calculateClassRank(usn, cumulative.cgpa);
        const vtuRank = await calculateVTURank(usn, cumulative.cgpa);
        
        // Generate chart data
        const chartData = generateProgressChartData(allResults);
        
        const completeAnalytics = {
            cumulative,
            classRank,
            vtuRank,
            chartData,
            semesterCount: allResults.length,
            usn
        };
        
        // Cache the results
        await cacheAnalytics(usn, completeAnalytics);
        
        return completeAnalytics;
    } catch (error) {
        console.error("[COMPLETE ANALYTICS] Calculation error:", error.message);
        return null;
    }
}
