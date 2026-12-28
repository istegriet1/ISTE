/**
 * Zero-dependency A4 Landscape Vector PDF generator for ISTE GRIET certificates.
 * Produces crisp, printable ~2-3 KB PDF 1.4 documents without extra npm packages.
 * Stored privately in Supabase Storage bucket `certificates`.
 */

function escapePdfText(value) {
  return String(value ?? '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

/** Rough Helvetica width estimate (in points) for horizontal centering */
function estimateTextWidth(text, fontSize, isBold = false) {
  const factor = isBold ? 0.56 : 0.52;
  return String(text || '').length * fontSize * factor;
}

function centeredText(text, y, fontSize, { font = 'F1', isBold = false, r = 0.03, g = 0.08, b = 0.18 } = {}) {
  const pageWidth = 842; // A4 landscape width in points
  const width = estimateTextWidth(text, fontSize, isBold);
  const x = Math.max(40, (pageWidth - width) / 2);
  return [
    `${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg`,
    'BT',
    `/${font} ${fontSize} Tf`,
    `${x.toFixed(1)} ${y.toFixed(1)} Td`,
    `(${escapePdfText(text)}) Tj`,
    'ET',
  ].join('\n');
}

function leftText(text, x, y, fontSize, { font = 'F1', r = 0.03, g = 0.08, b = 0.18 } = {}) {
  return [
    `${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg`,
    'BT',
    `/${font} ${fontSize} Tf`,
    `${x.toFixed(1)} ${y.toFixed(1)} Td`,
    `(${escapePdfText(text)}) Tj`,
    'ET',
  ].join('\n');
}

const TYPE_HEADINGS = {
  participation: 'CERTIFICATE OF PARTICIPATION',
  winner: 'CERTIFICATE OF EXCELLENCE — WINNER',
  runner_up: 'CERTIFICATE OF MERIT — RUNNER UP',
  volunteer: 'CERTIFICATE OF APPRECIATION — VOLUNTEER',
  appreciation: 'CERTIFICATE OF APPRECIATION',
};

const TYPE_SUBTEXT = {
  participation: 'for actively participating in',
  winner: 'for securing First Place in',
  runner_up: 'for securing Runner-Up position in',
  volunteer: 'for dedicated volunteer service during',
  appreciation: 'in grateful recognition of valuable contribution to',
};

export function generateCertificateCode(eventSlug = 'EVT') {
  const year = new Date().getFullYear();
  const prefix = String(eventSlug || 'EVT')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6) || 'EVT';
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `ISTE-${year}-${prefix}-${rand}`;
}

/**
 * Generates a PDF Blob for the given certificate metadata.
 */
export function buildCertificatePdfBlob({
  recipientName,
  eventName,
  certificateCode,
  certificateType = 'participation',
  issueDate,
  clubName = 'Indian Society for Technical Education — GRIET Chapter',
  signatoryName = 'Faculty Advisor',
  signatoryTitle = 'Authorized Signatory, ISTE GRIET',
}) {
  const heading = TYPE_HEADINGS[certificateType] || 'CERTIFICATE OF PARTICIPATION';
  const subtext = TYPE_SUBTEXT[certificateType] || 'for participating in';
  const formattedDate = issueDate
    ? new Date(issueDate).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })
    : new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' });

  const streamCommands = [
    // Subtle white canvas
    '1 1 1 rg',
    '0 0 842 595 re f',

    // Outer dark navy border (#07152F)
    '0.027 0.082 0.184 RG',
    '6 w',
    '24 24 794 547 re S',

    // Inner cyan accent border (#00D4FF)
    '0.000 0.831 1.000 RG',
    '1.5 w',
    '36 36 770 523 re S',

    // Top navy accent band
    '0.027 0.082 0.184 rg',
    '36 490 770 69 re f',

    // Electric blue accent stripe under header
    '0.086 0.545 1.000 rg',
    '36 484 770 6 re f',

    // Header text in white
    centeredText(clubName.toUpperCase(), 528, 13, { font: 'F2', isBold: true, r: 1, g: 1, b: 1 }),
    centeredText('GOKARAJU RANGARAJU INSTITUTE OF ENGINEERING AND TECHNOLOGY', 506, 9, { font: 'F1', r: 0.72, g: 0.78, b: 0.88 }),

    // Main certificate heading
    centeredText(heading, 425, 22, { font: 'F2', isBold: true, r: 0.027, g: 0.082, b: 0.184 }),

    // Accent divider line
    '0.086 0.545 1.000 RG',
    '2 w',
    '290 408 m 552 408 l S',

    // Presentation line
    centeredText('This is to certify that', 370, 12, { font: 'F1', r: 0.3, g: 0.38, b: 0.48 }),

    // Recipient Name
    centeredText(recipientName, 316, 30, { font: 'F2', isBold: true, r: 0.06, g: 0.15, b: 0.3 }),

    // Underline under recipient name
    '0.72 0.78 0.88 RG',
    '1 w',
    '210 302 m 632 302 l S',

    // Event attribution
    centeredText(subtext, 266, 12, { font: 'F1', r: 0.3, g: 0.38, b: 0.48 }),
    centeredText(eventName, 228, 18, { font: 'F2', isBold: true, r: 0.086, g: 0.545, b: 1.0 }),

    // Issue date line
    centeredText(`Issued on ${formattedDate}`, 186, 11, { font: 'F1', r: 0.35, g: 0.42, b: 0.52 }),

    // Bottom left: Certificate Number
    '0.72 0.78 0.88 RG',
    '0.8 w',
    '86 112 m 300 112 l S',
    leftText(`Certificate No: ${certificateCode}`, 86, 120, 10, { font: 'F2', r: 0.027, g: 0.082, b: 0.184 }),
    leftText('Verify online at the ISTE GRIET Certificate Portal', 86, 94, 8.5, { font: 'F1', r: 0.4, g: 0.46, b: 0.55 }),

    // Bottom right: Authorized Signatory
    '0.72 0.78 0.88 RG',
    '0.8 w',
    '542 112 m 756 112 l S',
    leftText(signatoryName, 542, 120, 11, { font: 'F2', r: 0.027, g: 0.082, b: 0.184 }),
    leftText(signatoryTitle, 542, 94, 8.5, { font: 'F1', r: 0.4, g: 0.46, b: 0.55 }),

    // Bottom footer tagline
    centeredText('LEARN  |  INNOVATE  |  GROW', 54, 9, { font: 'F2', isBold: true, r: 0.086, g: 0.545, b: 1.0 }),
  ].join('\n');

  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 595] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj',
    `6 0 obj\n<< /Length ${streamCommands.length} >>\nstream\n${streamCommands}\nendstream\nendobj`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += `${obj}\n`;
  }

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return new Blob([pdf], { type: 'application/pdf' });
}
