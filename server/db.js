const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'nyaayos.sqlite3');
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

const minimumNode = [22, 13, 0];
const runningNode = process.versions.node.split('.').map(Number);
if (runningNode[0] < minimumNode[0] || (runningNode[0] === minimumNode[0] && runningNode[1] < minimumNode[1])) {
  throw new Error('NyaayOS requires Node.js 22.13.0 or newer for supported node:sqlite behavior.');
}
if (IS_PRODUCTION && !process.env.DATA_DIR) throw new Error('Production requires an explicit DATA_DIR outside the web root.');
if (!path.isAbsolute(DATA_DIR) && IS_PRODUCTION) throw new Error('Production DATA_DIR must be an absolute private path.');
if (IS_PRODUCTION && process.env.SEED_DEMO === '1') throw new Error('SEED_DEMO is forbidden when NODE_ENV=production.');
fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
try { fs.chmodSync(DATA_DIR, 0o700); } catch { if (IS_PRODUCTION) throw new Error('Unable to restrict production DATA_DIR permissions.'); }

let sqliteDb = null;
let useSqlite = false;

// Attempt native Node.js SQLite (DatabaseSync)
try {
  const { DatabaseSync } = require('node:sqlite');
  sqliteDb = new DatabaseSync(DB_FILE);
  sqliteDb.exec('PRAGMA journal_mode = WAL;');
  sqliteDb.exec('PRAGMA foreign_keys = ON;');
  useSqlite = true;
  console.log('[NyaayOS API] SQLite persistence initialized.');
} catch {
  if (IS_PRODUCTION) throw new Error('Production requires native node:sqlite; JSON persistence is disabled.');
  console.log('[NyaayOS API] Native node:sqlite unavailable; using development-only JSON persistence.');
}
if (IS_PRODUCTION && !useSqlite) throw new Error('Production requires native node:sqlite; JSON persistence is disabled.');
if (IS_PRODUCTION && useSqlite) {
  try { fs.chmodSync(DB_FILE, 0o600); } catch { throw new Error('Unable to restrict production SQLite file permissions.'); }
}

// Helper for JSON storage fallback
function getJson(name) {
  const filePath = path.join(DATA_DIR, `${name}.json`);
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, JSON.stringify([]));
    return [];
  }
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  } catch {
    return [];
  }
}

function saveJson(name, items) {
  const filePath = path.join(DATA_DIR, `${name}.json`);
  fs.writeFileSync(filePath, JSON.stringify(items, null, 2));
  try { fs.chmodSync(filePath, 0o600); } catch { /* Development only fallback. */ }
}

function moneyToPaise(paiseValue, legacyRupees = 0) {
  return Number.isSafeInteger(paiseValue) ? paiseValue : Math.round((Number(legacyRupees) || 0) * 100);
}

// Initialize tables if using SQLite
if (useSqlite) {
  sqliteDb.exec(`
    CREATE TABLE IF NOT EXISTS waitlist_notifications (
      id TEXT PRIMARY KEY,
      moduleId TEXT NOT NULL,
      moduleTitle TEXT,
      email TEXT NOT NULL,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      uid TEXT PRIMARY KEY,
      displayName TEXT,
      email TEXT UNIQUE,
      passwordHash TEXT,
      phone TEXT,
      role TEXT,
      verifiedAdvocate INTEGER DEFAULT 0,
      barRegistrationNo TEXT,
      jurisdiction TEXT DEFAULT 'Rajasthan',
      createdAt TEXT,
      agentStatus TEXT DEFAULT 'none'
      ,token_version INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS tenancies (
      id TEXT PRIMARY KEY,
      tenancyId TEXT,
      propertyId TEXT,
      landlordId TEXT,
      tenantId TEXT,
      assignedAdvocateId TEXT,
      propertyName TEXT,
      propertyAddress TEXT,
      city TEXT,
      state TEXT DEFAULT 'Rajasthan',
      tenantName TEXT,
      tenantEmail TEXT,
      tenantPhone TEXT,
      landlordName TEXT,
      landlordEmail TEXT,
      monthlyRentPaise INTEGER,
      securityDepositPaise INTEGER,
      depositMonths INTEGER DEFAULT 1,
      tenancyPeriodMonths INTEGER DEFAULT 11,
      startDate TEXT,
      endDate TEXT,
      agreementStatus TEXT,
      status TEXT,
      disputeStatus TEXT DEFAULT 'None',
      noticePeriodDays INTEGER DEFAULT 30,
      maintenanceChargesPaise INTEGER,
      electricityMeterNo TEXT,
      waterMeterNo TEXT,
      registeredUnderAct TEXT,
      createdAt TEXT
    );

    CREATE TABLE IF NOT EXISTS properties (
      id TEXT PRIMARY KEY,
      propertyId TEXT,
      ownerId TEXT,
      name TEXT,
      address TEXT,
      city TEXT,
      state TEXT DEFAULT 'Rajasthan',
      pincode TEXT,
      propertyType TEXT,
      monthlyRentPaise INTEGER,
      securityDepositPaise INTEGER,
      status TEXT,
      activeTenancyId TEXT,
      currentTenantName TEXT,
      createdAt TEXT
    );

    CREATE TABLE IF NOT EXISTS rent_records (
      id TEXT PRIMARY KEY,
      tenancyId TEXT,
      tenantId TEXT,
      landlordId TEXT,
      month TEXT,
      amountPaise INTEGER,
      paymentDate TEXT,
      paymentMethod TEXT,
      transactionRef TEXT,
      status TEXT,
      isAdvance INTEGER DEFAULT 0,
      notes TEXT,
      receiptHash TEXT,
      createdAt TEXT
    );

    CREATE TABLE IF NOT EXISTS documents (
      id TEXT PRIMARY KEY,
      documentId TEXT,
      tenancyId TEXT,
      name TEXT,
      category TEXT,
      accessScope TEXT,
      uploadedBy TEXT,
      uploadedByRole TEXT,
      uploaderUid TEXT,
      uploaderRole TEXT,
      fileSize TEXT,
      fileSizeBytes INTEGER,
      mimeType TEXT,
      verified INTEGER DEFAULT 1,
      serverPromoted INTEGER DEFAULT 1,
      binaryVerified INTEGER DEFAULT 1,
      sha256Hash TEXT,
      storagePath TEXT,
      createdAt TEXT
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      tenancyId TEXT,
      userId TEXT,
      senderId TEXT,
      title TEXT,
      message TEXT,
      type TEXT,
      read INTEGER DEFAULT 0,
      createdAt TEXT
    );

    CREATE TABLE IF NOT EXISTS advocate_queue (
      id TEXT PRIMARY KEY,
      tenancyId TEXT,
      assignedAdvocateId TEXT,
      title TEXT,
      landlordName TEXT,
      tenantName TEXT,
      submissionDate TEXT,
      status TEXT,
      documentCount INTEGER DEFAULT 0,
      reviewNotes TEXT,
      createdAt TEXT
    );

    CREATE TABLE IF NOT EXISTS consent_records (
      id TEXT PRIMARY KEY,
      uid TEXT NOT NULL,
      purpose TEXT NOT NULL,
      policyVersion TEXT NOT NULL,
      acceptedAt TEXT NOT NULL,
      withdrawnAt TEXT
    );

    CREATE TABLE IF NOT EXISTS condition_reports (
      id TEXT PRIMARY KEY,
      tenancyId TEXT NOT NULL,
      reportType TEXT NOT NULL,
      createdBy TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'draft',
      tenantConfirmedAt TEXT,
      landlordConfirmedAt TEXT,
      createdAt TEXT NOT NULL,
      lockedAt TEXT
    );

    CREATE TABLE IF NOT EXISTS condition_items (
      id TEXT PRIMARY KEY,
      reportId TEXT NOT NULL,
      room TEXT NOT NULL,
      notes TEXT NOT NULL,
      meterReadings TEXT NOT NULL,
      inventory TEXT NOT NULL,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS condition_evidence (
      id TEXT PRIMARY KEY,
      reportId TEXT NOT NULL,
      documentId TEXT NOT NULL,
      fileHash TEXT NOT NULL,
      serverTimestamp TEXT NOT NULL,
      createdBy TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS deposit_clocks (
      id TEXT PRIMARY KEY,
      tenancyId TEXT NOT NULL UNIQUE,
      createdBy TEXT NOT NULL,
      moveOutDate TEXT NOT NULL,
      dueDate TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open',
      createdAt TEXT NOT NULL,
      closedAt TEXT
    );

    CREATE TABLE IF NOT EXISTS deposit_deductions (
      id TEXT PRIMARY KEY,
      clockId TEXT NOT NULL,
      createdBy TEXT NOT NULL,
      description TEXT NOT NULL,
      amountPaise INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'proposed',
      respondedBy TEXT,
      respondedAt TEXT,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS legal_notices (
      id TEXT PRIMARY KEY,
      tenancyId TEXT NOT NULL,
      createdBy TEXT NOT NULL,
      noticeType TEXT NOT NULL,
      subject TEXT NOT NULL,
      bodyText TEXT NOT NULL,
      voiceTranscriptHi TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'submitted_for_review',
      advocateNotes TEXT DEFAULT '',
      reviewedBy TEXT,
      reviewedAt TEXT,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS mediation_messages (
      id TEXT PRIMARY KEY,
      tenancyId TEXT NOT NULL,
      senderUid TEXT NOT NULL,
      senderName TEXT NOT NULL,
      senderRole TEXT NOT NULL,
      message TEXT NOT NULL,
      language TEXT DEFAULT 'en',
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      action TEXT,
      actorUid TEXT,
      targetId TEXT,
      details TEXT,
      jurisdiction TEXT DEFAULT 'Rajasthan',
      timestamp TEXT
      ,previousHash TEXT
      ,entryHash TEXT
    );
  `);

  // Forward-compatible migration for existing local SQLite databases.
  try { sqliteDb.exec("ALTER TABLE users ADD COLUMN agentStatus TEXT DEFAULT 'none'"); } catch { /* Best-effort demo operation; the caller handles the failure. */ }
  try { sqliteDb.exec('ALTER TABLE users ADD COLUMN token_version INTEGER NOT NULL DEFAULT 0'); } catch { /* dlready present. */ }
  try { sqliteDb.exec('ALTER TABLE audit_logs ADD COLUMN previousHash TEXT'); } catch { /* dlready present. */ }
  try { sqliteDb.exec('ALTER TABLE audit_logs ADD COLUMN entryHash TEXT'); } catch { /* dlready present. */ }
  try { sqliteDb.exec('ALTER TABLE deposit_deductions ADD COLUMN respondedBy TEXT'); } catch { /* dlready present. */ }
  try { sqliteDb.exec('ALTER TABLE deposit_clocks ADD COLUMN closedAt TEXT'); } catch { /* already present. */ }
  try { sqliteDb.exec('UPDATE deposit_clocks SET closedAt = closeddt WHERE closedAt IS NULL'); } catch { /* Old column is absent. */ }
  try { sqliteDb.exec('ALTER TABLE deposit_deductions ADD COLUMN respondedAt TEXT'); } catch { /* already present. */ }
  try { sqliteDb.exec('UPDATE deposit_deductions SET respondedAt = respondeddt WHERE respondedAt IS NULL'); } catch { /* Old column is absent. */ }
  try { sqliteDb.exec('ALTER TABLE rent_records ADD COLUMN amountPaise INTEGER'); } catch { /* already present. */ }
  try { sqliteDb.exec('UPDATE rent_records SET amountPaise = CAST(ROUND(amount * 100) AS INTEGER) WHERE amountPaise IS NULL'); } catch { /* Legacy table is not initialized yet. */ }
  try { sqliteDb.exec('ALTER TABLE tenancies ADD COLUMN monthlyRentPaise INTEGER'); } catch { /* already present. */ }
  try { sqliteDb.exec('ALTER TABLE tenancies ADD COLUMN securityDepositPaise INTEGER'); } catch { /* already present. */ }
  try { sqliteDb.exec('ALTER TABLE tenancies ADD COLUMN maintenanceChargesPaise INTEGER'); } catch { /* already present. */ }
  try { sqliteDb.exec('ALTER TABLE properties ADD COLUMN monthlyRentPaise INTEGER'); } catch { /* already present. */ }
  try { sqliteDb.exec('ALTER TABLE properties ADD COLUMN securityDepositPaise INTEGER'); } catch { /* already present. */ }
  try { sqliteDb.exec('UPDATE tenancies SET monthlyRentPaise = CAST(ROUND(COALESCE(monthlyRent, 0) * 100) AS INTEGER) WHERE monthlyRentPaise IS NULL'); } catch { /* Legacy table is not initialized yet. */ }
  try { sqliteDb.exec('UPDATE tenancies SET securityDepositPaise = CAST(ROUND(COALESCE(securityDeposit, 0) * 100) AS INTEGER) WHERE securityDepositPaise IS NULL'); } catch { /* Legacy table is not initialized yet. */ }
  try { sqliteDb.exec('UPDATE tenancies SET maintenanceChargesPaise = CAST(ROUND(COALESCE(maintenanceCharges, 0) * 100) AS INTEGER) WHERE maintenanceChargesPaise IS NULL'); } catch { /* Legacy table is not initialized yet. */ }
  try { sqliteDb.exec('UPDATE properties SET monthlyRentPaise = CAST(ROUND(COALESCE(monthlyRent, 0) * 100) AS INTEGER) WHERE monthlyRentPaise IS NULL'); } catch { /* Legacy table is not initialized yet. */ }
  try { sqliteDb.exec('UPDATE properties SET securityDepositPaise = CAST(ROUND(COALESCE(securityDeposit, 0) * 100) AS INTEGER) WHERE securityDepositPaise IS NULL'); } catch { /* Legacy table is not initialized yet. */ }
  for (const [table, column] of [['tenancies', 'monthlyRent'], ['tenancies', 'securityDeposit'], ['tenancies', 'maintenanceCharges'], ['properties', 'monthlyRent'], ['properties', 'securityDeposit'], ['rent_records', 'amount']]) {
    const exists = sqliteDb.prepare(`PRAGMA table_info(${table})`).all().some(item => item.name === column);
    if (exists) {
      try { sqliteDb.exec(`ALTER TABLE ${table} DROP COLUMN ${column}`); }
      catch { throw new Error(`Unable to finish integer-paise migration for ${table}.${column}.`); }
    }
  }
}

