/**
 * VTUNotes Institutional Result Parser (V8.0)
 * Robust table extraction with dynamic column detection and data integrity validation.
 */
import { calculateSgpa, getSubjectCredits, convertTotalToGradePoints } from './sgpa-engine.js';

export function parseVtuResultSheet(htmlString, semester) {
    if (!htmlString) return null;

    // Detect if input is raw text instead of HTML
    if (!htmlString.includes('<') && htmlString.includes('\n')) {
        return parseRawTextResults(htmlString, semester);
    }

    const parser = new DOMParser();
    const doc = parser.parseFromString(htmlString, 'text/html');

    // 1. Institutional Header Extraction (Student USN & Name)
    let academicRecord = {
        usn: "N/A",
        student_name: "N/A",
        semester: semester,
        subjects: [],
        collegeCode: ""
    };

    const allTDs = Array.from(doc.querySelectorAll('td'));
    allTDs.forEach((td, i) => {
        const text = td.innerText.trim().toUpperCase();

        // Handle USN (Next cell or Same cell via colon split)
        if (text.includes('UNIVERSITY SEAT NUMBER')) {
            if (text.includes(':')) {
                academicRecord.usn = text.split(':')[1].trim();
            } else {
                academicRecord.usn = allTDs[i + 1]?.innerText.trim() || academicRecord.usn;
            }
        }

        // Handle Name (Next cell or Same cell via colon split)
        if (text.includes('STUDENT NAME')) {
            if (text.includes(':')) {
                academicRecord.student_name = text.split(':')[1].trim();
            } else {
                academicRecord.student_name = allTDs[i + 1]?.innerText.trim() || academicRecord.student_name;
            }
        }
    });

    if (academicRecord.usn !== "N/A") {
        academicRecord.collegeCode = academicRecord.usn.substring(1, 4); // E.g. 1VT
    }

    // 2. Target Table Discovery with Dynamic Column Mapping
    const tables = doc.querySelectorAll('table');
    let targetTable = null;
    let colMap = { code: -1, name: -1, internal: -1, external: -1, total: -1, result: -1, date: -1 };

    tables.forEach(table => {
        const rows = table.querySelectorAll('tr');
        if (rows.length < 3) return;

        // Efficient Deep Search for Header Signatures across rows
        rows.forEach(row => {
            if (targetTable) return; // Stop if already found
            const headers = Array.from(row.querySelectorAll('td, th')).map(h => h.innerText.trim().toUpperCase());

            if (headers.includes('SUBJECT CODE') && headers.includes('TOTAL')) {
                targetTable = table;
                colMap.code = headers.indexOf('SUBJECT CODE');
                colMap.name = headers.indexOf('SUBJECT NAME');
                colMap.internal = headers.indexOf('INTERNAL MARKS');
                colMap.external = headers.indexOf('EXTERNAL MARKS');
                colMap.total = headers.indexOf('TOTAL');
                colMap.result = headers.indexOf('RESULT');
                colMap.date = headers.findIndex(h => h.includes('ANNOUNCED') || h.includes('DATE'));

                console.log(`[VTU-SYNC] Verified Header Mapping:`, colMap);
            }
        });
    });

    if (!targetTable) {
        console.error("[PARSER FAIL] Educational record table not detected. Attempting heuristic extraction...");
        const heuristicRecord = parseHeuristic(doc, semester, academicRecord);
        if (!heuristicRecord) return null;

        // Finalize Heuristic Intelligence
        const sgpa = calculateSgpa(heuristicRecord.subjects);
        return {
            ...heuristicRecord,
            sgpa: Number(sgpa.toFixed(2)),
            cgpa: 0,
            totalCredits: heuristicRecord.subjects.reduce((sum, s) => sum + getSubjectCredits(s.code), 0),
            createdAt: new Date().toISOString()
        };
    }

    // 3. Subject Data Extraction
    const dataRows = Array.from(targetTable.querySelectorAll('tr')).slice(1);
    dataRows.forEach(row => {
        const cells = row.querySelectorAll('td');
        if (cells.length >= 5) {
            const subject = {
                code: cells[colMap.code]?.innerText.trim() || "N/A",
                name: cells[colMap.name]?.innerText.trim() || "N/A",
                internal_marks: cells[colMap.internal]?.innerText.trim() || "0",
                external_marks: cells[colMap.external]?.innerText.trim() || "0",
                total_marks: cells[colMap.total]?.innerText.trim() || "0",
                result: cells[colMap.result]?.innerText.trim() || "N/A",
                announced_date: cells[colMap.date]?.innerText.trim() || ""
            };

            // Skip invalid/header rows
            if (subject.code === "SUBJECT CODE" || !/^[0-9A-Z]{5,10}$/.test(subject.code)) return;

            console.log(`[VERIFIED] ${subject.code}: ${subject.total_marks} [${subject.result}]`);
            academicRecord.subjects.push(subject);
        }
    });

    if (academicRecord.subjects.length === 0) return null;

    // 4. Intelligence Augmentation
    const sgpa = calculateSgpa(academicRecord.subjects);
    const branchCode = academicRecord.usn.substring(5, 7); // E.g. CS

    return {
        ...academicRecord,
        branch: branchCode,
        sgpa: Number(sgpa.toFixed(2)),
        cgpa: 0, // Calculated later by GPA engine
        totalCredits: academicRecord.subjects.reduce((sum, s) => sum + getSubjectCredits(s.code), 0),
        createdAt: new Date().toISOString()
    };
}

