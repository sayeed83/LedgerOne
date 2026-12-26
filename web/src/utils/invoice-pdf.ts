import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export interface PdfLineItem {
  index: number;
  label: string;
  description?: string | null;
  quantity: string;
  unitPrice: string;
  taxRate: string;
  taxAmount: string;
  lineTotal: string;
}

export interface PdfMetadataItem {
  label: string;
  value: string;
}

export interface PdfSummaryRow {
  label: string;
  value: string;
  emphasis?: "normal" | "total" | "balance";
}

export interface DocumentPdfInput {
  documentLabel: string;
  documentNumber: string;
  status: string;
  companyName: string;
  companyDetails: string[];
  postingDate: string;
  dueDate: string;
  currencyCode: string;
  extraMeta?: PdfMetadataItem[];
  lines: PdfLineItem[];
  notes?: string | null;
  footerReferences?: PdfMetadataItem[];
  summary: PdfSummaryRow[];
}

function formatAmount(value: string, currencyCode: string): string {
  const num = Number(value);
  const formatted = Number.isFinite(num)
    ? num.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : value;
  return currencyCode ? `${currencyCode} ${formatted}` : formatted;
}

/**
 * Generates and downloads a crisp vector A4 PDF for Sales or Purchase Invoices
 * using jsPDF + jspdf-autotable (uses ISO currency codes so built-in fonts
 * render every currency cleanly with zero glyph glitches).
 */
export function downloadDocumentPdf(input: DocumentPdfInput): void {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;

  // Accent bar
  doc.setFillColor(37, 99, 235);
  doc.rect(0, 0, pageWidth, 4, "F");

  // Left: Document type + Company block
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(29, 78, 216);
  doc.text(input.documentLabel.toUpperCase(), margin, 16);

  doc.setFontSize(17);
  doc.setTextColor(15, 23, 42);
  doc.text(input.companyName, margin, 24);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  let leftY = 30;
  for (const detail of input.companyDetails) {
    doc.text(detail, margin, leftY);
    leftY += 4.5;
  }

  // Right: Document number, status, dates
  const rightX = pageWidth - margin;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.setTextColor(15, 23, 42);
  doc.text(input.documentNumber, rightX, 20, { align: "right" });

  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  doc.text(input.status.replace(/_/g, " ").toUpperCase(), rightX, 25.5, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(`Posting Date: ${input.postingDate.slice(0, 10)}`, rightX, 32, { align: "right" });
  doc.text(`Due Date: ${input.dueDate.slice(0, 10)}`, rightX, 36.5, { align: "right" });
  doc.text(`Currency: ${input.currencyCode}`, rightX, 41, { align: "right" });

  let cursorY = Math.max(leftY, 45) + 3;

  // Divider
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.4);
  doc.line(margin, cursorY, rightX, cursorY);
  cursorY += 5;

  // Optional tax/ITC metadata strip (e.g. Purchase Invoice Reverse Charge & ITC)
  if (input.extraMeta && input.extraMeta.length > 0) {
    const boxHeight = 14;
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(margin, cursorY, contentWidth, boxHeight, 1.5, 1.5, "FD");
    const colWidth = contentWidth / input.extraMeta.length;
    input.extraMeta.forEach((meta, idx) => {
      const x = margin + idx * colWidth + 3;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text(meta.label.toUpperCase(), x, cursorY + 5);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(15, 23, 42);
      doc.text(meta.value, x, cursorY + 10.5);
    });
    cursorY += boxHeight + 6;
  }

  // Line items table
  autoTable(doc, {
    startY: cursorY,
    margin: { left: margin, right: margin },
    head: [["#", "Item / Description", "Qty", "Unit Price", "Tax %", "Tax", "Line Total"]],
    body: input.lines.map((line) => [
      String(line.index),
      line.description ? `${line.label}\n${line.description}` : line.label,
      Number(line.quantity).toLocaleString("en-IN", { maximumFractionDigits: 4 }),
      formatAmount(line.unitPrice, input.currencyCode),
      `${Number(line.taxRate).toFixed(2)}%`,
      formatAmount(line.taxAmount, input.currencyCode),
      formatAmount(line.lineTotal, input.currencyCode),
    ]),
    styles: {
      font: "helvetica",
      fontSize: 8.5,
      cellPadding: 3,
      textColor: [15, 23, 42],
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: "bold",
      fontSize: 8,
    },
    columnStyles: {
      0: { cellWidth: 10 },
      2: { halign: "right", cellWidth: 16 },
      3: { halign: "right", cellWidth: 28 },
      4: { halign: "right", cellWidth: 16 },
      5: { halign: "right", cellWidth: 26 },
      6: { halign: "right", cellWidth: 30 },
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
  });

  const lastTable = doc as jsPDF & { lastAutoTable?: { finalY: number } };
  let afterTableY = (lastTable.lastAutoTable?.finalY ?? cursorY + 20) + 8;

  // Ensure space for summary + footer
  if (afterTableY > 235) {
    doc.addPage();
    afterTableY = 20;
  }

  // Left: Notes & references
  let notesY = afterTableY;
  if (input.notes) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(51, 65, 85);
    doc.text("NOTES", margin, notesY);
    notesY += 4.5;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    const wrapped = doc.splitTextToSize(input.notes, 92) as string[];
    doc.text(wrapped, margin, notesY);
    notesY += wrapped.length * 4 + 3;
  }
  for (const ref of input.footerReferences ?? []) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(51, 65, 85);
    doc.text(`${ref.label}:`, margin, notesY);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(71, 85, 105);
    doc.text(ref.value, margin + 26, notesY);
    notesY += 4.5;
  }

  // Right: Totals summary
  const summaryWidth = 76;
  const summaryX = pageWidth - margin - summaryWidth;
  let sumY = afterTableY;
  for (const row of input.summary) {
    if (row.emphasis === "balance") {
      doc.setFillColor(241, 245, 249);
      doc.rect(summaryX - 2, sumY - 4.2, summaryWidth + 2, 7.5, "F");
      doc.setDrawColor(15, 23, 42);
      doc.setLineWidth(0.4);
      doc.line(summaryX - 2, sumY - 4.2, rightX, sumY - 4.2);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.text(row.label, summaryX, sumY + 1);
      doc.text(formatAmount(row.value, input.currencyCode), rightX, sumY + 1, { align: "right" });
      sumY += 9;
    } else if (row.emphasis === "total") {
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.3);
      doc.line(summaryX - 2, sumY - 3.5, rightX, sumY - 3.5);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.text(row.label, summaryX, sumY + 1);
      doc.text(formatAmount(row.value, input.currencyCode), rightX, sumY + 1, { align: "right" });
      sumY += 7.5;
    } else {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(71, 85, 105);
      doc.text(row.label, summaryX, sumY);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(15, 23, 42);
      doc.text(formatAmount(row.value, input.currencyCode), rightX, sumY, { align: "right" });
      sumY += 5.8;
    }
  }

  // Footer & signatory line
  const footerY = Math.max(Math.max(notesY, sumY) + 18, 265);
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.line(margin, footerY, rightX, footerY);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text("Generated by LedgerOne ERP", margin, footerY + 10);

  doc.setDrawColor(148, 163, 184);
  doc.line(rightX - 48, footerY + 8, rightX, footerY + 8);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(51, 65, 85);
  doc.text("Authorized Signatory", rightX, footerY + 12.5, { align: "right" });

  doc.save(`${input.documentNumber}.pdf`);
}