// Seed Initial Data
const SEED_USERS = [
  {
    uid: 'demo-tenant-arjun',
    displayName: 'Arjun Sharma',
    email: 'arjun.sharma@example.com',
    passwordHash: 'pilot_pass_hash',
    phone: '+91 98290 12345',
    role: 'tenant',
    verifiedAdvocate: 0,
    jurisdiction: 'Rajasthan',
    createdAt: '2025-01-15T10:00:00.000Z'
  },
  {
    uid: 'demo-landlord-mehta',
    displayName: 'Ramesh Chandra Mehta',
    email: 'rcmehta@example.com',
    passwordHash: 'pilot_pass_hash',
    phone: '+91 94140 54321',
    role: 'landlord',
    verifiedAdvocate: 0,
    jurisdiction: 'Rajasthan',
    createdAt: '2025-01-10T09:00:00.000Z'
  },
  {
    uid: 'demo-advocate-rajeshwar',
    displayName: 'Adv. Rajeshwar Singh',
    email: 'adv.rajeshwar@example.com',
    passwordHash: 'pilot_pass_hash',
    phone: '+91 98280 67890',
    role: 'advocate',
    verifiedAdvocate: 1,
    barRegistrationNo: 'R/1429/2012 (Jaipur)',
    jurisdiction: 'Rajasthan',
    createdAt: '2025-01-05T08:00:00.000Z'
  },
  {
    uid: 'admin-registrar-rj',
    displayName: 'State Tenancy Registrar',
    email: 'admin@nyaayos.in',
    passwordHash: 'pilot_pass_hash',
    phone: '+91 141 2227000',
    role: 'admin',
    verifiedAdvocate: 0,
    jurisdiction: 'Rajasthan',
    createdAt: '2025-01-01T00:00:00.000Z'
  }
];

const SEED_TENANCIES = [
  {
    id: 'tenancy-demo-402',
    tenancyId: 'tenancy-demo-402',
    propertyId: 'prop-demo-1',
    landlordId: 'demo-landlord-mehta',
    tenantId: 'demo-tenant-arjun',
    assignedAdvocateId: 'demo-advocate-rajeshwar',
    propertyName: 'Flat 402, Royal Palms',
    propertyAddress: 'Flat 402, Royal Palms, C-Scheme, Ashok Nagar, Jaipur, Rajasthan 302001',
    city: 'Jaipur',
    state: 'Rajasthan',
    tenantName: 'Arjun Sharma',
    tenantEmail: 'arjun.sharma@example.com',
    tenantPhone: '+91 98290 12345',
    landlordName: 'Ramesh Chandra Mehta',
    landlordEmail: 'rcmehta@example.com',
    monthlyRent: 18500,
    securityDeposit: 37000,
    depositMonths: 1,
    tenancyPeriodMonths: 11,
    startDate: '2025-02-01',
    endDate: '2026-01-01',
    agreementStatus: 'Under Advocate Review',
    status: 'awaiting_review',
    disputeStatus: 'None',
    noticePeriodDays: 30,
    maintenanceCharges: 2200,
    electricityMeterNo: 'JVVNL-402-9981',
    waterMeterNo: 'PHED-402-112',
    registeredUnderAct: 'Rajasthan Rent Control Act, 2001 (Section 22)',
    createdAt: '2025-01-20T11:00:00.000Z'
  }
];

const SEED_PROPERTIES = [
  {
    id: 'prop-demo-1',
    propertyId: 'prop-demo-1',
    ownerId: 'demo-landlord-mehta',
    name: 'Flat 402, Royal Palms',
    address: 'Flat 402, Royal Palms, C-Scheme, Ashok Nagar',
    city: 'Jaipur',
    state: 'Rajasthan',
    pincode: '302001',
    propertyType: 'Residential Apartment (3 BHK)',
    monthlyRent: 18500,
    securityDeposit: 37000,
    status: 'Occupied',
    activeTenancyId: 'tenancy-demo-402',
    currentTenantName: 'Arjun Sharma',
    createdAt: '2025-01-10T10:00:00.000Z'
  },
  {
    id: 'prop-demo-2',
    propertyId: 'prop-demo-2',
    ownerId: 'demo-landlord-mehta',
    name: 'Villa 12, Malviya Nagar',
    address: 'Villa 12, Sector 4, Malviya Nagar',
    city: 'Jaipur',
    state: 'Rajasthan',
    pincode: '302017',
    propertyType: 'Independent House',
    monthlyRent: 32000,
    securityDeposit: 64000,
    status: 'Vacant',
    createdAt: '2025-01-12T10:00:00.000Z'
  }
];

const SEED_RENT_RECORDS = [
  {
    id: 'rec-2025-01',
    tenancyId: 'tenancy-demo-402',
    tenantId: 'demo-tenant-arjun',
    landlordId: 'demo-landlord-mehta',
    month: 'January 2025',
    amount: 18500,
    paymentDate: '2025-01-04',
    paymentMethod: 'UPI',
    transactionRef: 'UPI/500412891024/HDFC',
    status: 'recorded_by_tenant',
    isAdvance: 0,
    notes: 'Example record. Self-reported by tenant; payment not independently verified.',
    receiptHash: 'c7f901a88b89c3132d78e7c10b77e812d45c8fa47c07e2bf929f3456810a9c8b',
    createdAt: '2025-01-04T14:30:00.000Z'
  },
  {
    id: 'rec-2024-12',
    tenancyId: 'tenancy-demo-402',
    tenantId: 'demo-tenant-arjun',
    landlordId: 'demo-landlord-mehta',
    month: 'December 2024',
    amount: 18500,
    paymentDate: '2024-12-05',
    paymentMethod: 'NEFT',
    transactionRef: 'NEFT/N12058190248/SBI',
    status: 'recorded_by_tenant',
    isAdvance: 0,
    notes: 'December 2024 rent payment via NEFT.',
    receiptHash: 'b5a882d91a92e3124f68e7c10b77e812d45c8fa47c07e2bf929f3456810a8b7a',
    createdAt: '2024-12-05T11:15:00.000Z'
  }
];

