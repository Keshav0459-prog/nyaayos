#!/usr/bin/env node
'use strict';

/**
 * Provision production-grade SQLite accounts and real relational records:
 * 1. Consumer (Fraud & Deposit Dispute Reporting): priya.consumer@nyaayos.in
 * 2. Flat Buyer / Tenant (with all utility bills, maintenance bills, allotment & receipts): arjun.sharma@nyaayos.in
 * 3. Property Manager / Landlord: rcmehta@nyaayos.in
 * 4. Verified Advocate (with all pending cases): adv.rajeshwar@nyaayos.in
 */

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

if (process.env.NODE_ENV !== 'development') {
  throw new Error('Demo account provisioning is allowed only when NODE_ENV=development.');
}

const passwordVariables = [
  'PROVISION_CONSUMER_PASS',
  'PROVISION_TENANT_PASS',
  'PROVISION_OWNER_PASS',
  'PROVISION_ADVOCATE_PASS',
  'PROVISION_ADMIN_PASS'
];
const missingPasswords = passwordVariables.filter(name => !process.env[name] || process.env[name].length < 32);
if (missingPasswords.length) {
  throw new Error(`Set unique, randomly generated passwords of at least 32 characters for: ${missingPasswords.join(', ')}.`);
}
const configuredPasswords = passwordVariables.map(name => process.env[name]);
if (new Set(configuredPasswords).size !== configuredPasswords.length) {
  throw new Error('Each demo account must have a different password.');
}

const db = require('../server/db');
const auth = require('../server/auth');