function parseHeuristic(doc, semester, record) {
    // Last resort: find any table with "BMATS" or similar and extract 7 columns
    const tables = doc.querySelectorAll('table');
    for (const table of tables) {
        const rows = Array.from(table.querySelectorAll('tr'));
        for (const row of rows) {
            const cells = row.querySelectorAll('td');
            if (cells.length >= 6 && /^[0-9A-Z]{5,10}$/.test(cells[0].innerText.trim())) {
                record.subjects.push({
                    code: cells[0].innerText.trim(),
                    name: cells[1].innerText.trim(),
                    internal_marks: cells[2].innerText.trim(),
                    external_marks: cells[3].innerText.trim(),
                    total_marks: cells[4].innerText.trim(),
                    result: cells[5].innerText.trim(),
                    announced_date: cells[6]?.innerText.trim() || ""
                });
            }
        }
    }
    if (record.subjects.length === 0) return null;
    return record;
}
function parseRawTextResults(text, semester) {
    const record = {
        usn: "MANUAL",
        student_name: "Self-Reported",
        semester: semester,
        subjects: [],
        collegeCode: ""
    };

    const lines = text.split('\n');
    lines.forEach(line => {
        // High-Fidelity Heuristic for VTU Rows (Code Name Int Ext Tot Res Date)
        // 1. Try to split by Tab first (Best quality)
        let parts = line.split('\t').map(p => p.trim()).filter(p => p);

        // 2. Fallback: Split by multiple spaces
        if (parts.length < 5) {
            parts = line.split(/ {2,}/).map(p => p.trim()).filter(p => p);
        }

        // 3. Last Resort: Heuristic regex for single-space lines
        // Pattern: [SubjectCode] [NAME...] [INT] [EXT] [TOT] [RES] [DATE]
        if (parts.length < 5) {
            const match = line.match(/^([A-Z0-9]{5,10})\s+(.+?)\s+(\d{1,3})\s+(\d{1,3})\s+(\d{1,3})\s+([A-Z])(?:\s+([\d-]+))?$/i);
            if (match) {
                parts = match.slice(1).filter(p => p !== undefined);
            }
        }

        if (parts.length >= 5) {
            const subject = {
                code: parts[0],
                name: parts[1],
                internal_marks: parts[2],
                external_marks: parts[3],
                total_marks: parts[4],
                result: parts[5] || "P",
                announced_date: parts[6] || ""
            };

            // Strict VTU Code Validation
            if (/^[0-9A-Z]{5,11}$/i.test(subject.code)) {
                record.subjects.push(subject);
            }
        }
    });

    if (record.subjects.length === 0) return null;

    const sgpa = calculateSgpa(record.subjects);
    return {
        ...record,
        sgpa: Number(sgpa.toFixed(2)),
        cgpa: 0,
        totalCredits: record.subjects.reduce((sum, s) => sum + getSubjectCredits(s.code), 0),
        createdAt: new Date().toISOString()
    };
}
