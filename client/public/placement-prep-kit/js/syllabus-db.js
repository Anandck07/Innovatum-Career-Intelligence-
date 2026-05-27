import { MASTER_SYLLABUS } from './master_syllabus.js';

export function getSubjects(scheme, branch, sem) {
    return MASTER_SYLLABUS.filter(s =>
        s.scheme === scheme &&
        (s.branch === branch || !s.branch || branch === 'ALL') &&
        s.semester === parseInt(sem)
    );
}

export function getSubjectByCode(code) {
    return MASTER_SYLLABUS.find(s => s.subject_code === code);
}

export function getCredits(code) {
    const sub = getSubjectByCode(code);
    return sub ? sub.credits : null;
}
