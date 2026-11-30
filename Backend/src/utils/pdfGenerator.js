/**
 * Dependency-free PDF 1.4 generator for B2B Booking Confirmations,
 * Agent Quotations, and Platform Invoices.
 */

const escapePdfText = (text = "") =>
  String(text)
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");

export const buildSimplePdfBuffer = ({ title, subtitle, lines = [] }) => {
  const safeLines = [
    { text: title || "Challa Brothers Tour & Travels", size: 15, bold: true },
    { text: subtitle || "", size: 10, bold: false },
    { text: "--------------------------------------------------------------------------------", size: 9, bold: false },
    ...lines.map((l) =>
      typeof l === "string" ? { text: l, size: 10, bold: false } : l
    ),
  ];

  const streamOps = ["BT"];
  let y = 785;
  for (const item of safeLines) {
    if (y < 45) break;
    const font = item.bold ? "/F2" : "/F1";
    const size = item.size || 10;
    streamOps.push(`${font} ${size} Tf`);
    streamOps.push(`1 0 0 1 48 ${y} Tm`);
    streamOps.push(`(${escapePdfText(item.text)}) Tj`);
    y -= size >= 14 ? 22 : 15;
  }
  streamOps.push("ET");
  const contentStream = streamOps.join("\n");

  const objects = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n",
    "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n",
    `6 0 obj\n<< /Length ${Buffer.byteLength(contentStream, "utf8")} >>\nstream\n${contentStream}\nendstream\nendobj\n`,
  ];

  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += obj;
  }
  const xrefStart = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i <= objects.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;

  return Buffer.from(pdf, "utf8");
};
