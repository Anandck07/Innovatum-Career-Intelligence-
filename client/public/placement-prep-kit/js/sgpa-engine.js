import { getCredits } from './syllabus-db.js';

const CREDIT_MAP = {
    // Legacy overrides or custom mappings can stay here if needed
};

export function getSubjectCredits(code) {
    const rawCode = String(code || '');
    const normalizedCode = rawCode.trim().toUpperCase();
    const compactCode = normalizedCode.replace(/\s+/g, '');

    // 1. High-Fidelity Syllabus DB Lookup (V13.5)
    const directCredits = getCredits(rawCode);
    if (directCredits !== null && directCredits !== undefined) return Number(directCredits) || 0;

    const normalizedCredits = getCredits(normalizedCode);
    if (normalizedCredits !== null && normalizedCredits !== undefined) return Number(normalizedCredits) || 0;

    const compactCredits = getCredits(compactCode);
    if (compactCredits !== null && compactCredits !== undefined) return Number(compactCredits) || 0;

    // Mandatory/non-credit courses should never add to SGPA denominator.
    if (/^(BNSK|BPEK|BYOK|BIKS)/.test(compactCode)) return 0;

    // 2. Exact match in legacy map
    if (CREDIT_MAP[rawCode]) return CREDIT_MAP[rawCode];
    if (CREDIT_MAP[normalizedCode]) return CREDIT_MAP[normalizedCode];
    if (CREDIT_MAP[compactCode]) return CREDIT_MAP[compactCode];

    // 3. Pattern match (e.g. 21CS51 -> 3, 21CSL52 -> 1)
    if (compactCode.includes('L')) return 1; // Labs are usually 1
    if (compactCode.startsWith('B')) {
        // Most 2022 scheme core subjects are 3 or 4
        if (compactCode.endsWith('1') || compactCode.endsWith('2')) return 4;
        return 3;
    }
    return 0;
}

export function convertTotalToGradePoints(totalMarks) {
    const marks = parseInt(totalMarks);
    if (isNaN(marks)) return 0;

    if (marks >= 90) return 10; // O
    if (marks >= 80) return 9;  // A+
    if (marks >= 70) return 8;  // A
    if (marks >= 60) return 7;  // B+
    if (marks >= 55) return 6;  // B
    if (marks >= 50) return 5;  // C
    if (marks >= 40) return 4;  // P
    return 0;                   // F
}

export function calculateSgpa(subjects) {
    // GPA Engine Safety (Requirement #9)
    if (!subjects || !Array.isArray(subjects) || subjects.length === 0) {
        console.warn("[SGPA-ENGINE] Result data missing or malformed. Neutralizing index.");
        return 0;
    }

    let totalGradePoints = 0;
    let totalCredits = 0;

    subjects.forEach(s => {
        const credits = getSubjectCredits(s.code);
        const gradePoints = convertTotalToGradePoints(s.total ?? s.total_marks);

        // Handle ABSENT or FAIL explicitly if needed
        if (s.result === 'F' || s.result === 'FAIL' || s.result === 'AB') {
            totalGradePoints += credits * 0;
        } else {
            totalGradePoints += credits * gradePoints;
        }

        totalCredits += credits;
    });

    return totalCredits > 0 ? (totalGradePoints / totalCredits) : 0;
}
