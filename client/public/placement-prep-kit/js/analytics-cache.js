/**
 * VTUNotes Hybrid Analytics Cache (V1.0)
 * Reads SGPA/CGPA analytics from Firestore cache documents written during sync.
 */
import { db } from './firebase-config.js';
import { doc, getDoc, collection, getDocs, query, orderBy } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

function normalizeUsn(value) {
    return String(value || '').trim().toUpperCase();
}

function mapSemesterDoc(docSnap) {
    const data = docSnap.data() || {};
    const semesterNumber = Number(data.semester ?? String(docSnap.id).replace(/[^0-9]/g, '')) || 0;
    return {
        semester: semesterNumber,
        sgpa: Number(data.sgpa || 0),
        percentage: Number(data.percentage || 0),
        totalCredits: Number(data.totalCredits || data.credits || 0),
        passedCredits: Number(data.passedCredits || 0),
        totalMarks: Number(data.totalMarks || 0),
        status: data.status || 'N/A',
        subjects: Array.isArray(data.subjects) ? data.subjects : [],
        lastUpdated: data.lastUpdated || null
    };
}

export async function getCachedStudentAnalytics(usn) {
    const usnKey = normalizeUsn(usn);
    if (!usnKey) return null;

    const studentRef = doc(db, 'students', usnKey);
    const cumulativeRef = doc(db, 'students', usnKey, 'analytics', 'cumulative');
    const semesterRef = collection(db, 'students', usnKey, 'semesters');

    const [studentSnap, cumulativeSnap, semesterSnap] = await Promise.all([
        getDoc(studentRef),
        getDoc(cumulativeRef),
        getDocs(query(semesterRef, orderBy('semester', 'asc')))
    ]);

    if (!studentSnap.exists() && !cumulativeSnap.exists()) {
        return null;
    }

    const student = studentSnap.exists() ? studentSnap.data() : {};
    const cumulative = cumulativeSnap.exists() ? cumulativeSnap.data() : {};

    const semesters = [];
    semesterSnap.forEach((docSnap) => {
        semesters.push(mapSemesterDoc(docSnap));
    });

    return {
        platform: cumulative.platform || 'VTUNotes',
        university: cumulative.university || 'Visvesvaraya Technological University',
        location: cumulative.location || 'Belagavi, Karnataka, India',
        name: student.name || student.student_name || 'N/A',
        usn: usnKey,
        branch: student.branch || 'N/A',
        scheme: student.scheme || 'N/A',
        college: student.college || usnKey.substring(0, 5),
        status: student.status || 'Pursuing',
        cumulative: {
            cgpa: Number(cumulative.cgpa || 0),
            overallPercentage: Number(cumulative.overallPercentage || 0),
            totalCredits: Number(cumulative.totalCredits || 0),
            semestersCompleted: Number(cumulative.semestersCompleted || semesters.length),
            generatedAt: cumulative.generatedAt || null,
            reportId: cumulative.reportId || null,
            verificationStatus: cumulative.verificationStatus || 'Verified',
            lastUpdated: cumulative.lastUpdated || null,
            averageSgpa: Number(cumulative.averageSgpa || 0),
            totalBacklogs: Number(cumulative.totalBacklogs || 0)
        },
        semesters
    };
}