const SEED_DOCUMENTS = [
  {
    id: 'doc-agreement-402',
    documentId: 'doc-agreement-402',
    tenancyId: 'tenancy-demo-402',
    name: 'Rajasthan_Tenancy_Agreement_Draft_Flat402.pdf',
    category: 'Agreements',
    accessScope: 'mutual',
    uploadedBy: 'demo-landlord-mehta',
    uploadedByRole: 'landlord',
    uploaderUid: 'demo-landlord-mehta',
    uploaderRole: 'landlord',
    fileSize: '412 KB',
    fileSizeBytes: 421888,
    mimeType: 'application/pdf',
    verified: 1,
    serverPromoted: 1,
    binaryVerified: 1,
    sha256Hash: 'a8b34f7198c21345e691234567890abcdef1234567890abcdef1234567890abc',
    createdAt: '2025-01-20T11:30:00.000Z'
  },
  {
    id: 'doc-title-deed-402',
    documentId: 'doc-title-deed-402',
    tenancyId: 'tenancy-demo-402',
    name: 'Property_Title_Verification_AdvocateReview.pdf',
    category: 'Legal Verification',
    accessScope: 'advocate_review',
    uploadedBy: 'demo-landlord-mehta',
    uploadedByRole: 'landlord',
    uploaderUid: 'demo-landlord-mehta',
    uploaderRole: 'landlord',
    fileSize: '1.2 MB',
    fileSizeBytes: 1258291,
    mimeType: 'application/pdf',
    verified: 1,
    serverPromoted: 1,
    binaryVerified: 1,
    sha256Hash: 'f4567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef12',
    createdAt: '2025-01-21T09:45:00.000Z'
  },
  {
    id: 'doc-electricity-402',
    documentId: 'doc-electricity-402',
    tenancyId: 'tenancy-demo-402',
    name: 'JVVNL_Electricity_Verification_Dec2024.pdf',
    category: 'Utility Proofs',
    accessScope: 'mutual',
    uploadedBy: 'demo-tenant-arjun',
    uploadedByRole: 'tenant',
    uploaderUid: 'demo-tenant-arjun',
    uploaderRole: 'tenant',
    fileSize: '298 KB',
    fileSizeBytes: 305152,
    mimeType: 'application/pdf',
    verified: 1,
    serverPromoted: 1,
    binaryVerified: 1,
    sha256Hash: 'e1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef',
    createdAt: '2025-01-22T16:20:00.000Z'
  }
];

const SEED_NOTIFICATIONS = [
  {
    id: 'notif-1',
    tenancyId: 'tenancy-demo-402',
    userId: 'demo-tenant-arjun',
    senderId: 'demo-advocate-rajeshwar',
    title: 'Draft Clauses Under Advocate Review',
    message: 'Adv. Rajeshwar Singh has begun reviewing the 11-month agreement draft for Flat 402, Jaipur.',
    type: 'AGREEMENT_REVIEW',
    read: 0,
    createdAt: '2025-01-22T10:00:00.000Z'
  },
  {
    id: 'notif-2',
    tenancyId: 'tenancy-demo-402',
    userId: 'demo-tenant-arjun',
    senderId: 'demo-landlord-mehta',
    title: 'Rent Receipt dcknowledged',
    message: 'January 2025 rent entry was self-reported by the tenant and added to the ledger. Payment was not independently verified.',
    type: 'PAYMENT_VERIFIED',
    read: 1,
    createdAt: '2025-01-04T15:00:00.000Z'
  }
];

const SEED_QUEUE = [
  {
    id: 'case-jpr-402',
    tenancyId: 'tenancy-demo-402',
    assignedAdvocateId: 'demo-advocate-rajeshwar',
    title: 'Flat 402, Royal Palms, C-Scheme, Jaipur',
    landlordName: 'Ramesh Chandra Mehta',
    tenantName: 'Arjun Sharma',
    submissionDate: '2025-01-20',
    status: 'awaiting_review',
    documentCount: 3,
    reviewNotes: 'Standard 11-month residential draft under Rajasthan Rent Control Act 2001.',
    createdAt: '2025-01-20T11:00:00.000Z'
  }
];

