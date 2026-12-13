import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { AuthResponse, BookingDto } from "./api";

const GHARMITRA = {
  name: "GharMitra",
  tagline: "Trusted home services marketplace",
  address: "Hinjewadi IT Park Phase 1, Village Maangaon",
  city: "Pune, Maharashtra, India",
  supportEmail: "support@gharmitra.co",
  website: "gharmitra.co",
  gstin: "—", // Add when you register for GST
};

export function generateInvoice(booking: BookingDto, session: AuthResponse): void {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 20;

  // ─── Header ───
  doc.setFontSize(24);
  doc.setTextColor(220, 38, 38); // GharMitra red
  doc.setFont("helvetica", "bold");
  doc.text("🏠 GharMitra", margin, 25);

  doc.setFontSize(9);
  doc.setTextColor(100, 100, 100);
  doc.setFont("helvetica", "normal");
  doc.text(GHARMITRA.tagline, margin, 32);
  doc.text(GHARMITRA.address, margin, 38);
  doc.text(GHARMITRA.city, margin, 44);
  doc.text(GHARMITRA.website, margin, 50);

  // ─── Invoice title (right side) ───
  doc.setFontSize(18);
  doc.setTextColor(30, 30, 30);
  doc.setFont("helvetica", "bold");
  doc.text("INVOICE", pageWidth - margin, 25, { align: "right" });

  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(100, 100, 100);
  doc.text(`Invoice #: INV-${booking.bookingNumber}`, pageWidth - margin, 32, { align: "right" });

  const invoiceDate = new Date().toLocaleDateString("en-IN", {
    day: "2-digit", month: "short", year: "numeric"
  });
  doc.text(`Date: ${invoiceDate}`, pageWidth - margin, 38, { align: "right" });

  // ─── Billed to ───
  doc.setFontSize(10);
  doc.setTextColor(100, 100, 100);
  doc.setFont("helvetica", "bold");
  doc.text("BILLED TO", margin, 70);

  doc.setFontSize(11);
  doc.setTextColor(30, 30, 30);
  doc.setFont("helvetica", "normal");
  doc.text(session.fullName, margin, 77);
  doc.text(session.email, margin, 83);
  if (session.phoneNumber) doc.text(session.phoneNumber, margin, 89);

  // ─── Payment status (right) ───
  const isPaid = booking.paymentStatus === "Paid";
  const isRefunded = booking.paymentStatus === "Refunded";

  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  if (isPaid) {
    doc.setTextColor(5, 150, 105); // green
    doc.text("PAID", pageWidth - margin, 77, { align: "right" });
  } else if (isRefunded) {
    doc.setTextColor(217, 119, 6); // amber
    doc.text("REFUNDED", pageWidth - margin, 77, { align: "right" });
  } else {
    doc.setTextColor(220, 38, 38); // red
    doc.text("UNPAID", pageWidth - margin, 77, { align: "right" });
  }

  // ─── Service details table ───
  autoTable(doc, {
    startY: 105,
    head: [["Description", "Scheduled", "Duration", "Amount"]],
    body: [
      [
        booking.serviceName,
        new Date(booking.scheduledStartUtc).toLocaleString("en-IN", {
          day: "2-digit", month: "short", year: "numeric",
          hour: "2-digit", minute: "2-digit"
        }),
        `${booking.durationMinutes} min`,
        `Rs. ${booking.totalAmount.toFixed(2)}`,
      ],
    ],
    theme: "grid",
    headStyles: { fillColor: [220, 38, 38], textColor: 255, fontStyle: "bold" },
    bodyStyles: { fontSize: 10 },
    columnStyles: {
      0: { cellWidth: 70 },
      1: { cellWidth: 55 },
      2: { cellWidth: 25 },
      3: { cellWidth: 30, halign: "right" },
    },
  });

  // ─── Total section ───
  // @ts-ignore — jspdf-autotable adds lastAutoTable
  const finalY = doc.lastAutoTable.finalY + 10;

  doc.setFontSize(10);
  doc.setTextColor(100, 100, 100);
  doc.setFont("helvetica", "normal");
  doc.text("Subtotal", pageWidth - margin - 40, finalY, { align: "right" });
  doc.setTextColor(30, 30, 30);
  doc.text(`Rs. ${booking.totalAmount.toFixed(2)}`, pageWidth - margin, finalY, { align: "right" });

  doc.setFontSize(10);
  doc.setTextColor(100, 100, 100);
  doc.text("GST (0%)", pageWidth - margin - 40, finalY + 7, { align: "right" });
  doc.setTextColor(30, 30, 30);
  doc.text("Rs. 0.00", pageWidth - margin, finalY + 7, { align: "right" });

  doc.setFontSize(13);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(30, 30, 30);
  doc.text("Total", pageWidth - margin - 40, finalY + 17, { align: "right" });
  doc.setTextColor(220, 38, 38);
  doc.text(`Rs. ${booking.totalAmount.toFixed(2)}`, pageWidth - margin, finalY + 17, { align: "right" });

  // ─── Service address ───
  doc.setFontSize(10);
  doc.setTextColor(100, 100, 100);
  doc.setFont("helvetica", "bold");
  doc.text("SERVICE ADDRESS", margin, finalY + 30);

  doc.setFontSize(10);
  doc.setTextColor(30, 30, 30);
  doc.setFont("helvetica", "normal");
  doc.text(`${booking.addressLine}, ${booking.city}`, margin, finalY + 37);

  // ─── Payment reference ───
  if (booking.razorpayPaymentId) {
    doc.setFontSize(9);
    doc.setTextColor(100, 100, 100);
    doc.text(`Payment reference: ${booking.razorpayPaymentId}`, margin, finalY + 50);
  }

  // ─── Footer ───
  const footerY = doc.internal.pageSize.getHeight() - 25;

  doc.setDrawColor(220, 220, 220);
  doc.line(margin, footerY - 5, pageWidth - margin, footerY - 5);

  doc.setFontSize(8);
  doc.setTextColor(120, 120, 120);
  doc.text(`Questions? Email ${GHARMITRA.supportEmail}`, margin, footerY);
  doc.text(`GSTIN: ${GHARMITRA.gstin}`, margin, footerY + 5);
  doc.text(`Generated on ${new Date().toLocaleString("en-IN")}`, pageWidth - margin, footerY, { align: "right" });
  doc.text("Thank you for choosing GharMitra", pageWidth - margin, footerY + 5, { align: "right" });

  // ─── Save ───
  doc.save(`GharMitra-Invoice-${booking.bookingNumber}.pdf`);
}