/**
 * VTUNotes Ranking Leaderboard Data Engine (V1.0)
 * Fetches and processes ranking data for Class Rank and VTU Rank leaderboards
 */
import { db } from './firebase-config.js';
import { collection, query, where, orderBy, limit, getDocs } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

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

function buildCachedStudent(data, metricKey = 'sgpa') {
    const sgpa = Number(data.sgpa || 0);
    const cgpa = Number(data.cgpa || sgpa);
    return {
        rank: 0,
        usn: data.usn,
        name: data.name || data.student_name || 'N/A',
        college: data.college || 'N/A',
        branch: normalizeBranchCode(data.branch || 'NA'),
        cgpa,
        sgpa,
        percentage: Number(data.percentage || calculatePercentage(metricKey === 'cgpa' ? cgpa : sgpa, data.scheme || '2022')),
        backlogs: 0,
        totalMarks: Number(data.totalMarks || 0),
        lastUpdated: data.lastUpdated || null
    };
}

async function fetchSemesterRankingStudents(usn, semester, type) {
    const usnUpper = usn.toUpperCase();
    const collegeCode5 = usnUpper.substring(0, 5);
    const collegeCode3 = usnUpper.substring(0, 3);
    const rawBranchCode = usnUpper.substring(5, 7);
    const branchCode = normalizeBranchCode(rawBranchCode);
    const branchCandidates = getBranchCandidates(rawBranchCode);
    const batchCode = getBatchFromUsn(usnUpper);
    const schemeCode = getSchemeFromBatch(batchCode);
    const semesterNumber = Number(semester);

    const leaderboardRef = collection(db, 'leaderboard_semesters');
    const snapshots = await Promise.all(branchCandidates.map((candidate) => getDocs(query(
        leaderboardRef,
        where('semester', '==', semesterNumber),
        where('branch', '==', candidate),
        where('scheme', '==', schemeCode),
        orderBy('sgpa', 'desc'),
        limit(5000)
    ))));

    const students = [];
    const seen = new Set();

    snapshots.forEach((snapshot) => {
        snapshot.forEach((docSnap) => {
            const row = docSnap.data() || {};
            const student = buildCachedStudent(row, 'sgpa');
            if (!student.usn) return;

            const uniqueKey = `${student.usn}_${semesterNumber}`;
            if (seen.has(uniqueKey)) return;
            seen.add(uniqueKey);

            const sameBranch = normalizeBranchCode(student.branch) === branchCode;
            const sameBatch = getBatchFromUsn(student.usn) === batchCode;
            const sameScheme = String(row.scheme || getSchemeFromBatch(getBatchFromUsn(student.usn))) === String(schemeCode);
            const storedCollege = String(student.college || '').toUpperCase();
            const sameCollege = storedCollege === collegeCode5 || storedCollege === collegeCode3;

            if (!sameBranch || !sameBatch || !sameScheme) return;
            if (type === 'class' && !sameCollege) return;

            students.push({
                ...student,
                college: type === 'vtu' ? formatCollegeName(student.college) : student.college
            });
        });
    });

    students.sort((a, b) => b.sgpa - a.sgpa);
    students.forEach((student, index) => {
        student.rank = index + 1;
    });

    return {
        students,
        filters: {
            college: collegeCode5,
            branch: branchCode,
            batch: batchCode,
            scheme: schemeCode,
            semester
        },
        metricKey: 'sgpa',
        metricLabel: 'SGPA',
        stats: calculateRankingStatistics(students, 'sgpa')
    };
}

/**
 * Fetch class ranking (same college + branch)
 * @param {string} usn - Current user's USN
 * @param {number} semester - Semester number
 * @returns {Object} Ranking data with students array and statistics
 */
export async function fetchClassRanking(usn, semester = null) {
    try {
        const usnUpper = usn.toUpperCase();

        console.log(`[LEADERBOARD] Fetching class rank for ${usnUpper}`);

        if (!semester) {
            throw new Error('Semester is required for class ranking.');
        }

        const semesterRanking = await fetchSemesterRankingStudents(usnUpper, semester, 'class');
        return {
            type: 'class',
            students: semesterRanking.students,
            stats: semesterRanking.stats,
            currentUserUsn: usnUpper,
            filters: semesterRanking.filters,
            metricKey: semesterRanking.metricKey,
            metricLabel: semesterRanking.metricLabel
        };
    } catch (error) {
        console.error("[LEADERBOARD] Class ranking fetch failed:", error);
        throw error;
    }
}

