/**
 * VTUNotes PDF Generator
 * Client-side marks card export using html2canvas & jsPDF
 */
export async function generateMarksCardPdf(elementId, filename) {
    const { jsPDF } = window.jspdf;
    const element = document.getElementById(elementId);

    if (!element) {
        window.showToast("No marks card found to download", "error");
        return;
    }

    // Temporary styling for PDF export (ensure white background and black text)
    const originalStyle = element.style.cssText;
    element.style.color = '#000000';
    element.style.background = '#ffffff';

    try {
        window.showToast("Synthesizing PDF Intelligence...", "success");

        const canvas = await html2canvas(element, {
            scale: 2, // Higher quality
            useCORS: true,
            logging: false,
            backgroundColor: '#ffffff'
        });

        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF('p', 'mm', 'a4');
        const pageWidth = pdf.internal.pageSize.getWidth();
        const pageHeight = pdf.internal.pageSize.getHeight();
        const imgWidth = pageWidth;
        const imgHeight = (canvas.height * imgWidth) / canvas.width;

        pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);
        pdf.save(filename);

        window.showToast("Marks Card Saved Successfully", "success");
    } catch (e) {
        console.error("PDF Synthesis Failed:", e);
        window.showToast("Unable to generate PDF", "error");
    } finally {
        element.style.cssText = originalStyle;
    }
}
