/**
 * NyaayOS demonstration PDF preview generator
 * Zero-dependency, pure Node.js valid PDF 1.4 compiler.
 * Generates sample A4 previews for Rajasthan tenancy workflows:
 * 1. Residential Tenancy Agreements (11-Month Leases under Act 2001)
 * 2. Sample rent receipt previews (not proof of payment or tax eligibility)
 * 3. Security Deposit Mutual Acknowledgment Slips
 * 4. Rajasthan Police Tenancy Verification Reports
 * 5. Move-in Condition & Inventory Checklists
 */

const crypto = require('crypto');

// Standard A4 dimensions in points (72 points/inch)
const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const MARGIN_X = 45;

/**
 * Escapes text for PDF string literals: (text)
 */
function escapePdfText(str) {
  if (!str) return '';
  return String(str)
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, ' '); // Clean ASCII/Latin-1
}

/**
 * Low-level PDF Document Assembler
 */
class PdfDocumentBuilder {
  constructor(metadata = {}) {
    this.metadata = metadata;
    this.pages = []; // Each page has a stream of PDF graphics & text operators
    this.currentPage = null;
  }

  addPage() {
    this.currentPage = {
      content: ''
    };
    this.pages.push(this.currentPage);
    return this;
  }

  // Graphics state helpers
  setFillColor(r, g, b) {
    this.currentPage.content += `${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg\n`;
    return this;
  }

  setStrokeColor(r, g, b) {
    this.currentPage.content += `${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} RG\n`;
    return this;
  }

  setLineWidth(w) {
    this.currentPage.content += `${w} w\n`;
    return this;
  }

  drawRect(x, y, w, h, fill = false, stroke = true) {
    this.currentPage.content += `${x} ${y} ${w} ${h} re ${fill && stroke ? 'B' : fill ? 'f' : 'S'}\n`;
    return this;
  }

  drawLine(x1, y1, x2, y2) {
    this.currentPage.content += `${x1} ${y1} m ${x2} ${y2} l S\n`;
    return this;
  }

  // Text helpers (Fonts: /F1 = Helvetica, /F2 = Helvetica-Bold, /F3 = Times-Roman, /F4 = Times-Bold)
  drawText(text, x, y, options = {}) {
    const font = options.font || '/F1';
    const size = options.size || 10;
    const escaped = escapePdfText(text);

    this.currentPage.content += `BT\n${font} ${size} Tf\n${x} ${y} Td\n(${escaped}) Tj\nET\n`;
    return this;
  }

  drawRightAlignedText(text, rightX, y, options = {}) {
    const font = options.font || '/F1';
    const size = options.size || 10;
    const isBold = font.includes('Bold') || font === '/F2' || font === '/F4';
    // Approximation for Helvetica char widths
    const charWidth = isBold ? size * 0.58 : size * 0.52;
    const estimatedWidth = String(text).length * charWidth;
    const x = Math.max(MARGIN_X, rightX - estimatedWidth);

    return this.drawText(text, x, y, options);
  }

  drawCenteredText(text, y, options = {}) {
    const font = options.font || '/F1';
    const size = options.size || 10;
    const isBold = font.includes('Bold') || font === '/F2' || font === '/F4';
    const charWidth = isBold ? size * 0.58 : size * 0.52;
    const estimatedWidth = String(text).length * charWidth;
    const x = Math.max(MARGIN_X, (PAGE_WIDTH - estimatedWidth) / 2);

    return this.drawText(text, x, y, options);
  }