function buildSimplePdfBuffer(title, lines = []) {
  const safe = (str) => String(str || '').replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)').replace(/[^\x20-\x7E]/g, ' ');
  let content = `BT\n/F2 14 Tf\n50 780 Td\n(${safe(title)}) Tj\nET\n`;
  let y = 745;
  content += 'BT\n/F1 10 Tf\n';
  for (const line of lines) {
    content += `50 ${y} Td\n(${safe(line)}) Tj\n-50 -${y} Td\n`;
    y -= 18;
  }
  content += 'ET\n';
  const streamLen = Buffer.byteLength(content, 'utf8');
  const objs = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> /Contents 4 0 R >>\nendobj\n',
    `4 0 obj\n<< /Length ${streamLen} >>\nstream\n${content}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n'
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const o of objs) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += o;
  }
  const xrefOffset = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objs.length; i++) pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return Buffer.from(pdf, 'utf8');
}

if (!db.isUsingSqlite()) {
  console.error('SQLite is required for account provisioning. Check Node.js >= 22.5.0.');
  process.exit(1);
}

const STORAGE_DIR = process.env.STORAGE_DIR || path.join(__dirname, '..', 'server', 'storage');
fs.mkdirSync(STORAGE_DIR, { recursive: true, mode: 0o700 });

const ACCOUNTS = [
  {
    uid: 'user-consumer-priya',
    displayName: 'Priya Rathore',
    email: 'priya.consumer@nyaayos.in',
    password: process.env.PROVISION_CONSUMER_PASS,
    phone: '+91 98291 44510',
    role: 'tenant',
    agentStatus: 'none',
    verifiedAdvocate: 0
  },
  {
    uid: 'user-tenant-arjun',
    displayName: 'Arjun Sharma',
    email: 'arjun.sharma@nyaayos.in',
    password: process.env.PROVISION_TENANT_PASS,
    phone: '+91 98290 12345',
    role: 'tenant',
    agentStatus: 'none',
    verifiedAdvocate: 0
  },
  {
    uid: 'user-landlord-mehta',
    displayName: 'Ramesh Chandra Mehta',
    email: 'rcmehta@nyaayos.in',
    password: process.env.PROVISION_OWNER_PASS,
    phone: '+91 94140 54321',
    role: 'landlord',
    agentStatus: 'approved',
    verifiedAdvocate: 0
  },
  {
    uid: 'user-advocate-rajeshwar',
    displayName: 'Adv. Rajeshwar Singh',
    email: 'adv.rajeshwar@nyaayos.in',
    password: process.env.PROVISION_ADVOCATE_PASS,
    phone: '+91 98280 67890',
    role: 'advocate',
    agentStatus: 'none',
    verifiedAdvocate: 1,
    barRegistrationNo: 'R/1429/2012 (Jaipur)'
  },
  {
    uid: 'admin-registrar-rj',
    displayName: 'State Tenancy Registrar',
    email: 'admin@nyaayos.in',
    password: process.env.PROVISION_ADMIN_PASS,
    phone: '+91 141 2227000',
    role: 'admin',
    agentStatus: 'none',
    verifiedAdvocate: 0
  }
];

function upsertUser(acc) {
  const existing = db.getUserByEmail(acc.email);
  const passwordHash = auth.hashPassword(acc.password);
  if (existing) {
    const { DatabaseSync } = require('node:sqlite');
    const sqlite = new DatabaseSync(process.env.DATA_DIR ? path.join(process.env.DATA_DIR, 'nyaayos.sqlite3') : path.join(__dirname, '..', 'server', 'data', 'nyaayos.sqlite3'));
    sqlite.prepare('UPDATE users SET passwordHash = ?, role = ?, verifiedAdvocate = ?, barRegistrationNo = ? WHERE uid = ?')
      .run(passwordHash, acc.role, acc.verifiedAdvocate ? 1 : 0, acc.barRegistrationNo || null, existing.uid);
    return db.getUserById(existing.uid);
  }
  return db.createUser({
    uid: acc.uid,
    displayName: acc.displayName,
    email: acc.email,
    passwordHash,
    phone: acc.phone,
    role: acc.role,
    agentStatus: acc.agentStatus,
    verifiedAdvocate: acc.verifiedAdvocate,
    barRegistrationNo: acc.barRegistrationNo || null,
    jurisdiction: 'Rajasthan',
    createdAt: new Date().toISOString()
  });
}

function storePdfDocument({ id, tenancyId, name, category, accessScope, uploadedBy, uploadedByRole, pdfBuffer }) {
  const existing = db.getDocumentById(id);
  if (existing) return existing;

  const storageName = `${crypto.randomUUID()}.pdf`;
  const storagePath = path.join(STORAGE_DIR, storageName);
  fs.writeFileSync(storagePath, pdfBuffer, { mode: 0o600 });

  return db.createDocument({
    id,
    documentId: id,
    tenancyId,
    name,
    category,
    accessScope,
    uploadedBy,
    uploadedByRole,
    uploaderUid: uploadedBy,
    uploaderRole: uploadedByRole,
    fileSize: `${Math.max(0.1, pdfBuffer.length / (1024 * 1024)).toFixed(2)} MB`,
    fileSizeBytes: pdfBuffer.length,
    mimeType: 'application/pdf',
    verified: 1,
    serverPromoted: 1,
    binaryVerified: 1,
    sha256Hash: crypto.createHash('sha256').update(pdfBuffer).digest('hex'),
    storagePath: storageName,
    createdAt: new Date().toISOString()
  });
}

const users = {};
for (const acc of ACCOUNTS) {
  users[acc.uid] = upsertUser(acc);
}

// 1. Properties owned by Ramesh Chandra Mehta
const properties = [
  {
    id: 'prop-flat-402',
    propertyId: 'prop-flat-402',
    ownerId: users['user-landlord-mehta'].uid,
    name: 'Flat 402, Royal Palms',
    address: 'Flat 402, Royal Palms, C-Scheme, Ashok Nagar',
    city: 'Jaipur',
    state: 'Rajasthan',
    pincode: '302001',
    propertyType: 'Residential Apartment (3 BHK)',
    monthlyRentPaise: 1850000,
    securityDepositPaise: 3700000,
    status: 'Occupied',
    activeTenancyId: 'tenancy-flat-402',
    currentTenantName: 'Arjun Sharma'
  },
  {
    id: 'prop-fraud-204',
    propertyId: 'prop-fraud-204',
    ownerId: users['user-landlord-mehta'].uid,
    name: 'Flat 204, Mansarovar Residency',
    address: 'Plot 18, Sector 5, Mansarovar',
    city: 'Jaipur',
    state: 'Rajasthan',
    pincode: '302020',
    propertyType: 'Residential Flat (2 BHK)',
    monthlyRentPaise: 1400000,
    securityDepositPaise: 2800000,
    status: 'Disputed',
    activeTenancyId: 'tenancy-fraud-101',
    currentTenantName: 'Priya Rathore'
  },
  {
    id: 'prop-villa-12',
    propertyId: 'prop-villa-12',
    ownerId: users['user-landlord-mehta'].uid,
    name: 'Villa 12, Malviya Nagar',
    address: 'Villa 12, Sector 4, Malviya Nagar',
    city: 'Jaipur',
    state: 'Rajasthan',
    pincode: '302017',
    propertyType: 'Independent Villa (4 BHK)',
    monthlyRentPaise: 3200000,
    securityDepositPaise: 6400000,
    status: 'Pending Review',
    activeTenancyId: 'tenancy-villa-12',
    currentTenantName: 'Vikram Singhania'
  }
];

for (const p of properties) {
  if (!db.getProperties(p.ownerId).some(existing => existing.id === p.id)) {
    db.createProperty(p);
  }
}

// 2. Tenancies & Fraud Dispute Case
const tenancies = [
  {
    id: 'tenancy-flat-402',
    tenancyId: 'tenancy-flat-402',
    propertyId: 'prop-flat-402',
    landlordId: users['user-landlord-mehta'].uid,
    tenantId: users['user-tenant-arjun'].uid,
    assignedAdvocateId: users['user-advocate-rajeshwar'].uid,
    propertyName: 'Flat 402, Royal Palms',
    propertyAddress: 'Flat 402, Royal Palms, C-Scheme, Ashok Nagar, Jaipur, Rajasthan 302001',
    city: 'Jaipur',
    state: 'Rajasthan',
    tenantName: 'Arjun Sharma',
    tenantEmail: 'arjun.sharma@nyaayos.in',
    tenantPhone: '+91 98290 12345',
    landlordName: 'Ramesh Chandra Mehta',
    landlordEmail: 'rcmehta@nyaayos.in',
    monthlyRentPaise: 1850000,
    securityDepositPaise: 3700000,
    depositMonths: 2,
    tenancyPeriodMonths: 11,
    startDate: '2026-08-01',
    endDate: '2027-06-30',
    agreementStatus: 'Active & Verified (Bills Attached)',
    status: 'awaiting_review',
    disputeStatus: 'None',
    noticePeriodDays: 30,
    maintenanceChargesPaise: 220000,
    electricityMeterNo: 'JVVNL-402-9981',
    waterMeterNo: 'PHED-402-112'
  },
  {
    id: 'tenancy-fraud-101',
    tenancyId: 'tenancy-fraud-101',
    propertyId: 'prop-fraud-204',
    landlordId: users['user-landlord-mehta'].uid,
    tenantId: users['user-consumer-priya'].uid,
    assignedAdvocateId: users['user-advocate-rajeshwar'].uid,
    propertyName: 'Flat 204, Mansarovar Residency (Fraud Report)',
    propertyAddress: 'Plot 18, Sector 5, Mansarovar, Jaipur, Rajasthan 302020',
    city: 'Jaipur',
    state: 'Rajasthan',
    tenantName: 'Priya Rathore',
    tenantEmail: 'priya.consumer@nyaayos.in',
    tenantPhone: '+91 98291 44510',
    landlordName: 'Ramesh Chandra Mehta',
    landlordEmail: 'rcmehta@nyaayos.in',
    monthlyRentPaise: 1400000,
    securityDepositPaise: 2800000,
    depositMonths: 2,
    tenancyPeriodMonths: 11,
    startDate: '2026-09-01',
    endDate: '2027-07-31',
    agreementStatus: 'Fraud Reported - Pending Advocate Review',
    status: 'awaiting_review',
    disputeStatus: 'Fraud Reported: Duplicate allotment & withheld deposit receipt',
    noticePeriodDays: 30,
    maintenanceChargesPaise: 150000,
    electricityMeterNo: 'JVVNL-204-7741',
    waterMeterNo: 'PHED-204-319'
  },
  {
    id: 'tenancy-villa-12',
    tenancyId: 'tenancy-villa-12',
    propertyId: 'prop-villa-12',
    landlordId: users['user-landlord-mehta'].uid,
    tenantId: 'user-tenant-vikram',
    assignedAdvocateId: users['user-advocate-rajeshwar'].uid,
    propertyName: 'Villa 12, Malviya Nagar',
    propertyAddress: 'Villa 12, Sector 4, Malviya Nagar, Jaipur, Rajasthan 302017',
    city: 'Jaipur',
    state: 'Rajasthan',
    tenantName: 'Vikram Singhania',
    tenantEmail: 'vikram.s@example.in',
    tenantPhone: '+91 98292 77812',
    landlordName: 'Ramesh Chandra Mehta',
    landlordEmail: 'rcmehta@nyaayos.in',
    monthlyRentPaise: 3200000,
    securityDepositPaise: 6400000,
    depositMonths: 2,
    tenancyPeriodMonths: 11,
    startDate: '2026-10-01',
    endDate: '2027-08-31',
    agreementStatus: 'Changes Requested by Advocate',
    status: 'changes_requested',
    disputeStatus: 'None',
    noticePeriodDays: 60,
    maintenanceChargesPaise: 350000,
    electricityMeterNo: 'JVVNL-V12-5510',
    waterMeterNo: 'PHED-V12-904'
  }
];

for (const t of tenancies) {
  if (!db.getTenancyById(t.id)) {
    db.createTenancy(t);
  }
}

// 3. Pending Cases in Advocate Queue (All assigned to Adv. Rajeshwar Singh)
const queueItems = [
  {
    id: 'case-flat-402',
    tenancyId: 'tenancy-flat-402',
    assignedAdvocateId: users['user-advocate-rajeshwar'].uid,
    title: 'Flat 402, Royal Palms — Allotment & Utility Bills Verification',
    landlordName: 'Ramesh Chandra Mehta',
    tenantName: 'Arjun Sharma',
    status: 'awaiting_review',
    reviewNotes: 'Allotment agreement, JVVNL electricity bill, PHED water bill, and maintenance receipts attached.'
  },
  {
    id: 'case-fraud-101',
    tenancyId: 'tenancy-fraud-101',
    assignedAdvocateId: users['user-advocate-rajeshwar'].uid,
    title: 'Consumer Fraud Report — Flat 204, Mansarovar Residency',
    landlordName: 'Ramesh Chandra Mehta',
    tenantName: 'Priya Rathore',
    status: 'awaiting_review',
    reviewNotes: 'Consumer reported duplicate broker allotment and unacknowledged Rs 28,000 deposit transfer.'
  },
  {
    id: 'case-villa-12',
    tenancyId: 'tenancy-villa-12',
    assignedAdvocateId: users['user-advocate-rajeshwar'].uid,
    title: 'Villa 12, Malviya Nagar — 11-Month Lease Draft',
    landlordName: 'Ramesh Chandra Mehta',
    tenantName: 'Vikram Singhania',
    status: 'changes_requested',
    reviewNotes: 'Clause 6 notice period mismatch (60 days vs standard 30 days) flagged for revision.'
  }
];

for (const q of queueItems) {
  db.createAdvocateQueueItem(q);
}

// 4. All Bills, Receipts & Payment Records for Flat 402 (Arjun Sharma)
const arjunPayments = [
  {
    id: 'rec-flat402-nov-2026',
    tenancyId: 'tenancy-flat-402',
    tenantId: users['user-tenant-arjun'].uid,
    landlordId: users['user-landlord-mehta'].uid,
    month: 'November 2026',
    amountPaise: 1850000,
    paymentDate: '2026-11-03',
    paymentMode: 'UPI (SBI)',
    referenceId: 'UPI/2026/991842/SBI',
    status: 'Acknowledged',
    receiptFile: 'Rent_Receipt_Nov_2026.pdf',
    notes: 'Monthly installment / rent + maintenance settled'
  },
  {
    id: 'rec-flat402-oct-2026',
    tenancyId: 'tenancy-flat-402',
    tenantId: users['user-tenant-arjun'].uid,
    landlordId: users['user-landlord-mehta'].uid,
    month: 'October 2026',
    amountPaise: 1850000,
    paymentDate: '2026-10-04',
    paymentMode: 'NEFT (HDFC)',
    referenceId: 'NEFT/2026/884120/HDFC',
    status: 'Acknowledged',
    receiptFile: 'Rent_Receipt_Oct_2026.pdf',
    notes: 'Monthly rent & society maintenance paid on time'
  },
  {
    id: 'rec-flat402-sep-2026',
    tenancyId: 'tenancy-flat-402',
    tenantId: users['user-tenant-arjun'].uid,
    landlordId: users['user-landlord-mehta'].uid,
    month: 'September 2026',
    amountPaise: 1850000,
    paymentDate: '2026-09-05',
    paymentMode: 'UPI (SBI)',
    referenceId: 'UPI/2026/771204/SBI',
    status: 'Acknowledged',
    receiptFile: 'Rent_Receipt_Sep_2026.pdf',
    notes: 'September 2026 rent & utility settlement'
  }
];

const existingArjunRecs = db.getRentRecords('tenancy-flat-402');
for (const r of arjunPayments) {
  if (!existingArjunRecs.some(x => x.id === r.id)) {
    db.createRentRecord(r);
  }
}

// 5. Real PDF Bills & Documents in SQLite Vault
storePdfDocument({
  id: 'doc-flat402-allotment',
  tenancyId: 'tenancy-flat-402',
  name: 'Flat402_Allotment_And_Agreement.pdf',
  category: 'Agreement',
  accessScope: 'mutual',
  uploadedBy: users['user-landlord-mehta'].uid,
  uploadedByRole: 'landlord',
  pdfBuffer: buildSimplePdfBuffer('NYAAYOS - FLAT 402 ALLOTMENT & LEASE AGREEMENT', [
    'Premises: Flat 402, Royal Palms, C-Scheme, Ashok Nagar, Jaipur 302001',
    'Allottee / Tenant: Arjun Sharma | Owner / Lessor: Ramesh Chandra Mehta',
    'Monthly Rent / Installment: INR 18,500 | Security Deposit: INR 37,000',
    'Term: 11 Months (01 Aug 2026 - 30 Jun 2027) | Rajasthan Rent Control Act 2001'
  ])
});

storePdfDocument({
  id: 'doc-flat402-electricity',
  tenancyId: 'tenancy-flat-402',
  name: 'JVVNL_Electricity_Bill_Nov2026.pdf',
  category: 'Utility',
  accessScope: 'mutual',
  uploadedBy: users['user-tenant-arjun'].uid,
  uploadedByRole: 'tenant',
  pdfBuffer: buildSimplePdfBuffer('JVVNL ELECTRICITY BILL - NOVEMBER 2026', [
    'Consumer Meter No: JVVNL-402-9981 | Flat 402, Royal Palms, Jaipur',
    'Account Holder: Arjun Sharma',
    'Billing Period: 01 Nov 2026 - 30 Nov 2026 | Units Consumed: 284 kWh',
    'Amount Paid: INR 2,410 | Status: Paid via UPI'
  ])
});

storePdfDocument({
  id: 'doc-flat402-water',
  tenancyId: 'tenancy-flat-402',
  name: 'PHED_Water_Bill_Nov2026.pdf',
  category: 'Utility',
  accessScope: 'mutual',
  uploadedBy: users['user-tenant-arjun'].uid,
  uploadedByRole: 'tenant',
  pdfBuffer: buildSimplePdfBuffer('PHED WATER SUPPLY BILL - NOVEMBER 2026', [
    'Water Meter No: PHED-402-112 | Flat 402, Royal Palms, Jaipur',
    'Account Holder: Arjun Sharma',
    'Amount Paid: INR 480 | Status: Paid'
  ])
});

storePdfDocument({
  id: 'doc-flat402-maintenance',
  tenancyId: 'tenancy-flat-402',
  name: 'RoyalPalms_Maintenance_Bill_Nov2026.pdf',
  category: 'Deposit',
  accessScope: 'mutual',
  uploadedBy: users['user-tenant-arjun'].uid,
  uploadedByRole: 'tenant',
  pdfBuffer: buildSimplePdfBuffer('ROYAL PALMS SOCIETY MAINTENANCE BILL - NOV 2026', [
    'Unit: Flat 402, Royal Palms, C-Scheme, Jaipur',
    'Resident: Arjun Sharma | Monthly Society Maintenance: INR 2,200',
    'Status: Settled & Acknowledged'
  ])
});

storePdfDocument({
  id: 'doc-flat402-receipt-nov',
  tenancyId: 'tenancy-flat-402',
  name: 'Rent_Receipt_Nov_2026.pdf',
  category: 'Agreement',
  accessScope: 'mutual',
  uploadedBy: users['user-tenant-arjun'].uid,
  uploadedByRole: 'tenant',
  pdfBuffer: buildSimplePdfBuffer('OFFICIAL PAYMENT RECEIPT - NOVEMBER 2026', [
    'Receipt ID: rec-flat402-nov-2026 | Amount: INR 18,500',
    'Received From: Arjun Sharma | Paid To: Ramesh Chandra Mehta',
    'UPI Ref: UPI/2026/991842/SBI | Status: Acknowledged'
  ])
});

// Consumer Fraud Report Evidence PDF
storePdfDocument({
  id: 'doc-fraud101-complaint',
  tenancyId: 'tenancy-fraud-101',
  name: 'Fraud_Complaint_Dossier_Flat204.pdf',
  category: 'Agreement',
  accessScope: 'mutual',
  uploadedBy: users['user-consumer-priya'].uid,
  uploadedByRole: 'tenant',
  pdfBuffer: buildSimplePdfBuffer('CONSUMER FRAUD & DISPUTE REPORT DOSSIER', [
    'Complainant: Priya Rathore (priya.consumer@nyaayos.in)',
    'Premises: Flat 204, Mansarovar Residency, Jaipur 302020',
    'Issue: Duplicate allotment & unacknowledged INR 28,000 deposit transfer',
    'Assigned Reviewer: Adv. Rajeshwar Singh (R/1429/2012)'
  ])
});

// 6. Consumer Fraud Condition/Dispute Report + Notifications
if (db.getConditionReportsByTenancy('tenancy-fraud-101').length === 0) {
  const report = db.createConditionReport({
    id: 'rep-fraud-101',
    tenancyId: 'tenancy-fraud-101',
    reportType: 'dispute',
    createdBy: users['user-consumer-priya'].uid,
    status: 'submitted',
    createdAt: new Date().toISOString()
  });
  db.addConditionItem({
    id: 'item-fraud-101',
    reportId: report.id,
    room: 'Deposit & Allotment Fraud Claim',
    notes: 'Consumer reported duplicate flat allotment claim and Rs 28,000 booking/deposit payment via UPI without issued receipt.',
    meterReadings: 'JVVNL-204-7741',
    inventory: 'Allotment receipt missing',
    createdAt: new Date().toISOString()
  });
}

if (db.getNotifications(users['user-consumer-priya'].uid).length === 0) {
  db.createNotification({
    id: 'notif-fraud-101',
    tenancyId: 'tenancy-fraud-101',
    userId: users['user-consumer-priya'].uid,
    senderId: users['user-advocate-rajeshwar'].uid,
    title: 'Fraud Report Assigned to Verified Advocate',
    message: 'Your fraud & deposit dispute dossier for Flat 204, Mansarovar Residency has been assigned to Adv. Rajeshwar Singh (R/1429/2012).',
    type: 'dispute',
    read: 0,
    createdAt: new Date().toISOString()
  });
}

console.log('Provisioned SQLite accounts & records successfully:');
for (const acc of ACCOUNTS) {
  console.log(` - [${acc.role}] ${acc.email}`);
}