/**
 * Fetch VTU ranking (all colleges, same branch)
 * @param {string} usn - Current user's USN
 * @param {number} semester - Semester number
 * @returns {Object} Ranking data with students array and statistics
 */
export async function fetchVTURanking(usn, semester = null) {
    try {
        const usnUpper = usn.toUpperCase();

        console.log(`[LEADERBOARD] Fetching VTU rank for ${usnUpper}`);

        if (!semester) {
            throw new Error('Semester is required for VTU ranking.');
        }

        const semesterRanking = await fetchSemesterRankingStudents(usnUpper, semester, 'vtu');
        return {
            type: 'vtu',
            students: semesterRanking.students,
            stats: semesterRanking.stats,
            currentUserUsn: usnUpper,
            filters: semesterRanking.filters,
            metricKey: semesterRanking.metricKey,
            metricLabel: semesterRanking.metricLabel
        };
    } catch (error) {
        console.error("[LEADERBOARD] VTU ranking fetch failed:", error);
        throw error;
    }
}

/**
 * Calculate ranking statistics
 * @param {Array} students - Array of student data
 * @returns {Object} Statistics object
 */
function calculateRankingStatistics(students, metricKey = 'cgpa') {
    if (students.length === 0) {
        return {
            total: 0,
            avgValue: 0,
            highestValue: 0,
            lowestValue: 0,
            avgCgpa: 0,
            highestCgpa: 0,
            lowestCgpa: 0,
            avgPercentage: 0
        };
    }

    const metricValues = students.map(s => Number(s[metricKey] || 0));
    const avgValue = metricValues.reduce((sum, value) => sum + value, 0) / students.length;
    const highestValue = Math.max(...metricValues);
    const lowestValue = Math.min(...metricValues);
    
    const percentages = students.map(s => s.percentage);
    const avgPercentage = percentages.reduce((sum, p) => sum + p, 0) / students.length;

    return {
        total: students.length,
        avgValue: Number(avgValue.toFixed(2)),
        highestValue: Number(highestValue.toFixed(2)),
        lowestValue: Number(lowestValue.toFixed(2)),
        avgCgpa: Number(avgValue.toFixed(2)),
        highestCgpa: Number(highestValue.toFixed(2)),
        lowestCgpa: Number(lowestValue.toFixed(2)),
        avgPercentage: Number(avgPercentage.toFixed(2))
    };
}

/**
 * Convert CGPA to percentage based on VTU Scheme standards
 * @param {number} cgpa - CGPA value
 * @param {string} scheme - Scheme (2018, 2021, 2022, 2025)
 * @returns {number} Percentage value
 */
function calculatePercentage(cgpa, scheme = '2022') {
    const s = String(scheme || '2022');
    // VTU 2018 Scheme: (CGPA - 0.75) * 10
    if (s === '2018') {
        return Number(Math.max(0, (cgpa - 0.75) * 10).toFixed(2));
    }
    // VTU 2021, 2022, 2025 Schemes: CGPA * 10
    return Number((cgpa * 10).toFixed(2));
}

/**
 * Format college code to readable name
 * @param {string} collegeCode - College code from USN
 * @returns {string} Formatted college name
 */
function formatCollegeName(collegeCode) {
    const code = collegeCode.substring(1, 3).toUpperCase();
    const collegeMap = {
        'AG': 'AGMR',
        'BM': 'BMSCE',
        'RV': 'RVCE',
        'MS': 'MSRIT',
        'DS': 'DSCE',
        'PE': 'PES',
        'CM': 'CMRIT',
        'BN': 'BNM',
        'GM': 'GMIT',
        'SJ': 'SJCE'
    };
    return collegeMap[code] || collegeCode;
}

/**
 * Search and filter students
 * @param {Array} students - Array of student data
 * @param {string} searchTerm - Search term for name/USN
 * @param {Object} filters - Filter criteria
 * @returns {Array} Filtered students array
 */
export function filterStudents(students, searchTerm = '', filters = {}) {
    let filtered = [...students];

    if (searchTerm) {
        const term = searchTerm.toLowerCase();
        filtered = filtered.filter(student => 
            student.name.toLowerCase().includes(term) ||
            student.usn.toLowerCase().includes(term)
        );
    }

    if (filters.college) {
        filtered = filtered.filter(student => 
            student.college.toUpperCase().includes(filters.college.toUpperCase())
        );
    }

    if (filters.branch) {
        filtered = filtered.filter(student => 
            student.branch === filters.branch
        );
    }

    return filtered;
}