  // Compile full PDF buffer
  toBuffer() {
    if (this.pages.length === 0) this.addPage();

    const objects = [];
    const objOffsets = [];

    // Header
    let pdf = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';

    function addObject(content) {
      objOffsets.push(Buffer.byteLength(pdf, 'utf8'));
      const objIndex = objects.length + 1;
      const str = `${objIndex} 0 obj\n${content}\nendobj\n`;
      pdf += str;
      objects.push(str);
      return objIndex;
    }

    // 1. Catalog
    // 2. Pages
    // Page objects will start at 3
    const totalPages = this.pages.length;
    const pageObjIndices = [];

    // Pre-calculate page object indexes
    // Each page needs 1 page object + 1 content stream object
    // Font objects will be at the end

    let nextObj = 3;
    for (let i = 0; i < totalPages; i++) {
      pageObjIndices.push({
        pageIdx: nextObj,
        contentIdx: nextObj + 1
      });
      nextObj += 2;
    }

    const f1Idx = nextObj++;
    const f2Idx = nextObj++;
    const f3Idx = nextObj++;
    const f4Idx = nextObj++;
    const infoIdx = nextObj;

    // 1. Catalog
    addObject(`<< /Type /Catalog /Pages 2 0 R >>`);

    // 2. Pages tree
    const kidsStr = pageObjIndices.map(p => `${p.pageIdx} 0 R`).join(' ');
    addObject(`<< /Type /Pages /Kids [${kidsStr}] /Count ${totalPages} >>`);

    // Create Page & Content Stream objects
    for (let i = 0; i < totalPages; i++) {
      const pageInfo = pageObjIndices[i];
      const pageData = this.pages[i];
      const streamLen = Buffer.byteLength(pageData.content, 'utf8');

      // Page object
      addObject(
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] ` +
        `/Resources << /Font << /F1 ${f1Idx} 0 R /F2 ${f2Idx} 0 R /F3 ${f3Idx} 0 R /F4 ${f4Idx} 0 R >> >> ` +
        `/Contents ${pageInfo.contentIdx} 0 R >>`
      );

      // Content stream object
      addObject(`<< /Length ${streamLen} >>\nstream\n${pageData.content}\nendstream`);
    }

    // Font definitions (Standard Type 1 fonts universally supported in all PDF viewers)
    addObject(`<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>`);
    addObject(`<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>`);
    addObject(`<< /Type /Font /Subtype /Type1 /BaseFont /Times-Roman /Encoding /WinAnsiEncoding >>`);
    addObject(`<< /Type /Font /Subtype /Type1 /BaseFont /Times-Bold /Encoding /WinAnsiEncoding >>`);

    // Document Information Dictionary
    const title = escapePdfText(this.metadata.title || 'NyaayOS Legal Document');
    const author = escapePdfText(this.metadata.author || 'NyaayOS Rajasthan Tenancy Registry');
    const subject = escapePdfText(this.metadata.subject || 'Tenancy Documentation under Rajasthan Rent Control Act 2001');

    addObject(
      `<< /Title (${title}) /Author (${author}) /Subject (${subject}) ` +
      `/Creator (NyaayOS Demo Preview Generator) /CreationDate (D:${new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14)}Z) >>`
    );

    // Cross-Reference Table (xref)
    const xrefOffset = Buffer.byteLength(pdf, 'utf8');
    const totalObjsCount = objects.length + 1;

    pdf += `xref\n0 ${totalObjsCount}\n`;
    pdf += '0000000000 65535 f \n';
    for (let i = 0; i < objects.length; i++) {
      pdf += `${String(objOffsets[i]).padStart(10, '0')} 00000 n \n`;
    }

    // Trailer
    pdf += `trailer\n<< /Size ${totalObjsCount} /Root 1 0 R /Info ${infoIdx} 0 R >>\n`;
    pdf += `startxref\n${xrefOffset}\n%%EOF`;

    return Buffer.from(pdf, 'utf8');
  }
}

/**
 * Standard Header for NyaayOS Rajasthan Documents
 */
function drawDocumentHeader(doc, title, subtitle, documentNumber) {
  // Top brand band (Deep Navy: #1B365D -> rgb(0.106, 0.212, 0.365))
  doc.setFillColor(0.106, 0.212, 0.365)
     .drawRect(MARGIN_X, 785, PAGE_WIDTH - 2 * MARGIN_X, 36, true, false);

  doc.setFillColor(1, 1, 1)
     .drawText('NYAAYOS DEMO TEMPLATE • NOT AN OFFICIAL RECORD', MARGIN_X + 14, 804, { font: '/F2', size: 8.5 })
     .drawRightAlignedText('UNVERIFIED SAMPLE', PAGE_WIDTH - MARGIN_X - 14, 804, { font: '/F2', size: 8 });

  // Document Title & Reference
  doc.setFillColor(0.15, 0.15, 0.15)
     .drawText(title, MARGIN_X, 755, { font: '/F2', size: 16 });

  doc.setFillColor(0.35, 0.35, 0.35)
     .drawText(subtitle, MARGIN_X, 740, { font: '/F1', size: 9 });

  if (documentNumber) {
    doc.setFillColor(0.2, 0.4, 0.2)
       .drawRightAlignedText(`DOC REF: ${documentNumber}`, PAGE_WIDTH - MARGIN_X, 755, { font: '/F2', size: 9 });
    doc.setFillColor(0.4, 0.4, 0.4)
       .drawRightAlignedText(`DATE: ${new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}`, PAGE_WIDTH - MARGIN_X, 740, { font: '/F1', size: 8 });
  }

  // Divider
  doc.setStrokeColor(0.8, 0.8, 0.8)
     .setLineWidth(0.8)
     .drawLine(MARGIN_X, 730, PAGE_WIDTH - MARGIN_X, 730);
}

/**
 * Standard Footer for NyaayOS Rajasthan Documents
 */
function drawDocumentFooter(doc, pageNumber = 1, totalPages = 1) {
  doc.setStrokeColor(0.85, 0.85, 0.85)
     .setLineWidth(0.5)
     .drawLine(MARGIN_X, 45, PAGE_WIDTH - MARGIN_X, 45);

  doc.setFillColor(0.5, 0.5, 0.5)
     .drawText('Demo preview • Not issued, reviewed, or verified by a government body or advocate', MARGIN_X, 32, { font: '/F1', size: 7 })
     .drawRightAlignedText(`Page ${pageNumber} of ${totalPages}`, PAGE_WIDTH - MARGIN_X, 32, { font: '/F1', size: 7 });
  doc.drawText('This is general information, not legal advice. Documents are reviewed by an enrolled advocate.', MARGIN_X, 19, { font: '/F1', size: 6.5 });
}

/**
 * 1. Generate Tenancy Agreement PDF
 */
function generateTenancyAgreement(data = {}) {
  const doc = new PdfDocumentBuilder({
    title: 'Tenancy Agreement - Flat 402, Royal Palms',
    subject: '11-Month Residential Tenancy Draft under Rajasthan Rent Control Act 2001'
  });

  const premises = data.propertyName || 'Flat 402, Royal Palms, C-Scheme, Ashok Nagar, Jaipur, Rajasthan 302001';
  const landlord = data.landlordName || 'Ramesh Chandra Mehta';
  const tenant = data.tenantName || 'Arjun Sharma';
  const rent = Number(data.monthlyRent || 18500).toLocaleString('en-IN');
  const deposit = Number(data.securityDeposit || 18500).toLocaleString('en-IN');
  const docRef = data.tenancyId || 'NY-RJ-2024-402';

  // PAGE 1: Parties, Demised Premises & Core Clauses
  doc.addPage();
  drawDocumentHeader(doc, 'RESIDENTIAL LEASE AGREEMENT', 'Under Section 22 of the Rajasthan Rent Control Act, 2001 (11 Months Term)', docRef);

  let y = 710;

  // Overview Callout Box
  doc.setFillColor(0.97, 0.98, 1.0)
     .setStrokeColor(0.82, 0.88, 0.95)
     .setLineWidth(1)
     .drawRect(MARGIN_X, y - 55, PAGE_WIDTH - 2 * MARGIN_X, 60, true, true);

  doc.setFillColor(0.12, 0.25, 0.45)
     .drawText('THIS RESIDENTIAL LEASE AGREEMENT is executed at Jaipur, State of Rajasthan, between:', MARGIN_X + 12, y - 16, { font: '/F2', size: 9 });
  doc.setFillColor(0.2, 0.2, 0.2)
     .drawText(`1. LESSOR (Owner): ${landlord}, Resident of Jaipur, Rajasthan (hereinafter called "The Landlord").`, MARGIN_X + 12, y - 32, { font: '/F1', size: 8.5 })
     .drawText(`2. LESSEE (Tenant): ${tenant}, Resident of Jaipur, Rajasthan (hereinafter called "The Tenant").`, MARGIN_X + 12, y - 46, { font: '/F1', size: 8.5 });

  y -= 80;

  // Two-column Property & Financial Summary Table
  doc.setFillColor(0.95, 0.95, 0.95)
     .drawRect(MARGIN_X, y - 50, PAGE_WIDTH - 2 * MARGIN_X, 50, true, false);

  doc.setFillColor(0.2, 0.2, 0.2)
     .drawText('Demised Premises:', MARGIN_X + 10, y - 14, { font: '/F2', size: 8.5 })
     .drawText(premises, MARGIN_X + 10, y - 26, { font: '/F1', size: 8 })
     .drawText('Tenancy Term: 11 Months (01 Aug 2024 to 30 Jun 2025)', MARGIN_X + 10, y - 40, { font: '/F1', size: 8 });

  doc.drawRightAlignedText(`Agreed Monthly Rent: INR ${rent}/-`, PAGE_WIDTH - MARGIN_X - 10, y - 14, { font: '/F2', size: 9 })
     .drawRightAlignedText(`Security Deposit (Record): INR ${deposit}/-`, PAGE_WIDTH - MARGIN_X - 10, y - 28, { font: '/F1', size: 8.5 })
     .drawRightAlignedText('Payment Due: 5th of every month', PAGE_WIDTH - MARGIN_X - 10, y - 40, { font: '/F1', size: 8 });

  y -= 75;

  // Numbered Legal Clauses
  const clauses = [
    { num: '1. DEMISED PREMISES', text: 'The Lessor leases and the Lessee accepts the residential premises described above for sole private family residential occupancy and for no commercial purposes.' },
    { num: '2. TENANCY DURATION', text: 'The term of this tenancy is fixed for exactly eleven (11) consecutive calendar months. At the conclusion of this term, the lease automatically expires unless extended by mutual written addendum.' },
    { num: '3. MONTHLY RENT & PAYMENT', text: `The Lessee agrees to pay the Lessor INR ${rent}/- per month, payable in advance on or before the 5th day of each calendar month via UPI, NEFT, or direct bank transfer.` },
    { num: '4. SECURITY DEPOSIT (NON-ESCROW)', text: `The Lessee has paid a refundable interest-free security deposit of INR ${deposit}/-. NyaayOS does not escrow or hold these funds; they are tracked as a mutual self-reported covenant.` },
    { num: '5. MAINTENANCE & UTILITIES', text: 'Electricity and piped water consumption charges shall be borne directly by the Lessee according to individual sub-meter readings and state utility bills.' },
    { num: '6. NOTICE PERIOD & VACATION', text: 'Either party may terminate this agreement prior to term expiration by tendering thirty (30) days advance written notice or equivalent rent in lieu thereof.' },
    { num: '7. SECTION 22F INFORMATION (DRAFT)', text: 'Default deposit is one month’s rent unless the agreement says otherwise. Refund within one month after vacating. Deductions only for amounts the tenant actually owes.' }
  ];

  for (const c of clauses) {
    doc.setFillColor(0.12, 0.22, 0.35)
       .drawText(c.num, MARGIN_X, y, { font: '/F2', size: 8.5 });
    y -= 12;

    doc.setFillColor(0.25, 0.25, 0.25)
       .drawText(c.text, MARGIN_X + 10, y, { font: '/F1', size: 8 });
    y -= 18;
  }

  y -= 10;

  // Explicitly mark this sample as unreviewed; do not fabricate an advocate endorsement.
  doc.setFillColor(0.98, 0.98, 0.98)
     .setStrokeColor(0.2, 0.5, 0.3)
     .setLineWidth(1)
     .drawRect(MARGIN_X, y - 60, PAGE_WIDTH - 2 * MARGIN_X, 60, true, true);

  doc.setFillColor(0.1, 0.2, 0.35)
     .drawText('DRAFT PREVIEW — NO ADVOCATE REVIEW HAS BEEN RECORDED', MARGIN_X + 12, y - 16, { font: '/F2', size: 8.5 })
     .drawText('This example is not signed, approved, or suitable as an executed agreement.', MARGIN_X + 12, y - 30, { font: '/F1', size: 8 })
     .drawText('Seek review from an enrolled advocate before relying on a document.', MARGIN_X + 12, y - 44, { font: '/F1', size: 7.5 });

  // Signatures Row
  y -= 85;
  doc.drawLine(MARGIN_X, y, MARGIN_X + 130, y);
  doc.drawText('Signature of Lessor (Owner)', MARGIN_X, y - 12, { font: '/F1', size: 8 });

  doc.drawLine(MARGIN_X + 180, y, MARGIN_X + 310, y);
  doc.drawText('Signature of Lessee (Tenant)', MARGIN_X + 180, y - 12, { font: '/F1', size: 8 });

  doc.drawLine(PAGE_WIDTH - MARGIN_X - 130, y, PAGE_WIDTH - MARGIN_X, y);
  doc.drawRightAlignedText('Advocate Seal & Stamp', PAGE_WIDTH - MARGIN_X, y - 12, { font: '/F2', size: 8 });

  drawDocumentFooter(doc, 1, 1);
  return doc.toBuffer();
}

/**
 * 2. Generate Sample Rent Receipt Preview
 */
function generateRentReceipt(data = {}) {
  const doc = new PdfDocumentBuilder({
    title: `Rent Receipt - ${data.period || 'October 2026'}`,
    subject: 'Demo preview only; not proof of payment or tax eligibility'
  });

  const period = data.period || 'October 2026';
  const amount = Number(data.amountPaid || data.amount || 18500);
  const tenant = data.tenantName || 'Arjun Sharma';
  const landlord = data.landlordName || 'Ramesh Chandra Mehta';
  const landlordPan = data.landlordPan || 'Not collected in this demo';
  const mode = data.mode || 'UPI (State Bank of India)';
  const reference = data.reference || 'UPI/2026/894719';
  const datePaid = data.datePaid || '03 Oct 2026';
  const receiptNo = data.id || `REC-JPR-${period.toUpperCase().replace(/\s+/g, '-')}-402`;
  const receiptHash = data.receiptHash || crypto.createHash('sha256').update(receiptNo + amount + tenant).digest('hex');

  doc.addPage();
  drawDocumentHeader(doc, 'DEMO RENT RECEIPT PREVIEW', 'Self-reported example only; not proof of payment or tax eligibility', receiptNo);

  let y = 710;

  // Receipt Amount Hero Box
  doc.setFillColor(0.96, 0.98, 0.95)
     .setStrokeColor(0.2, 0.55, 0.3)
     .setLineWidth(1.5)
     .drawRect(MARGIN_X, y - 65, PAGE_WIDTH - 2 * MARGIN_X, 70, true, true);

  doc.setFillColor(0.15, 0.45, 0.2)
     .drawText('SAMPLE AMOUNT — PAYMENT NOT VERIFIED', MARGIN_X + 16, y - 18, { font: '/F2', size: 10 });

  doc.setFillColor(0.1, 0.1, 0.1)
     .drawText(`INR ${amount.toLocaleString('en-IN')}/-`, MARGIN_X + 16, y - 42, { font: '/F2', size: 20 });

  doc.setFillColor(0.35, 0.35, 0.35)
     .drawText(`Billing Period: ${period} • Payment Date: ${datePaid}`, MARGIN_X + 16, y - 56, { font: '/F1', size: 8.5 });

  doc.drawRightAlignedText('DEMO ONLY', PAGE_WIDTH - MARGIN_X - 16, y - 18, { font: '/F2', size: 9 })
     .drawRightAlignedText('Status: Not acknowledged', PAGE_WIDTH - MARGIN_X - 16, y - 36, { font: '/F2', size: 8.5 })
     .drawRightAlignedText(`Ref: ${reference}`, PAGE_WIDTH - MARGIN_X - 16, y - 50, { font: '/F1', size: 8 });

  y -= 95;

  // Key Parties & Property Table
  const rows = [
    ['Received From (Tenant):', `${tenant} (Lessee)`],
    ['Paid To (Landlord):', `${landlord} (Lessor)`],
    ['Landlord tax identifier:', `${landlordPan}`],
    ['Rented Premises:', 'Flat 402, Royal Palms, C-Scheme, Ashok Nagar, Jaipur, Rajasthan 302001'],
    ['Payment Channel & Mode:', `${mode}`],
    ['Bank / UPI Reference ID:', `${reference}`],
    ['Payment verification:', 'Not connected to a bank or payment provider']
  ];

  doc.setFillColor(0.98, 0.98, 0.98)
     .setStrokeColor(0.85, 0.85, 0.85)
     .setLineWidth(0.8)
     .drawRect(MARGIN_X, y - (rows.length * 24), PAGE_WIDTH - 2 * MARGIN_X, rows.length * 24, true, true);

  for (let i = 0; i < rows.length; i++) {
    const rowY = y - (i * 24) - 16;
    if (i % 2 === 1) {
      doc.setFillColor(0.94, 0.94, 0.95)
         .drawRect(MARGIN_X, y - (i * 24) - 24, PAGE_WIDTH - 2 * MARGIN_X, 24, true, false);
    }
    doc.setFillColor(0.3, 0.3, 0.3)
       .drawText(rows[i][0], MARGIN_X + 12, rowY, { font: '/F2', size: 8.5 });
    doc.setFillColor(0.1, 0.1, 0.1)
       .drawText(rows[i][1], MARGIN_X + 175, rowY, { font: '/F1', size: 8.5 });
  }

  y -= (rows.length * 24) + 25;

  // Declaration Notice
  doc.setFillColor(0.98, 0.98, 0.98)
     .setStrokeColor(0.85, 0.85, 0.85)
     .setLineWidth(0.8)
     .drawRect(MARGIN_X, y - 45, PAGE_WIDTH - 2 * MARGIN_X, 50, true, true);

  doc.setFillColor(0.2, 0.2, 0.2)
     .drawText('SAMPLE ENTRY — NOT A LANDLORD DECLARATION:', MARGIN_X + 12, y - 14, { font: '/F2', size: 8 })
     .drawText(`Example amount INR ${amount.toLocaleString('en-IN')}/- for ${period}.`, MARGIN_X + 12, y - 27, { font: '/F1', size: 8 })
     .drawText('This preview is not evidence of transfer or receipt of money.', MARGIN_X + 12, y - 39, { font: '/F1', size: 8 });

  y -= 75;

  // Sample checksum only; it does not establish a payment or approval.
  doc.setFillColor(0.96, 0.96, 0.96)
     .setStrokeColor(0.7, 0.7, 0.7)
     .setLineWidth(0.8)
     .drawRect(MARGIN_X, y - 40, 280, 42, true, true);

  doc.setFillColor(0.1, 0.3, 0.1)
     .drawText('SAMPLE CONTENT CHECKSUM (NOT PAYMENT VERIFICATION):', MARGIN_X + 8, y - 14, { font: '/F2', size: 7 })
     .drawText(receiptHash.slice(0, 40), MARGIN_X + 8, y - 26, { font: '/F1', size: 6.8 })
     .drawText(receiptHash.slice(40), MARGIN_X + 8, y - 36, { font: '/F1', size: 6.8 });

  doc.drawRightAlignedText('No signature recorded', PAGE_WIDTH - MARGIN_X, y - 32, { font: '/F1', size: 8 });

  drawDocumentFooter(doc, 1, 1);
  return doc.toBuffer();
}

/**
 * 3. Generate Security Deposit Slip
 */
function generateSecurityDepositReceipt(data = {}) {
  const doc = new PdfDocumentBuilder({
    title: 'Security Deposit Acknowledgment Slip',
    subject: 'Mutual Deposit Acknowledgment under Rajasthan Rent Control Act 2001'
  });

  const tenant = data.tenantName || 'Arjun Sharma';
  const landlord = data.landlordName || 'Ramesh Chandra Mehta';
  const deposit = Number(data.securityDeposit || 18500);
  const docRef = 'DEP-JPR-2024-402';

  doc.addPage();
  drawDocumentHeader(doc, 'SECURITY DEPOSIT RECORD (DEMO)', 'Section 22F information • Sample only • Non-escrow', docRef);

  let y = 710;

  doc.setFillColor(0.97, 0.97, 0.99)
     .setStrokeColor(0.2, 0.3, 0.6)
     .setLineWidth(1)
     .drawRect(MARGIN_X, y - 60, PAGE_WIDTH - 2 * MARGIN_X, 65, true, true);

  doc.setFillColor(0.1, 0.2, 0.5)
     .drawText('MUTUAL SECURITY DEPOSIT RECORD', MARGIN_X + 14, y - 16, { font: '/F2', size: 10 });
  doc.setFillColor(0.1, 0.1, 0.1)
     .drawText(`INR ${deposit.toLocaleString('en-IN')}/- (Sample Agreed Amount)`, MARGIN_X + 14, y - 38, { font: '/F2', size: 18 })
     .drawText('Status: Held directly between Landlord and Tenant (Non-Escrow)', MARGIN_X + 14, y - 52, { font: '/F1', size: 8.5 });

  y -= 85;

  const terms = [
    '1. Non-Escrow Self-Holding: The Landlord acknowledges receiving this interest-free security deposit directly from the Tenant.',
    '2. Purpose: This deposit secures against unpaid utility bills, major structural property damage, or unpaid rental arrears.',
    '3. Normal Wear and Tear: Natural paint aging and reasonable wear & tear are explicitly excluded from deposit deductions.',
    '4. Section 22F information: Default deposit is one month’s rent unless the agreement says otherwise. Refund within one month after vacating.',
    '5. Deductions are only for amounts the tenant actually owes.',
    '5. Joint Exit Inspection: Both parties agree to execute a joint exit inspection checklist prior to any deduction.'
  ];

  doc.setFillColor(0.15, 0.15, 0.15)
     .drawText('TERMS GOVERNING DEPOSIT HOLDING & REFUND:', MARGIN_X, y, { font: '/F2', size: 9 });
  y -= 18;

  for (const t of terms) {
    doc.setFillColor(0.25, 0.25, 0.25)
       .drawText(t, MARGIN_X + 8, y, { font: '/F1', size: 8.5 });
    y -= 22;
  }

  y -= 30;
  doc.drawLine(MARGIN_X, y, MARGIN_X + 150, y);
  doc.drawText(`Lessor: ${landlord}`, MARGIN_X, y - 14, { font: '/F1', size: 8 });

  doc.drawLine(PAGE_WIDTH - MARGIN_X - 150, y, PAGE_WIDTH - MARGIN_X, y);
  doc.drawRightAlignedText(`Lessee: ${tenant}`, PAGE_WIDTH - MARGIN_X, y - 14, { font: '/F1', size: 8 });

  drawDocumentFooter(doc, 1, 1);
  return doc.toBuffer();
}

/**
 * 4. Generate Police Verification Certificate
 */
function generatePoliceVerification(data = {}) {
  const doc = new PdfDocumentBuilder({
    title: 'Tenancy Verification Checklist (Demo Preview)',
    subject: 'Sample checklist only; not an official verification'
  });

  const tenant = data.tenantName || 'Arjun Sharma';
  const landlord = data.landlordName || 'Ramesh Chandra Mehta';
  const premises = 'Flat 402, Royal Palms, C-Scheme, Jaipur';
  const ref = '';

  doc.addPage();
  drawDocumentHeader(doc, 'TENANCY VERIFICATION CHECKLIST (DEMO)', 'Use official Rajasthan Police services for any verification request.', ref);

  let y = 710;

  doc.setFillColor(0.95, 0.98, 0.95)
     .setStrokeColor(0.2, 0.5, 0.3)
     .setLineWidth(1)
     .drawRect(MARGIN_X, y - 45, PAGE_WIDTH - 2 * MARGIN_X, 50, true, true);

  doc.setFillColor(0.1, 0.4, 0.2)
     .drawText('NOT SUBMITTED TO ANY POLICE DEPARTMENT', MARGIN_X + 14, y - 16, { font: '/F2', size: 10 })
     .drawText('This sample is not a verification result or government record.', MARGIN_X + 14, y - 32, { font: '/F1', size: 8.5 });

  y -= 70;

  const fields = [
    ['Tenant Full Name:', `${tenant}`],
    ['Property Owner Name:', `${landlord}`],
    ['Address of Leased Property:', `${premises}, PIN 302001`],
    ['Verification status:', 'Not submitted'],
    ['Identity reference:', 'Not collected in this demo']
  ];

  for (let i = 0; i < fields.length; i++) {
    doc.setFillColor(0.3, 0.3, 0.3)
       .drawText(fields[i][0], MARGIN_X + 10, y - 14, { font: '/F2', size: 8.5 });
    doc.setFillColor(0.1, 0.1, 0.1)
       .drawText(fields[i][1], MARGIN_X + 180, y - 14, { font: '/F1', size: 8.5 });
    y -= 22;
  }

  y -= 40;
  doc.setFillColor(0.95, 0.95, 0.95)
     .drawRect(PAGE_WIDTH - MARGIN_X - 160, y - 50, 160, 50, true, true);
  doc.setFillColor(0.2, 0.4, 0.2)
     .drawText('DEMO ONLY', PAGE_WIDTH - MARGIN_X - 152, y - 16, { font: '/F2', size: 7 })
     .drawText('No official submission or verification', PAGE_WIDTH - MARGIN_X - 152, y - 28, { font: '/F1', size: 7 });

  drawDocumentFooter(doc, 1, 1);
  return doc.toBuffer();
}

/**
 * 5. Generate Move-in Inspection & Inventory Report
 */
function generateInspectionReport(data = {}) {
  const doc = new PdfDocumentBuilder({
    title: 'Move-in Inspection & Inventory Report',
    subject: 'Premises Condition & Baseline Meter Reading Dossier'
  });

  const docRef = 'INSP-JPR-2024-402';

  doc.addPage();
  drawDocumentHeader(doc, 'MOVE-IN INSPECTION & INVENTORY REPORT', 'Baseline Property Condition Record • Flat 402, Royal Palms, Jaipur', docRef);

  let y = 710;

  doc.setFillColor(0.97, 0.97, 0.97)
     .setStrokeColor(0.8, 0.8, 0.8)
     .setLineWidth(0.8)
     .drawRect(MARGIN_X, y - 45, PAGE_WIDTH - 2 * MARGIN_X, 50, true, true);

  doc.setFillColor(0.15, 0.15, 0.15)
     .drawText('BASELINE METER READINGS & KEY HANDOVER RECORD', MARGIN_X + 14, y - 16, { font: '/F2', size: 9.5 })
     .drawText('Electricity Meter (JVVNL): Baseline Reading 4,128.5 kWh (Consumer # JPR/402/8941)', MARGIN_X + 14, y - 30, { font: '/F1', size: 8 })
     .drawText('Water Meter (PHED Jaipur): Baseline Reading 842.1 kL • Keys Handed: 3 Main Door, 2 Bedroom, 1 Mailbox', MARGIN_X + 14, y - 42, { font: '/F1', size: 8 });

  y -= 70;

  const rooms = [
    ['Living Room & Dining', 'Example checklist item. Record the actual room condition during inspection.'],
    ['Master Bedroom', 'Modular wooden wardrobe in clean condition; AC point working; ensuite bathroom fixtures leak-free; geyser operational; window meshes intact.'],
    ['Kitchen & Utility', 'Example checklist item. Record the actual room condition during inspection.'],
    ['Secondary Bedroom & Bath', 'Clean paintwork; switchboards intact; western commode and shower mixer in working order; door latch functional.'],
    ['Balcony Area', 'Safety grill intact; drainage clear; exterior paint in good repair.']
  ];

  doc.setFillColor(0.15, 0.15, 0.15)
     .drawText('ROOM-BY-ROOM PHYSICAL CONDITION INVENTORY:', MARGIN_X, y, { font: '/F2', size: 9 });
  y -= 18;

  for (const r of rooms) {
    doc.setFillColor(0.12, 0.22, 0.35)
       .drawText(r[0], MARGIN_X + 8, y, { font: '/F2', size: 8.5 });
    y -= 12;

    doc.setFillColor(0.3, 0.3, 0.3)
       .drawText(r[1], MARGIN_X + 16, y, { font: '/F1', size: 7.8 });
    y -= 18;
  }

  y -= 25;
  doc.drawLine(MARGIN_X, y, MARGIN_X + 150, y);
  doc.drawText('Inspected & Accepted: Tenant', MARGIN_X, y - 14, { font: '/F1', size: 8 });

  doc.drawLine(PAGE_WIDTH - MARGIN_X - 150, y, PAGE_WIDTH - MARGIN_X, y);
  doc.drawRightAlignedText('Handed Over By: Landlord', PAGE_WIDTH - MARGIN_X, y - 14, { font: '/F1', size: 8 });

  drawDocumentFooter(doc, 1, 1);
  return doc.toBuffer();
}

/**
 * Universal Dispatcher: Generate a demo PDF preview based on document name or category
 */
function generateDocumentBuffer(docRecord = {}) {
  const name = (docRecord.name || '').toLowerCase();
  const cat = (docRecord.category || '').toLowerCase();

  if (name.includes('agreement') || cat.includes('agreement') || cat.includes('lease')) {
    return generateTenancyAgreement(docRecord);
  }
  if (name.includes('receipt') || cat.includes('receipt') || cat.includes('rent')) {
    return generateRentReceipt(docRecord);
  }
  if (name.includes('deposit') || cat.includes('deposit')) {
    return generateSecurityDepositReceipt(docRecord);
  }
  if (name.includes('police') || cat.includes('police') || cat.includes('verification')) {
    return generatePoliceVerification(docRecord);
  }
  if (name.includes('inspection') || name.includes('photo') || cat.includes('inspection')) {
    return generateInspectionReport(docRecord);
  }

  // Fallback to an unverified agreement preview
  return generateTenancyAgreement(docRecord);
}

module.exports = {
  PdfDocumentBuilder,
  generateTenancyAgreement,
  generateRentReceipt,
  generateSecurityDepositReceipt,
  generatePoliceVerification,
  generateInspectionReport,
  generateDocumentBuffer
};

