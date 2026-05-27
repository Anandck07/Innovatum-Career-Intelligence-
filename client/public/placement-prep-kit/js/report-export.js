/**
 * Report PDF Export Module
 * High-fidelity PDF export for SGPA and CGPA academic reports
 * Optimized for single A4 page fitting
 */

function applyPdfCaptureMode(reportContent) {
    const reportFooter = reportContent.querySelector('.report-footer');
    const previous = {
        width: reportContent.style.width,
        minHeight: reportContent.style.minHeight,
        maxHeight: reportContent.style.maxHeight,
        margin: reportContent.style.margin,
        display: reportContent.style.display,
        flexDirection: reportContent.style.flexDirection,
        border: reportContent.style.border,
        borderRadius: reportContent.style.borderRadius,
        boxShadow: reportContent.style.boxShadow,
        overflow: reportContent.style.overflow,
        background: reportContent.style.background,
        footerMarginTop: reportFooter?.style.marginTop || '',
        footerPosition: reportFooter?.style.position || ''
    };

    // Force true A4 layout while capturing so exported PDF is page-filling.
    reportContent.style.width = '210mm';
    reportContent.style.minHeight = '297mm';
    reportContent.style.maxHeight = '297mm';
    reportContent.style.margin = '0';
    reportContent.style.display = 'flex';
    reportContent.style.flexDirection = 'column';
    reportContent.style.border = 'none';
    reportContent.style.borderRadius = '0';
    reportContent.style.boxShadow = 'none';
    reportContent.style.overflow = 'hidden';
    reportContent.style.background = '#ffffff';

    // Keep footer at the page bottom during PDF capture (if footer exists).
    if (reportFooter && reportFooter.style) {
        reportFooter.style.marginTop = 'auto';
        reportFooter.style.position = 'relative';
    }

    return () => {
        reportContent.style.width = previous.width;
        reportContent.style.minHeight = previous.minHeight;
        reportContent.style.maxHeight = previous.maxHeight;
        reportContent.style.margin = previous.margin;
        reportContent.style.display = previous.display;
        reportContent.style.flexDirection = previous.flexDirection;
        reportContent.style.border = previous.border;
        reportContent.style.borderRadius = previous.borderRadius;
        reportContent.style.boxShadow = previous.boxShadow;
        reportContent.style.overflow = previous.overflow;
        reportContent.style.background = previous.background;

        if (reportFooter && reportFooter.style) {
            reportFooter.style.marginTop = previous.footerMarginTop;
            reportFooter.style.position = previous.footerPosition;
        }
    };
}

function exportCanvasToA4Pdf(canvas, filename) {
    const jsPDF = (window.jspdf && window.jspdf.jsPDF) ? window.jspdf.jsPDF : window.jsPDF;
    if (!jsPDF) {
        console.error("jsPDF not found");
        return;
    }
    const imgData = canvas.toDataURL('image/png');

    const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
    });

    // Fill the full A4 page so export does not look like a centered card.
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();
    pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
    pdf.save(filename);
}

export async function downloadSGPAReportPDF() {
    try {
        if (!window.reportData) {
            throw new Error('Report data not available');
        }

        const reportContent = document.getElementById('sgpa-report-content');
        const downloadBtn = document.querySelector('.download-btn, .btn-download');

        if (!reportContent) {
            throw new Error('Report content not found');
        }

        // Hide download button before capture
        if (downloadBtn) {
            downloadBtn.style.display = 'none';
        }

        const restoreCaptureMode = applyPdfCaptureMode(reportContent);

        try {
            const canvas = await html2canvas(reportContent, {
                backgroundColor: '#ffffff',
                scale: 2,
                useCORS: true,
                logging: false,
                allowTaint: true,
                removeContainer: false
            });

            const { usn, semester } = window.reportData;
            const filename = `${usn}_Semester${semester}_SGPA_Report_${new Date().getTime()}.pdf`;
            exportCanvasToA4Pdf(canvas, filename);
            console.log('[SGPA PDF Export] Success:', filename);
        } finally {
            restoreCaptureMode();
            if (downloadBtn) {
                downloadBtn.style.display = 'flex';
            }
        }

        window.showToast?.('SGPA Report downloaded successfully!', 'success');
        return true;

    } catch (error) {
        console.error('[SGPA PDF Export Fail]', error);
        window.showToast?.('Failed to download SGPA Report', 'error');
        return false;
    }
}

export async function downloadCGPAReportPDF() {
    try {
        console.log('[CGPA PDF] Starting export...');
        
        if (!window.reportData) {
            throw new Error('Report data not available');
        }

        console.log('[CGPA PDF] Report data exists');
        
        const reportContent = document.getElementById('cgpa-report-content');
        console.log('[CGPA PDF] Report content element:', reportContent);
        
        const downloadBtn = document.querySelector('.download-btn, .btn-download');
        console.log('[CGPA PDF] Download button element:', downloadBtn);

        if (!reportContent) {
            throw new Error('Report content (cgpa-report-content) not found');
        }

        console.log('[CGPA PDF] Setting button display to none');
        
        // Hide download button before capture
        if (downloadBtn) {
            downloadBtn.style.display = 'none';
        }

        console.log('[CGPA PDF] Applying PDF capture mode...');
        
        const restoreCaptureMode = applyPdfCaptureMode(reportContent);
        console.log('[CGPA PDF] PDF capture mode applied');

        try {
            console.log('[CGPA PDF] Capturing canvas...');
            
            const canvas = await html2canvas(reportContent, {
                backgroundColor: '#ffffff',
                scale: 2,
                useCORS: true,
                logging: false,
                allowTaint: true,
                removeContainer: false
            });

            console.log('[CGPA PDF] Canvas captured, generating PDF...');
            
            const { usn } = window.reportData;
            const filename = `${usn}_Cumulative_CGPA_Report_${new Date().getTime()}.pdf`;
            exportCanvasToA4Pdf(canvas, filename);
            console.log('[CGPA PDF Export] Success:', filename);
        } finally {
            console.log('[CGPA PDF] Restoring capture mode...');
            
            try {
                restoreCaptureMode();
            } catch (restoreError) {
                console.error('[CGPA Restore Error]', restoreError);
            }
            if (downloadBtn) {
                downloadBtn.style.display = 'flex';
            }
        }

        window.showToast?.('CGPA Report downloaded successfully!', 'success');
        return true;

    } catch (error) {
        console.error('[CGPA PDF Export Fail]', error);
        window.showToast?.('Failed to download CGPA Report', 'error');
        return false;
    }
}
