/**
 * Report Navigation Module
 * Handles navigation to SGPA and CGPA report pages from dashboard
 */

export function openSGPAReport(usn, semester) {
    if (!usn || !semester) {
        console.error('[REPORT NAV] Missing parameters:', { usn, semester });
        window.showToast?.('Invalid report parameters', 'error');
        return;
    }

    const reportUrl = `/report/sgpa?usn=${encodeURIComponent(usn)}&semester=${semester}`;
    window.location.href = reportUrl;
}

export function openCGPAReport(usn) {
    if (!usn) {
        console.error('[REPORT NAV] Missing USN');
        window.showToast?.('Invalid report parameters', 'error');
        return;
    }

    const reportUrl = `/report/cgpa?usn=${encodeURIComponent(usn)}`;
    window.location.href = reportUrl;
}

// Expose functions globally
window.openSGPAReport = openSGPAReport;
window.openCGPAReport = openCGPAReport;
