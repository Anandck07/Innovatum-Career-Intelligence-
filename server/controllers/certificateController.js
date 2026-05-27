const PDFDocument = require("pdfkit");
const supabase = require("../config/supabase");

const generateCertificate = async (req, res) => {
  try {
    const { courseId } = req.params;

    const { data: enrollment, error } = await supabase
      .from("enrollments")
      .select("progress, courses(title)")
      .eq("student_id", req.user.id)
      .eq("course_id", courseId)
      .single();

    if (error || !enrollment) return res.status(404).json({ message: "Enrollment not found for this course" });
    if (enrollment.progress < 60) return res.status(400).json({ message: "Reach at least 60% progress to generate certificate" });

    const safeName = req.user.name.replace(/[^a-z0-9]/gi, "_").toLowerCase();
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename=innovatum-certificate-${safeName}.pdf`);

    const doc = new PDFDocument({ size: "A4", margin: 40 });
    doc.pipe(res);
    doc.rect(20, 20, 555, 802).lineWidth(3).stroke("#0f766e");
    doc.moveDown(2);
    doc.fontSize(16).fillColor("#115e59").text("INNOVATUM", { align: "center" });
    doc.moveDown(1);
    doc.fontSize(36).fillColor("#111827").text("Certificate of Completion", { align: "center" });
    doc.moveDown(2);
    doc.fontSize(14).fillColor("#374151").text("This certificate is proudly presented to", { align: "center" });
    doc.moveDown(0.8);
    doc.fontSize(28).fillColor("#0f766e").text(req.user.name, { align: "center" });
    doc.moveDown(1);
    doc.fontSize(14).fillColor("#374151").text("for successfully completing", { align: "center" });
    doc.moveDown(0.6);
    doc.fontSize(22).fillColor("#111827").text(enrollment.courses.title, { align: "center" });
    doc.moveDown(2);
    doc.fontSize(12).fillColor("#4b5563").text(`Completion Progress: ${enrollment.progress}%`, { align: "center" });
    doc.text(`Issued on: ${new Date().toLocaleDateString()}`, { align: "center" });
    doc.moveDown(4);
    doc.fontSize(12).fillColor("#6b7280").text("Authorized by Innovatum Learning Team", { align: "center" });
    doc.end();
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { generateCertificate };
