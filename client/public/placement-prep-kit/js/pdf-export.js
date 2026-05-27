/**
 * Institutional PDF Export (Requirement #10)
 * High-fidelity academic record conversion via html2canvas & jsPDF.
 */

function applyMarksCardPdfMode(target) {
    const footer = target.querySelector('.report-footer');
    const previous = {
        width: target.style.width,
        minHeight: target.style.minHeight,
        maxHeight: target.style.maxHeight,
        margin: target.style.margin,
        display: target.style.display,
        flexDirection: target.style.flexDirection,
        padding: target.style.padding,
        border: target.style.border,
        borderRadius: target.style.borderRadius,
        boxShadow: target.style.boxShadow,
        overflow: target.style.overflow,
        background: target.style.background,
        footerMarginTop: footer?.style.marginTop || ''
    };

    // Force exact A4 composition for export.
    target.style.width = '210mm';
    target.style.minHeight = '297mm';
    target.style.maxHeight = '297mm';
    target.style.margin = '0';
    target.style.display = 'flex';
    target.style.flexDirection = 'column';
    target.style.padding = '10mm 10mm 7mm 10mm';
    target.style.border = 'none';
    target.style.borderRadius = '0';
    target.style.boxShadow = 'none';
    target.style.overflow = 'hidden';
    target.style.background = '#ffffff';

    // Keep footer at the bottom so no blank appears below it.
    if (footer && footer.style) {
        footer.style.marginTop = 'auto';
    }

    return () => {
        target.style.width = previous.width;
        target.style.minHeight = previous.minHeight;
        target.style.maxHeight = previous.maxHeight;
        target.style.margin = previous.margin;
        target.style.display = previous.display;
        target.style.flexDirection = previous.flexDirection;
        target.style.padding = previous.padding;
        target.style.border = previous.border;
        target.style.borderRadius = previous.borderRadius;
        target.style.boxShadow = previous.boxShadow;
        target.style.overflow = previous.overflow;
        target.style.background = previous.background;

        if (footer && footer.style) {
            footer.style.marginTop = previous.footerMarginTop;
        }
    };
}

export async function downloadMarksCardPDF(container, usn, semester) {
    if (!container) return;

    try {
        const jsPDF = (window.jspdf && window.jspdf.jsPDF) ? window.jspdf.jsPDF : window.jsPDF;
        if (!jsPDF) {
            throw new Error("jsPDF library not found. Ensure the script is correctly loaded.");
        }
        const reportTarget = container.firstElementChild || container;

        // Hide interactive controls and capture only report content.
        const downloadBtn = container.querySelector('#download-pdf-btn');
        const actionsRow = container.querySelector('#marks-card-actions');
        const prevActionsDisplay = actionsRow?.style.display || '';
        if (downloadBtn) {
            downloadBtn.style.display = 'none';
        }
        if (actionsRow) {
            actionsRow.style.display = 'none';
        }

        const restorePdfMode = applyMarksCardPdfMode(reportTarget);

        try {
            // Ensure web fonts are loaded to avoid text shift in canvas/PDF.
            if (document.fonts && document.fonts.ready) {
                await document.fonts.ready;
            }

            const canvas = await html2canvas(reportTarget, {
                backgroundColor: '#ffffff',
                scale: 2,
                useCORS: true,
                logging: false,
                allowTaint: true,
                removeContainer: false
            });

            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF({
                orientation: 'portrait',
                unit: 'mm',
                format: 'a4'
            });

            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = pdf.internal.pageSize.getHeight();

            // Full A4 output like SGPA/CGPA (no bottom gap).
            pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);

            // Requirement #10: Filename format: USN_SEMESTER_MARKSCARD.pdf
            const filename = `${usn}_${semester}_MARKSCARD.pdf`;
            pdf.save(filename);
        } finally {
            restorePdfMode();
            if (actionsRow) {
                actionsRow.style.display = prevActionsDisplay;
            }
            if (downloadBtn) {
                downloadBtn.style.display = 'flex';
            }
        }

        return true;
    } catch (error) {
        console.error("[PDF EXPORT FAIL]", error);
        window.showToast("Verification Error: Failed to generate PDF marks card.", "error");
        return false;
    }
}