// Perform Initial Seeding
function seedDatabase() {
  if (IS_PRODUCTION || process.env.SEED_DEMO !== '1') return;
  if (useSqlite) {
    const userCount = sqliteDb.prepare('SELECT COUNT(*) as count FROM users').get().count;
    if (userCount === 0) {
      const insertUser = sqliteDb.prepare(`
        INSERT INTO users (uid, displayName, email, passwordHash, phone, role, verifiedAdvocate, barRegistrationNo, jurisdiction, createdAt, agentStatus)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const u of SEED_USERS) {
        insertUser.run(u.uid, u.displayName, u.email, u.passwordHash, u.phone, u.role, u.verifiedAdvocate ? 1 : 0, u.barRegistrationNo || null, u.jurisdiction, u.createdAt);
      }
    }

    const tenancyCount = sqliteDb.prepare('SELECT COUNT(*) as count FROM tenancies').get().count;
    if (tenancyCount === 0) {
      const insertTenancy = sqliteDb.prepare(`
        INSERT INTO tenancies (id, tenancyId, propertyId, landlordId, tenantId, assignedAdvocateId, propertyName, propertyAddress, city, state, tenantName, tenantEmail, tenantPhone, landlordName, landlordEmail, monthlyRentPaise, securityDepositPaise, depositMonths, tenancyPeriodMonths, startDate, endDate, agreementStatus, status, disputeStatus, noticePeriodDays, maintenanceChargesPaise, electricityMeterNo, waterMeterNo, registeredUnderAct, createdAt)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const t of SEED_TENANCIES) {
        insertTenancy.run(t.id, t.tenancyId, t.propertyId, t.landlordId, t.tenantId, t.assignedAdvocateId, t.propertyName, t.propertyAddress, t.city, t.state, t.tenantName, t.tenantEmail, t.tenantPhone, t.landlordName, t.landlordEmail, Math.round(Number(t.monthlyRent) * 100), Math.round(Number(t.securityDeposit) * 100), t.depositMonths, t.tenancyPeriodMonths, t.startDate, t.endDate, t.agreementStatus, t.status, t.disputeStatus, t.noticePeriodDays, Math.round(Number(t.maintenanceCharges) * 100), t.electricityMeterNo, t.waterMeterNo, t.registeredUnderAct, t.createdAt);
      }
    }

    const propCount = sqliteDb.prepare('SELECT COUNT(*) as count FROM properties').get().count;
    if (propCount === 0) {
      const insertProp = sqliteDb.prepare(`
        INSERT INTO properties (id, propertyId, ownerId, name, address, city, state, pincode, propertyType, monthlyRentPaise, securityDepositPaise, status, activeTenancyId, currentTenantName, createdAt)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const p of SEED_PROPERTIES) {
        insertProp.run(p.id, p.propertyId, p.ownerId, p.name, p.address, p.city, p.state, p.pincode, p.propertyType, Math.round(Number(p.monthlyRent) * 100), Math.round(Number(p.securityDeposit) * 100), p.status, p.activeTenancyId || null, p.currentTenantName || null, p.createdAt);
      }
    }

    const rentCount = sqliteDb.prepare('SELECT COUNT(*) as count FROM rent_records').get().count;
    if (rentCount === 0) {
      const insertRent = sqliteDb.prepare(`
        INSERT INTO rent_records (id, tenancyId, tenantId, landlordId, month, amountPaise, paymentDate, paymentMethod, transactionRef, status, isAdvance, notes, receiptHash, createdAt)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const r of SEED_RENT_RECORDS) {
        insertRent.run(r.id, r.tenancyId, r.tenantId, r.landlordId, r.month, Math.round(Number(r.amount) * 100), r.paymentDate, r.paymentMethod, r.transactionRef, r.status, r.isAdvance ? 1 : 0, r.notes, r.receiptHash, r.createdAt);
      }
    }

    const docCount = sqliteDb.prepare('SELECT COUNT(*) as count FROM documents').get().count;
    if (docCount === 0) {
      const insertDoc = sqliteDb.prepare(`
        INSERT INTO documents (id, documentId, tenancyId, name, category, accessScope, uploadedBy, uploadedByRole, uploaderUid, uploaderRole, fileSize, fileSizeBytes, mimeType, verified, serverPromoted, binaryVerified, sha256Hash, storagePath, createdAt)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const d of SEED_DOCUMENTS) {
        insertDoc.run(d.id, d.documentId, d.tenancyId, d.name, d.category, d.accessScope, d.uploadedBy, d.uploadedByRole, d.uploaderUid, d.uploaderRole, d.fileSize, d.fileSizeBytes, d.mimeType, d.verified ? 1 : 0, d.serverPromoted ? 1 : 0, d.binaryVerified ? 1 : 0, d.sha256Hash, d.storagePath || null, d.createdAt);
      }
    }

    const notifCount = sqliteDb.prepare('SELECT COUNT(*) as count FROM notifications').get().count;
    if (notifCount === 0) {
      const insertNotif = sqliteDb.prepare(`
        INSERT INTO notifications (id, tenancyId, userId, senderId, title, message, type, read, createdAt)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const n of SEED_NOTIFICATIONS) {
        insertNotif.run(n.id, n.tenancyId, n.userId, n.senderId, n.title, n.message, n.type, n.read ? 1 : 0, n.createdAt);
      }
    }

    const queueCount = sqliteDb.prepare('SELECT COUNT(*) as count FROM advocate_queue').get().count;
    if (queueCount === 0) {
      const insertQueue = sqliteDb.prepare(`
        INSERT INTO advocate_queue (id, tenancyId, assignedAdvocateId, title, landlordName, tenantName, submissionDate, status, documentCount, reviewNotes, createdAt)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const q of SEED_QUEUE) {
        insertQueue.run(q.id, q.tenancyId, q.assignedAdvocateId, q.title, q.landlordName, q.tenantName, q.submissionDate, q.status, q.documentCount, q.reviewNotes, q.createdAt);
      }
    }
  } else {
    // JSON Fallback Seeding
    if (getJson('users').length === 0) saveJson('users', SEED_USERS);
    if (getJson('tenancies').length === 0) saveJson('tenancies', SEED_TENANCIES.map(row => ({ id: row.id, tenancyId: row.tenancyId, propertyId: row.propertyId, landlordId: row.landlordId, tenantId: row.tenantId, assignedAdvocateId: row.assignedAdvocateId, propertyName: row.propertyName, propertyAddress: row.propertyAddress, city: row.city, state: row.state, tenantName: row.tenantName, tenantEmail: row.tenantEmail, tenantPhone: row.tenantPhone, landlordName: row.landlordName, landlordEmail: row.landlordEmail, monthlyRentPaise: Math.round(Number(row.monthlyRent) * 100), securityDepositPaise: Math.round(Number(row.securityDeposit) * 100), depositMonths: row.depositMonths, tenancyPeriodMonths: row.tenancyPeriodMonths, startDate: row.startDate, endDate: row.endDate, agreementStatus: row.agreementStatus, status: row.status, disputeStatus: row.disputeStatus, noticePeriodDays: row.noticePeriodDays, maintenanceChargesPaise: Math.round(Number(row.maintenanceCharges) * 100), electricityMeterNo: row.electricityMeterNo, waterMeterNo: row.waterMeterNo, registeredUnderAct: row.registeredUnderAct, createdAt: row.createdAt })));
    if (getJson('properties').length === 0) saveJson('properties', SEED_PROPERTIES.map(row => ({ id: row.id, propertyId: row.propertyId, ownerId: row.ownerId, name: row.name, address: row.address, city: row.city, state: row.state, pincode: row.pincode, propertyType: row.propertyType, monthlyRentPaise: Math.round(Number(row.monthlyRent) * 100), securityDepositPaise: Math.round(Number(row.securityDeposit) * 100), status: row.status, activeTenancyId: row.activeTenancyId, currentTenantName: row.currentTenantName, createdAt: row.createdAt })));
    if (getJson('rentRecords').length === 0) saveJson('rentRecords', SEED_RENT_RECORDS.map(row => ({ id: row.id, tenancyId: row.tenancyId, tenantId: row.tenantId, landlordId: row.landlordId, month: row.month, amountPaise: Math.round(Number(row.amount) * 100), paymentDate: row.paymentDate, paymentMethod: row.paymentMethod, transactionRef: row.transactionRef, status: row.status, isAdvance: row.isAdvance, notes: row.notes, receiptHash: row.receiptHash, createdAt: row.createdAt })));
    if (getJson('documents').length === 0) saveJson('documents', SEED_DOCUMENTS);
    if (getJson('notifications').length === 0) saveJson('notifications', SEED_NOTIFICATIONS);
    if (getJson('advocateQueue').length === 0) saveJson('advocateQueue', SEED_QUEUE);
  }
}

seedDatabase();

if (!useSqlite) {
  const migrateJsonMoney = (name, mappings) => {
    let changed = false;
    const rows = getJson(name).map(row => {
      const normalized = { ...row };
      for (const [paiseKey, rupeeKey, fallbackKey] of mappings) {
        if (normalized[paiseKey] === undefined || normalized[rupeeKey] !== undefined || (fallbackKey && normalized[fallbackKey] !== undefined)) changed = true;
        normalized[paiseKey] = moneyToPaise(normalized[paiseKey], normalized[rupeeKey] ?? (fallbackKey ? normalized[fallbackKey] : 0));
        delete normalized[rupeeKey];
        if (fallbackKey) delete normalized[fallbackKey];
      }
      return normalized;
    });
    if (changed) saveJson(name, rows);
  };
  migrateJsonMoney('tenancies', [['monthlyRentPaise', 'monthlyRent'], ['securityDepositPaise', 'securityDeposit'], ['maintenanceChargesPaise', 'maintenanceCharges']]);
  migrateJsonMoney('properties', [['monthlyRentPaise', 'monthlyRent', 'rent'], ['securityDepositPaise', 'securityDeposit', 'deposit']]);
  migrateJsonMoney('rentRecords', [['amountPaise', 'amount', 'amountPaid']]);
}

// Export Clean Unified Database API
module.exports = {
  isUsingSqlite: () => useSqlite,
  close() { if (useSqlite) sqliteDb.close(); },

  // Users
  getUsers() {
    if (useSqlite) return sqliteDb.prepare('SELECT * FROM users').all();
    return getJson('users');
  },

  getPendingManagerRequests() {
    const users = this.getUsers().filter(user => user.agentStatus === 'pending' && user.role === 'tenant');
    return users.map(user => ({ uid: user.uid, displayName: user.displayName, email: user.email, createdAt: user.createdAt }));
  },

  resolveManagerRequest(uid, approve, actorUid) {
    const nextStatus = approve ? 'approved' : 'rejected';
    const nextRole = approve ? 'landlord' : 'tenant';
    if (useSqlite) {
      sqliteDb.exec('BEGIN IMMEDIATE');
      try {
        const result = sqliteDb.prepare("UPDATE users SET role = ?, agentStatus = ?, verifiedAdvocate = 0, token_version = COALESCE(token_version, 0) + 1 WHERE uid = ? AND role = 'tenant' AND agentStatus = 'pending'")
          .run(nextRole, nextStatus, uid);
        if (!result.changes) { sqliteDb.exec('ROLLBACK'); return null; }
        this.recordAuditLog({ action: approve ? 'MANAGER_ROLE_APPROVED' : 'MANAGER_ROLE_REJECTED', actorUid, targetId: uid, details: { decision: nextStatus } });
        sqliteDb.exec('COMMIT');
        const user = this.getUserById(uid);
        return { uid: user.uid, displayName: user.displayName, email: user.email, role: user.role, agentStatus: user.agentStatus };
      } catch (error) {
        try { sqliteDb.exec('ROLLBACK'); } catch { /* Transaction already ended. */ }
        throw error;
      }
    }
    const users = getJson('users');
    const user = users.find(item => item.uid === uid && item.role === 'tenant' && item.agentStatus === 'pending');
    if (!user) return null;
    user.role = nextRole;
    user.agentStatus = nextStatus;
    user.verifiedAdvocate = false;
    user.token_version = Number(user.token_version || 0) + 1;
    saveJson('users', users);
    this.recordAuditLog({ action: approve ? 'MANAGER_ROLE_APPROVED' : 'MANAGER_ROLE_REJECTED', actorUid, targetId: uid, details: { decision: nextStatus } });
    return { uid: user.uid, displayName: user.displayName, email: user.email, role: user.role, agentStatus: user.agentStatus };
  },

  getUserByEmail(email) {
    if (!email) return null;
    const lower = email.toLowerCase().trim();
    if (useSqlite) {
      return sqliteDb.prepare('SELECT * FROM users WHERE LOWER(email) = ?').get(lower) || null;
    }
    return getJson('users').find(u => u.email.toLowerCase() === lower) || null;
  },

  getUserById(uid) {
    if (useSqlite) {
      return sqliteDb.prepare('SELECT * FROM users WHERE uid = ?').get(uid) || null;
    }
    return getJson('users').find(u => u.uid === uid) || null;
  },

  bumpTokenVersion(uid) {
    if (useSqlite) {
      sqliteDb.prepare('UPDATE users SET token_version = COALESCE(token_version, 0) + 1 WHERE uid = ?').run(uid);
      return this.getUserById(uid);
    }
    const users = getJson('users');
    const user = users.find(entry => entry.uid === uid);
    if (!user) return null;
    user.token_version = Number(user.token_version || 0) + 1;
    saveJson('users', users);
    return user;
  },

  updateUserRole(uid, role, actor) {
    if (useSqlite) {
      const user = this.getUserById(uid);
      if (!user) return null;
      sqliteDb.prepare('UPDATE users SET role = ?, verifiedAdvocate = ?, agentStatus = ?, token_version = COALESCE(token_version, 0) + 1 WHERE uid = ?')
        .run(role, role === 'advocate' ? 1 : 0, role === 'landlord' ? 'approved' : 'none', uid);
      const updated = this.getUserById(uid);
      this.recordAuditLog({ action: 'ROLE_CHANGED', actorUid: actor, targetId: uid, details: { oldRole: user.role, role } });
      return updated;
    }
    const users = getJson('users');
    const user = users.find(entry => entry.uid === uid);
    if (!user) return null;
    const oldRole = user.role;
    user.role = role;
    user.verifiedAdvocate = role === 'advocate';
    user.agentStatus = role === 'landlord' ? 'approved' : 'none';
    user.token_version = Number(user.token_version || 0) + 1;
    saveJson('users', users);
    this.recordAuditLog({ action: 'ROLE_CHANGED', actorUid: actor, targetId: uid, details: { oldRole, role } });
    return user;
  },

  setUserOnboardingRole(uid, selectedRole) {
    const allowed = ['tenant', 'landlord', 'advocate'];
    const role = allowed.includes(selectedRole) ? selectedRole : 'tenant';
    if (useSqlite) {
      const user = this.getUserById(uid);
      if (!user || user.role === 'admin') return user;
      const agentStatus = role === 'landlord' ? (user.agentStatus === 'approved' ? 'approved' : 'pending') : 'none';
      const verifiedAdvocate = role === 'advocate' ? (user.verifiedAdvocate ? 1 : 0) : 0;
      sqliteDb.prepare('UPDATE users SET role = ?, verifiedAdvocate = ?, agentStatus = ? WHERE uid = ?')
        .run(role, verifiedAdvocate, agentStatus, uid);
      return this.getUserById(uid);
    }
    const users = getJson('users');
    const user = users.find(entry => entry.uid === uid);
    if (!user || user.role === 'admin') return user;
    user.role = role;
    user.verifiedAdvocate = role === 'advocate' ? Boolean(user.verifiedAdvocate) : false;
    user.agentStatus = role === 'landlord' ? (user.agentStatus === 'approved' ? 'approved' : 'pending') : 'none';
    saveJson('users', users);
    return user;
  },

  createUser(user) {
    if (useSqlite) {
      sqliteDb.prepare(`
        INSERT INTO users (uid, displayName, email, passwordHash, phone, role, verifiedAdvocate, barRegistrationNo, jurisdiction, createdAt, agentStatus)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        user.uid,
        user.displayName,
        user.email.toLowerCase(),
        user.passwordHash || 'hash',
        user.phone || '',
        user.role || 'tenant',
        user.verifiedAdvocate ? 1 : 0,
        user.barRegistrationNo || null,
        user.jurisdiction || 'Rajasthan',
        user.createdAt || new Date().toISOString(),
        user.agentStatus || 'none'
      );
      return this.getUserById(user.uid);
    }
    const users = getJson('users');
    users.push(user);
    saveJson('users', users);
    return user;
  },

  // Tenancies
  getTenancies(userId, role) {
    const normalize = tenancy => {
      const normalized = {
        ...tenancy,
        monthlyRentPaise: moneyToPaise(tenancy.monthlyRentPaise, tenancy.monthlyRent),
        securityDepositPaise: moneyToPaise(tenancy.securityDepositPaise, tenancy.securityDeposit),
        maintenanceChargesPaise: moneyToPaise(tenancy.maintenanceChargesPaise, tenancy.maintenanceCharges)
      };
      delete normalized.monthlyRent;
      delete normalized.securityDeposit;
      delete normalized.maintenanceCharges;
      return normalized;
    };
    if (useSqlite) {
      if (!userId) return sqliteDb.prepare('SELECT * FROM tenancies').all().map(normalize);
      if (role === 'landlord') {
        return sqliteDb.prepare('SELECT * FROM tenancies WHERE landlordId = ?').all(userId).map(normalize);
      }
      if (role === 'advocate') {
        return sqliteDb.prepare('SELECT * FROM tenancies WHERE assignedAdvocateId = ? OR assignedAdvocateId IS NULL').all(userId).map(normalize);
      }
      return sqliteDb.prepare('SELECT * FROM tenancies WHERE tenantId = ? OR landlordId = ?').all(userId, userId).map(normalize);
    }
    const tenancies = getJson('tenancies');
    if (!userId) return tenancies.map(normalize);
    return tenancies.filter(t => {
      if (role === 'landlord') return t.landlordId === userId;
      if (role === 'advocate') return t.assignedAdvocateId === userId || !t.assignedAdvocateId;
      return t.tenantId === userId || t.landlordId === userId;
    }).map(normalize);
  },

  getTenancyById(id) {
    if (useSqlite) {
      const tenancy = sqliteDb.prepare('SELECT * FROM tenancies WHERE id = ? OR tenancyId = ?').get(id, id) || null;
      if (!tenancy) return null;
      tenancy.monthlyRentPaise = moneyToPaise(Number(tenancy.monthlyRentPaise), Number(tenancy.monthlyRent));
      tenancy.securityDepositPaise = moneyToPaise(Number(tenancy.securityDepositPaise), Number(tenancy.securityDeposit));
      tenancy.maintenanceChargesPaise = moneyToPaise(Number(tenancy.maintenanceChargesPaise), Number(tenancy.maintenanceCharges));
      delete tenancy.monthlyRent; delete tenancy.securityDeposit; delete tenancy.maintenanceCharges;
      return tenancy;
    }
    const tenancy = getJson('tenancies').find(t => t.id === id || t.tenancyId === id) || null;
    if (!tenancy) return null;
    const normalized = { ...tenancy, monthlyRentPaise: moneyToPaise(tenancy.monthlyRentPaise, tenancy.monthlyRent), securityDepositPaise: moneyToPaise(tenancy.securityDepositPaise, tenancy.securityDeposit), maintenanceChargesPaise: moneyToPaise(tenancy.maintenanceChargesPaise, tenancy.maintenanceCharges) };
    delete normalized.monthlyRent; delete normalized.securityDeposit; delete normalized.maintenanceCharges;
    return normalized;
  },

  createTenancy(t) {
    if (useSqlite) {
      sqliteDb.prepare(`
        INSERT INTO tenancies (id, tenancyId, propertyId, landlordId, tenantId, assignedAdvocateId, propertyName, propertyAddress, city, state, tenantName, tenantEmail, tenantPhone, landlordName, landlordEmail, monthlyRentPaise, securityDepositPaise, depositMonths, tenancyPeriodMonths, startDate, endDate, agreementStatus, status, disputeStatus, noticePeriodDays, maintenanceChargesPaise, electricityMeterNo, waterMeterNo, registeredUnderAct, createdAt)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        t.id, t.tenancyId || t.id, t.propertyId || null, t.landlordId || null, t.tenantId || null, t.assignedAdvocateId || null,
        t.propertyName || 'Residential Tenancy', t.propertyAddress || '', t.city || 'Jaipur', t.state || 'Rajasthan',
        t.tenantName || 'Tenant', t.tenantEmail || '', t.tenantPhone || '', t.landlordName || 'Landlord', t.landlordEmail || '',
        moneyToPaise(t.monthlyRentPaise, t.monthlyRent), moneyToPaise(t.securityDepositPaise, t.securityDeposit),
        Number(t.depositMonths) || 1, Number(t.tenancyPeriodMonths) || 11,
        t.startDate || '', t.endDate || '', t.agreementStatus || 'Draft Pending Review',
        t.status || 'awaiting_review', t.disputeStatus || 'None',
        Number(t.noticePeriodDays) || 30, moneyToPaise(t.maintenanceChargesPaise, t.maintenanceCharges),
        t.electricityMeterNo || '', t.waterMeterNo || '',
        t.registeredUnderAct || 'Rajasthan Rent Control Act, 2001 (Section 22)',
        t.createdAt || new Date().toISOString()
      );
      return this.getTenancyById(t.id);
    }
    const tenancies = getJson('tenancies');
    const normalizedTenancy = { ...t, monthlyRentPaise: moneyToPaise(t.monthlyRentPaise, t.monthlyRent), securityDepositPaise: moneyToPaise(t.securityDepositPaise, t.securityDeposit), maintenanceChargesPaise: moneyToPaise(t.maintenanceChargesPaise, t.maintenanceCharges) };
    delete normalizedTenancy.monthlyRent; delete normalizedTenancy.securityDeposit; delete normalizedTenancy.maintenanceCharges;
    tenancies.unshift(normalizedTenancy);
    saveJson('tenancies', tenancies);
    return normalizedTenancy;
  },

  updateTenancyStatus(id, status, agreementStatus) {
    if (useSqlite) {
      sqliteDb.prepare('UPDATE tenancies SET status = ?, agreementStatus = ? WHERE id = ? OR tenancyId = ?')
        .run(status, agreementStatus, id, id);
      return this.getTenancyById(id);
    }
    const tenancies = getJson('tenancies');
    const t = tenancies.find(item => item.id === id || item.tenancyId === id);
    if (t) {
      t.status = status;
      t.agreementStatus = agreementStatus;
      saveJson('tenancies', tenancies);
    }
    return t;
  },

  // Properties
  getProperties(ownerId) {
    const normalize = property => {
      const normalized = { ...property, monthlyRentPaise: moneyToPaise(property.monthlyRentPaise, property.monthlyRent), securityDepositPaise: moneyToPaise(property.securityDepositPaise, property.securityDeposit) };
      delete normalized.monthlyRent; delete normalized.securityDeposit;
      return normalized;
    };
    if (useSqlite) {
      if (ownerId) return sqliteDb.prepare('SELECT * FROM properties WHERE ownerId = ?').all(ownerId).map(normalize);
      return sqliteDb.prepare('SELECT * FROM properties').all().map(normalize);
    }
    const properties = getJson('properties');
    if (ownerId) return properties.filter(p => p.ownerId === ownerId).map(normalize);
    return properties.map(normalize);
  },

  createProperty(p) {
    if (useSqlite) {
      sqliteDb.prepare(`
        INSERT INTO properties (id, propertyId, ownerId, name, address, city, state, pincode, propertyType, monthlyRentPaise, securityDepositPaise, status, activeTenancyId, currentTenantName, createdAt)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        p.id, p.propertyId || p.id, p.ownerId || null, p.name || 'Rajasthan Property',
        p.address || '', p.city || 'Jaipur', p.state || 'Rajasthan',
        p.pincode || p.pinCode || p.pin || '302001',
        p.propertyType || p.type || 'Residential Apartment',
        moneyToPaise(p.monthlyRentPaise, p.monthlyRent || p.rent), moneyToPaise(p.securityDepositPaise, p.securityDeposit || p.deposit),
        p.status || 'Vacant', p.activeTenancyId || null, p.currentTenantName || null,
        p.createdAt || new Date().toISOString()
      );
      return p;
    }
    const properties = getJson('properties');
    const normalizedProperty = { ...p, monthlyRentPaise: moneyToPaise(p.monthlyRentPaise, p.monthlyRent || p.rent), securityDepositPaise: moneyToPaise(p.securityDepositPaise, p.securityDeposit || p.deposit) };
    delete normalizedProperty.monthlyRent; delete normalizedProperty.securityDeposit; delete normalizedProperty.rent; delete normalizedProperty.deposit;
    properties.unshift(normalizedProperty);
    saveJson('properties', properties);
    return normalizedProperty;
  },

  updatePropertyTenancy(propertyId, activeTenancyId, status, currentTenantName) {
    if (useSqlite) {
      sqliteDb.prepare('UPDATE properties SET activeTenancyId = ?, status = ?, currentTenantName = ? WHERE id = ? OR propertyId = ?')
        .run(activeTenancyId, status, currentTenantName || null, propertyId, propertyId);
      return this.getProperties().find(property => property.id === propertyId || property.propertyId === propertyId) || null;
    }
    const properties = getJson('properties');
    const property = properties.find(item => item.id === propertyId || item.propertyId === propertyId);
    if (!property) return null;
    property.activeTenancyId = activeTenancyId;
    property.status = status;
    property.currentTenantName = currentTenantName || null;
    saveJson('properties', properties);
    return property;
  },

  // Rent Records
  getRentRecords(tenancyId) {
    if (useSqlite) {
      if (tenancyId) return sqliteDb.prepare('SELECT * FROM rent_records WHERE tenancyId = ? ORDER BY createdAt DESC').all(tenancyId);
      return sqliteDb.prepare('SELECT * FROM rent_records ORDER BY createdAt DESC').all();
    }
    const records = getJson('rentRecords');
    const scoped = tenancyId ? records.filter(r => r.tenancyId === tenancyId) : records;
    return scoped.map(record => {
      const normalized = { ...record, amountPaise: Number.isSafeInteger(record.amountPaise) ? record.amountPaise : Math.round(Number(record.amount || record.amountPaid || 0) * 100) };
      delete normalized.amount; delete normalized.amountPaid;
      return normalized;
    });
  },

  createRentRecord(r) {
    if (useSqlite) {
      sqliteDb.prepare(`
        INSERT INTO rent_records (id, tenancyId, tenantId, landlordId, month, amountPaise, paymentDate, paymentMethod, transactionRef, status, isAdvance, notes, receiptHash, createdAt)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        r.id, r.tenancyId || null, r.tenantId || null, r.landlordId || null,
        r.month || r.period || 'Current Month', Number.isSafeInteger(r.amountPaise) ? r.amountPaise : Math.round(Number(r.amount || r.amountPaid || 0) * 100),
        r.paymentDate || r.datePaid || new Date().toISOString().slice(0, 10),
        r.paymentMethod || r.mode || 'UPI', r.transactionRef || r.reference || `TXN-${Date.now()}`,
        r.status || 'recorded_by_tenant',
        r.isAdvance ? 1 : 0, r.notes || '', r.receiptHash || r.verificationHash || '', r.createdAt || new Date().toISOString()
      );
      const saved = { ...r, amountPaise: Number.isSafeInteger(r.amountPaise) ? r.amountPaise : Math.round(Number(r.amount || r.amountPaid || 0) * 100) };
      delete saved.amount; delete saved.amountPaid;
      return saved;
    }
    const records = getJson('rentRecords');
    const record = { ...r, amountPaise: Number.isSafeInteger(r.amountPaise) ? r.amountPaise : Math.round(Number(r.amount || r.amountPaid || 0) * 100) };
    delete record.amount; delete record.amountPaid;
    records.unshift(record);
    saveJson('rentRecords', records);
    return record;
  },

  // Documents
  getDocuments(tenancyId, role, userId) {
    let docs;
    if (useSqlite) {
      if (tenancyId) {
        docs = sqliteDb.prepare('SELECT * FROM documents WHERE tenancyId = ?').all(tenancyId);
      } else {
        docs = sqliteDb.prepare('SELECT * FROM documents').all();
      }
    } else {
      const all = getJson('documents');
      docs = tenancyId ? all.filter(d => d.tenancyId === tenancyId) : all;
    }

    if (role === 'landlord' || role === 'tenant') {
      return docs.filter(d => d.accessScope === 'mutual' || d.uploadedBy === userId || d.uploaderUid === userId);
    }
    if (role === 'advocate') {
      return docs.filter(d => d.accessScope === 'advocate_review' || d.uploadedBy === userId || d.uploaderUid === userId);
    }
    return docs;
  },

  getDocumentById(id) {
    if (useSqlite) {
      return sqliteDb.prepare('SELECT * FROM documents WHERE id = ? OR documentId = ?').get(id, id) || null;
    }
    return getJson('documents').find(d => d.id === id || d.documentId === id) || null;
  },

  createDocument(d) {
    if (useSqlite) {
      sqliteDb.prepare(`
        INSERT INTO documents (id, documentId, tenancyId, name, category, accessScope, uploadedBy, uploadedByRole, uploaderUid, uploaderRole, fileSize, fileSizeBytes, mimeType, verified, serverPromoted, binaryVerified, sha256Hash, storagePath, createdAt)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        d.id, d.documentId, d.tenancyId, d.name, d.category, d.accessScope,
        d.uploadedBy, d.uploadedByRole, d.uploaderUid, d.uploaderRole,
        d.fileSize, Number(d.fileSizeBytes) || 0, d.mimeType || 'application/pdf',
        d.verified ? 1 : 0, d.serverPromoted ? 1 : 0, d.binaryVerified ? 1 : 0,
        d.sha256Hash || '', d.storagePath || null, d.createdAt || new Date().toISOString()
      );
      return d;
    }
    const docs = getJson('documents');
    docs.unshift(d);
    saveJson('documents', docs);
    return d;
  },

  updateDocumentScope(id, newScope) {
    if (useSqlite) {
      sqliteDb.prepare('UPDATE documents SET accessScope = ? WHERE id = ? OR documentId = ?').run(newScope, id, id);
      return this.getDocumentById(id);
    }
    const docs = getJson('documents');
    const d = docs.find(item => item.id === id || item.documentId === id);
    if (d) {
      d.accessScope = newScope;
      saveJson('documents', docs);
    }
    return d;
  },

  deleteDocument(id) {
    if (useSqlite) {
      sqliteDb.prepare('DELETE FROM documents WHERE id = ? OR documentId = ?').run(id, id);
      return true;
    }
    let docs = getJson('documents');
    docs = docs.filter(item => item.id !== id && item.documentId !== id);
    saveJson('documents', docs);
    return true;
  },

  // Notifications
  getNotifications(userId) {
    if (useSqlite) {
      if (userId) return sqliteDb.prepare('SELECT * FROM notifications WHERE userId = ? ORDER BY createdAt DESC').all(userId);
      return sqliteDb.prepare('SELECT * FROM notifications ORDER BY createdAt DESC').all();
    }
    const notifs = getJson('notifications');
    if (userId) return notifs.filter(n => n.userId === userId);
    return notifs;
  },

  createNotification(n) {
    if (useSqlite) {
      sqliteDb.prepare(`
        INSERT INTO notifications (id, tenancyId, userId, senderId, title, message, type, read, createdAt)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        n.id, n.tenancyId, n.userId, n.senderId || 'system',
        n.title, n.message, n.type || 'system',
        n.read ? 1 : 0, n.createdAt || new Date().toISOString()
      );
      return n;
    }
    const notifs = getJson('notifications');
    notifs.unshift(n);
    saveJson('notifications', notifs);
    return n;
  },

  markNotificationRead(id) {
    if (useSqlite) {
      sqliteDb.prepare('UPDATE notifications SET read = 1 WHERE id = ?').run(id);
      return true;
    }
    const notifs = getJson('notifications');
    const n = notifs.find(item => item.id === id);
    if (n) {
      n.read = true;
      saveJson('notifications', notifs);
    }
    return true;
  },

  // Advocate Queue
  getAdvocateQueue() {
    if (useSqlite) return sqliteDb.prepare('SELECT * FROM advocate_queue').all();
    return getJson('advocateQueue');
  },

  createAdvocateQueueItem(item) {
    if (useSqlite) {
      sqliteDb.prepare(`
        INSERT OR REPLACE INTO advocate_queue (id, tenancyId, assignedAdvocateId, title, landlordName, tenantName, status, reviewNotes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        item.id,
        item.tenancyId,
        item.assignedAdvocateId,
        item.title,
        item.landlordName || '',
        item.tenantName || '',
        item.status || 'awaiting_review',
        item.reviewNotes || ''
      );
      return item;
    }
    const queue = getJson('advocateQueue').filter(q => q.id !== item.id);
    queue.push(item);
    saveJson('advocateQueue', queue);
    return item;
  },

  recordAdvocateReview(caseId, decision, notes) {
    const status = decision === 'changes_requested' ? 'changes_requested' : 'review_recorded';
    if (useSqlite) {
      sqliteDb.prepare('UPDATE advocate_queue SET status = ?, reviewNotes = ? WHERE id = ? OR tenancyId = ?')
        .run(status, notes || '', caseId, caseId);
      return sqliteDb.prepare('SELECT * FROM advocate_queue WHERE id = ? OR tenancyId = ?').get(caseId, caseId) || null;
    }
    const queue = getJson('advocateQueue');
    const item = queue.find(c => c.id === caseId || c.tenancyId === caseId);
    if (!item) return null;
    item.status = status;
    item.reviewNotes = notes || '';
    saveJson('advocateQueue', queue);
    return item;
  },

  recordConsent(consent) {
    const record = { ...consent, id: consent.id || `consent-${crypto.randomUUID()}`, withdrawnAt: null };
    if (useSqlite) {
      sqliteDb.prepare('INSERT INTO consent_records (id, uid, purpose, policyVersion, acceptedAt, withdrawnAt) VALUES (?, ?, ?, ?, ?, NULL)')
        .run(record.id, record.uid, record.purpose, record.policyVersion, record.acceptedAt);
      return record;
    }
    const rows = getJson('consentRecords');
    rows.unshift(record);
    saveJson('consentRecords', rows);
    return record;
  },

  getConsentRecords(uid) {
    if (useSqlite) return sqliteDb.prepare('SELECT * FROM consent_records WHERE uid = ? ORDER BY acceptedAt DESC').all(uid);
    return getJson('consentRecords').filter(row => row.uid === uid);
  },

  withdrawConsent(uid, purpose, withdrawnAt) {
    if (useSqlite) return sqliteDb.prepare('UPDATE consent_records SET withdrawnAt = ? WHERE uid = ? AND purpose = ? AND withdrawnAt IS NULL').run(withdrawnAt, uid, purpose).changes;
    const rows = getJson('consentRecords');
    let count = 0;
    for (const row of rows) if (row.uid === uid && row.purpose === purpose && !row.withdrawnAt) { row.withdrawnAt = withdrawnAt; count += 1; }
    saveJson('consentRecords', rows);
    return count;
  },

  getAuditLogsForActor(uid) {
    if (useSqlite) return sqliteDb.prepare('SELECT * FROM audit_logs WHERE actorUid = ? ORDER BY rowid').all(uid);
    return getJson('auditLogs').filter(row => row.actorUid === uid);
  },

  deleteUserPrivateData(uid) {
    let retainedDocs;
    let deletedDocs;
    if (useSqlite) {
      sqliteDb.exec('BEGIN IMMEDIATE');
      try {
        const owned = sqliteDb.prepare('SELECT * FROM documents WHERE uploadedBy = ? OR uploaderUid = ?').all(uid, uid);
        const evidenceIds = new Set(sqliteDb.prepare('SELECT DISTINCT documentId FROM condition_evidence').all().map(row => row.documentId));
        retainedDocs = owned.filter(doc => evidenceIds.has(doc.documentId) || evidenceIds.has(doc.id));
        deletedDocs = owned.filter(doc => !retainedDocs.includes(doc));
        const anonymize = sqliteDb.prepare("UPDATE documents SET uploadedBy = 'anonymized', uploadedByRole = 'anonymized', uploaderUid = 'anonymized', uploaderRole = 'anonymized' WHERE id = ?");
        const remove = sqliteDb.prepare('DELETE FROM documents WHERE id = ?');
        for (const doc of retainedDocs) anonymize.run(doc.id);
        for (const doc of deletedDocs) remove.run(doc.id);
        sqliteDb.prepare("UPDATE condition_evidence SET createdBy = 'anonymized' WHERE createdBy = ?").run(uid);
        sqliteDb.prepare("UPDATE condition_reports SET createdBy = 'anonymized' WHERE createdBy = ?").run(uid);
        sqliteDb.prepare('DELETE FROM notifications WHERE userId = ?').run(uid);
        sqliteDb.prepare("UPDATE tenancies SET tenantName = 'Deleted account', tenantEmail = 'deleted@example.invalid', tenantPhone = '' WHERE tenantId = ?").run(uid);
        sqliteDb.prepare("UPDATE tenancies SET landlordName = 'Deleted account', landlordEmail = 'deleted@example.invalid' WHERE landlordId = ?").run(uid);
        sqliteDb.prepare("UPDATE users SET displayName = 'Deleted account', email = ?, passwordHash = ?, phone = '', role = 'tenant', verifiedAdvocate = 0, barRegistrationNo = NULL, token_version = COALESCE(token_version, 0) + 1 WHERE uid = ?")
          .run(`deleted+${uid}@invalid.local`, `disabled$${crypto.randomUUID()}`, uid);
        sqliteDb.exec('COMMIT');
      } catch (error) {
        sqliteDb.exec('ROLLBACK');
        throw error;
      }
      return { deletedDocuments: deletedDocs, retainedEvidenceDocumentCount: retainedDocs.length };
    }
    const allDocuments = getJson('documents');
    const owned = allDocuments.filter(doc => doc.uploadedBy === uid || doc.uploaderUid === uid);
    const evidenceRows = getJson('conditionEvidence');
    const evidenceIds = new Set(evidenceRows.map(row => row.documentId));
    const retained = owned.filter(doc => evidenceIds.has(doc.documentId) || evidenceIds.has(doc.id));
    const deleted = owned.filter(doc => !retained.includes(doc));
    for (const doc of retained) Object.assign(doc, { uploadedBy: 'anonymized', uploadedByRole: 'anonymized', uploaderUid: 'anonymized', uploaderRole: 'anonymized' });
    saveJson('documents', allDocuments.filter(doc => !deleted.includes(doc)));
    saveJson('conditionEvidence', evidenceRows.map(row => row.createdBy === uid ? { ...row, createdBy: 'anonymized' } : row));
    saveJson('conditionReports', getJson('conditionReports').map(report => report.createdBy === uid ? { ...report, createdBy: 'anonymized' } : report));
    saveJson('notifications', getJson('notifications').filter(note => note.userId !== uid));
    const tenancies = getJson('tenancies');
    for (const row of tenancies) {
      if (row.tenantId === uid) { row.tenantName = 'Deleted account'; row.tenantEmail = 'deleted@example.invalid'; row.tenantPhone = ''; }
      if (row.landlordId === uid) { row.landlordName = 'Deleted account'; row.landlordEmail = 'deleted@example.invalid'; }
    }
    saveJson('tenancies', tenancies);
    const users = getJson('users');
    const user = users.find(row => row.uid === uid);
    if (user) Object.assign(user, { displayName: 'Deleted account', email: `deleted+${uid}@invalid.local`, passwordHash: `disabled$${crypto.randomUUID()}`, phone: '', role: 'tenant', verifiedAdvocate: false, barRegistrationNo: null, token_version: Number(user.token_version || 0) + 1 });
    saveJson('users', users);
    return { deletedDocuments: deleted, retainedEvidenceDocumentCount: retained.length };
  },

  createConditionReport(report) {
    if (useSqlite) {
      sqliteDb.prepare('INSERT INTO condition_reports (id, tenancyId, reportType, createdBy, status, createdAt) VALUES (?, ?, ?, ?, ?, ?)')
        .run(report.id, report.tenancyId, report.reportType, report.createdBy, 'draft', report.createdAt);
      return this.getConditionReportById(report.id);
    }
    const rows = getJson('conditionReports');
    rows.unshift({ ...report, status: 'draft', tenantConfirmedAt: null, landlordConfirmedAt: null, lockedAt: null });
    saveJson('conditionReports', rows);
    return rows[0];
  },

  getConditionReportById(id) {
    if (useSqlite) return sqliteDb.prepare('SELECT * FROM condition_reports WHERE id = ?').get(id) || null;
    return getJson('conditionReports').find(row => row.id === id) || null;
  },

  getConditionReportsByTenancy(tenancyId) {
    if (useSqlite) return sqliteDb.prepare('SELECT * FROM condition_reports WHERE tenancyId = ? ORDER BY createdAt DESC').all(tenancyId);
    return getJson('conditionReports').filter(row => row.tenancyId === tenancyId);
  },

  addConditionItem(item) {
    if (useSqlite) {
      sqliteDb.prepare('INSERT INTO condition_items (id, reportId, room, notes, meterReadings, inventory, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .run(item.id, item.reportId, item.room, item.notes, JSON.stringify(item.meterReadings), JSON.stringify(item.inventory), item.createdAt);
      return item;
    }
    const rows = getJson('conditionItems');
    rows.unshift(item);
    saveJson('conditionItems', rows);
    return item;
  },

  getConditionItems(reportId) {
    if (useSqlite) return sqliteDb.prepare('SELECT * FROM condition_items WHERE reportId = ? ORDER BY createdAt').all(reportId).map(row => ({ ...row, meterReadings: JSON.parse(String(row.meterReadings)), inventory: JSON.parse(String(row.inventory)) }));
    return getJson('conditionItems').filter(row => row.reportId === reportId);
  },

  confirmConditionReport(reportId, party, timestamp) {
    const column = party === 'tenant' ? 'tenantConfirmedAt' : 'landlordConfirmedAt';
    if (useSqlite) {
      sqliteDb.prepare(`UPDATE condition_reports SET ${column} = ?, status = CASE WHEN ${party === 'tenant' ? 'landlordConfirmedAt' : 'tenantConfirmedAt'} IS NOT NULL THEN 'locked' ELSE status END,
        lockedAt = CASE WHEN ${party === 'tenant' ? 'landlordConfirmedAt' : 'tenantConfirmedAt'} IS NOT NULL THEN ? ELSE lockedAt END WHERE id = ?`).run(timestamp, timestamp, reportId);
      return this.getConditionReportById(reportId);
    }
    const reports = getJson('conditionReports');
    const report = reports.find(row => row.id === reportId);
    if (!report) return null;
    report[column] = timestamp;
    const other = party === 'tenant' ? 'landlordConfirmedAt' : 'tenantConfirmedAt';
    if (report[other]) { report.status = 'locked'; report.lockedAt = timestamp; }
    saveJson('conditionReports', reports);
    return report;
  },

  addConditionEvidence(evidence) {
    if (useSqlite) sqliteDb.prepare('INSERT INTO condition_evidence (id, reportId, documentId, fileHash, serverTimestamp, createdBy) VALUES (?, ?, ?, ?, ?, ?)')
      .run(evidence.id, evidence.reportId, evidence.documentId, evidence.fileHash, evidence.serverTimestamp, evidence.createdBy);
    else { const rows = getJson('conditionEvidence'); rows.unshift(evidence); saveJson('conditionEvidence', rows); }
    return evidence;
  },

  getConditionEvidence(reportId) {
    if (useSqlite) return sqliteDb.prepare('SELECT * FROM condition_evidence WHERE reportId = ? ORDER BY serverTimestamp').all(reportId);
    return getJson('conditionEvidence').filter(row => row.reportId === reportId);
  },

  createDepositClock(clock) {
    if (useSqlite) {
      sqliteDb.prepare('INSERT INTO deposit_clocks (id, tenancyId, createdBy, moveOutDate, dueDate, status, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .run(clock.id, clock.tenancyId, clock.createdBy, clock.moveOutDate, clock.dueDate, 'open', clock.createdAt);
      return this.getDepositClockByTenancy(clock.tenancyId);
    }
    const rows = getJson('depositClocks');
    rows.unshift({ ...clock, status: 'open', closedAt: null });
    saveJson('depositClocks', rows);
    return rows[0];
  },

  getDepositClockByTenancy(tenancyId) {
    if (useSqlite) return sqliteDb.prepare('SELECT * FROM deposit_clocks WHERE tenancyId = ?').get(tenancyId) || null;
    return getJson('depositClocks').find(row => row.tenancyId === tenancyId) || null;
  },

  getDepositClockById(id) {
    if (useSqlite) return sqliteDb.prepare('SELECT * FROM deposit_clocks WHERE id = ?').get(id) || null;
    return getJson('depositClocks').find(row => row.id === id) || null;
  },

  addDepositDeduction(deduction) {
    if (useSqlite) sqliteDb.prepare('INSERT INTO deposit_deductions (id, clockId, createdBy, description, amountPaise, status, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(deduction.id, deduction.clockId, deduction.createdBy, deduction.description, deduction.amountPaise, 'proposed', deduction.createdAt);
    else { const rows = getJson('depositDeductions'); rows.unshift(deduction); saveJson('depositDeductions', rows); }
    return deduction;
  },

  getDepositDeductions(clockId) {
    if (useSqlite) return sqliteDb.prepare('SELECT * FROM deposit_deductions WHERE clockId = ? ORDER BY createdAt').all(clockId);
    return getJson('depositDeductions').filter(row => row.clockId === clockId);
  },

  getDepositDeductionById(id) {
    if (useSqlite) return sqliteDb.prepare('SELECT * FROM deposit_deductions WHERE id = ?').get(id) || null;
    return getJson('depositDeductions').find(row => row.id === id) || null;
  },

  respondDepositDeduction(id, uid, decision, timestamp) {
    if (useSqlite) {
      const result = sqliteDb.prepare("UPDATE deposit_deductions SET status = ?, respondedBy = ?, respondedAt = ? WHERE id = ? AND status = 'proposed'")
        .run(decision, uid, timestamp, id);
      return result.changes ? this.getDepositDeductionById(id) : null;
    }
    const rows = getJson('depositDeductions');
    const row = rows.find(item => item.id === id && item.status === 'proposed');
    if (!row) return null;
    row.status = decision;
    row.respondedBy = uid;
    row.respondedAt = timestamp;
    saveJson('depositDeductions', rows);
    return row;
  },

  // Legal Notices & Section 22F(3) Rent Authority Applications
  createLegalNotice(notice) {
    if (useSqlite) {
      sqliteDb.prepare(`
        INSERT INTO legal_notices (id, tenancyId, createdBy, noticeType, subject, bodyText, voiceTranscriptHi, status, advocateNotes, createdAt)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        notice.id, notice.tenancyId, notice.createdBy, notice.noticeType, notice.subject,
        notice.bodyText, notice.voiceTranscriptHi || '', notice.status || 'submitted_for_review',
        '', notice.createdAt
      );
      return this.getLegalNoticeById(notice.id);
    }
    const rows = getJson('legalNotices');
    rows.unshift(notice);
    saveJson('legalNotices', rows);
    return notice;
  },

  getLegalNoticesByTenancy(tenancyId) {
    if (useSqlite) return sqliteDb.prepare('SELECT * FROM legal_notices WHERE tenancyId = ? ORDER BY createdAt DESC').all(tenancyId);
    return getJson('legalNotices').filter(row => row.tenancyId === tenancyId);
  },

  getLegalNoticeById(id) {
    if (useSqlite) return sqliteDb.prepare('SELECT * FROM legal_notices WHERE id = ?').get(id) || null;
    return getJson('legalNotices').find(row => row.id === id) || null;
  },

  reviewLegalNotice(id, reviewerUid, status, advocateNotes) {
    const reviewedAt = new Date().toISOString();
    if (useSqlite) {
      sqliteDb.prepare('UPDATE legal_notices SET status = ?, advocateNotes = ?, reviewedBy = ?, reviewedAt = ? WHERE id = ?')
        .run(status, advocateNotes || '', reviewerUid, reviewedAt, id);
      return this.getLegalNoticeById(id);
    }
    const rows = getJson('legalNotices');
    const row = rows.find(item => item.id === id);
    if (!row) return null;
    row.status = status;
    row.advocateNotes = advocateNotes || '';
    row.reviewedBy = reviewerUid;
    row.reviewedAt = reviewedAt;
    saveJson('legalNotices', rows);
    return row;
  },

  // Mediation Room Messages
  createMediationMessage(msg) {
    if (useSqlite) {
      sqliteDb.prepare(`
        INSERT INTO mediation_messages (id, tenancyId, senderUid, senderName, senderRole, message, language, createdAt)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(msg.id, msg.tenancyId, msg.senderUid, msg.senderName, msg.senderRole, msg.message, msg.language || 'en', msg.createdAt);
      return msg;
    }
    const rows = getJson('mediationMessages');
    rows.push(msg);
    saveJson('mediationMessages', rows);
    return msg;
  },

  getMediationMessages(tenancyId) {
    if (useSqlite) return sqliteDb.prepare('SELECT * FROM mediation_messages WHERE tenancyId = ? ORDER BY createdAt ASC').all(tenancyId);
    return getJson('mediationMessages').filter(row => row.tenancyId === tenancyId);
  },

  getDatabaseOverview() {
    const tableNames = ['users', 'properties', 'tenancies', 'rent_records', 'documents', 'advocate_queue', 'condition_reports', 'legal_notices', 'mediation_messages', 'audit_logs'];
    if (!useSqlite) return { engine: 'JSON fallback', tables: [] };
    const tables = tableNames.map((name) => {
      const count = sqliteDb.prepare(`SELECT COUNT(*) as c FROM ${name}`).get().c;
      let rows = sqliteDb.prepare(`SELECT * FROM ${name} LIMIT 25`).all();
      if (name === 'users') {
        rows = rows.map(({ passwordHash: _passwordHash, ...rest }) => rest);
      } else if (name === 'documents') {
        rows = rows.map(({ storagePath: _storagePath, ...rest }) => rest);
      }
      return { name, count, rows };
    });
    return { engine: 'Oracle VM Native SQLite (WAL mode)', dbFile: DB_FILE, tables };
  },

  // Audit logs
  getRecentAuditLogs(limit = 50) {
    const bounded = Math.max(1, Math.min(Number.isInteger(limit) ? limit : 50, 100));
    if (useSqlite) return sqliteDb.prepare('SELECT id, action, actorUid, targetId, jurisdiction, timestamp, previousHash, entryHash FROM audit_logs ORDER BY rowid DESC LIMIT ?').all(bounded);
    return getJson('auditLogs').slice(0, bounded).map(({ id, action, actorUid, targetId, jurisdiction, timestamp, previousHash, entryHash }) => ({ id, action, actorUid, targetId, jurisdiction, timestamp, previousHash, entryHash }));
  },

  verifyAuditLogChain() {
    if (!useSqlite) return { chainComplete: false, validHashes: false, checked: 0, legacyRows: getJson('auditLogs').length, firstInvalidId: null };
    const rows = sqliteDb.prepare('SELECT id, action, actorUid, targetId, details, jurisdiction, timestamp, previousHash, entryHash FROM audit_logs ORDER BY rowid ASC').all();
    let previousHash = 'GENESIS';
    let legacyRows = 0;
    let validHashes = true;
    let chainConnected = true;
    let firstInvalidId = null;
    let checked = 0;
    for (const row of rows) {
      if (!row.entryHash || !row.previousHash) {
        legacyRows += 1;
        chainConnected = false;
        continue;
      }
      const canonical = JSON.stringify({ id: row.id, action: row.action, actorUid: row.actorUid || 'system', targetId: row.targetId || '', details: row.details || '', jurisdiction: row.jurisdiction || 'Rajasthan', timestamp: row.timestamp, previousHash: row.previousHash });
      const expected = crypto.createHash('sha256').update(canonical).digest('hex');
      checked += 1;
      if (expected !== row.entryHash || (chainConnected && row.previousHash !== previousHash)) {
        validHashes = false;
        firstInvalidId ||= row.id;
      }
      previousHash = String(row.entryHash);
      chainConnected = true;
    }
    return { chainComplete: validHashes && legacyRows === 0, validHashes, checked, legacyRows, firstInvalidId };
  },

  recordAuditLog(log) {
    const logId = log.id || `audit-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const detailsStr = typeof log.details === 'object' ? JSON.stringify(log.details) : String(log.details || '');
    if (useSqlite) {
      const previousHash = sqliteDb.prepare('SELECT entryHash FROM audit_logs ORDER BY rowid DESC LIMIT 1').get()?.entryHash || 'GENESIS';
      const timestamp = log.timestamp || new Date().toISOString();
      const actorUid = log.actorUid || 'system';
      const targetId = log.targetId ? String(log.targetId).slice(0, 100) : '';
      const jurisdiction = log.jurisdiction || 'Rajasthan';
      const canonical = JSON.stringify({ id: logId, action: log.action, actorUid, targetId, details: detailsStr, jurisdiction, timestamp, previousHash });
      const entryHash = crypto.createHash('sha256').update(canonical).digest('hex');
      sqliteDb.prepare(`
        INSERT INTO audit_logs (id, action, actorUid, targetId, details, jurisdiction, timestamp, previousHash, entryHash)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        logId, log.action, actorUid, targetId, detailsStr, jurisdiction, timestamp, previousHash, entryHash
      );
      return logId;
    }
    const logs = getJson('auditLogs');
    const previous = logs[0]?.entryHash || 'GENESIS';
    const record = { ...log, id: logId, details: log.details, previousHash: previous };
    record.entryHash = require('crypto').createHash('sha256').update(`${previous}\n${JSON.stringify(record)}`).digest('hex');
    logs.unshift(record);
    saveJson('auditLogs', logs);
    return logId;
  },

  addWaitlistNotification({ moduleId, moduleTitle, email }) {
    const id = `waitlist-${crypto.randomUUID()}`;
    const createdAt = new Date().toISOString();
    if (useSqlite) {
      sqliteDb.prepare(`
        INSERT INTO waitlist_notifications (id, moduleId, moduleTitle, email, createdAt)
        VALUES (?, ?, ?, ?, ?)
      `).run(id, moduleId, moduleTitle || moduleId, email, createdAt);
      return { id, moduleId, moduleTitle, email, createdAt };
    }
    const items = getJson('waitlistNotifications');
    const entry = { id, moduleId, moduleTitle, email, createdAt };
    items.unshift(entry);
    saveJson('waitlistNotifications', items);
    return entry;
  }
};
