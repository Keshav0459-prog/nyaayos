#!/usr/bin/env node
'use strict';

/**
 * Migrates all SQLite tables and rows from NyaayOS-VM SQLite into
 * Oracle Autonomous AI Database (NYAAYOSDB) via oracledb Thin Mode (TLS).
 */

const oracledb = require('oracledb');
const db = require('../server/db');

const connectString = process.env.ORACLE_ADB_CONNECT_STRING;
const user = process.env.ORACLE_ADB_USER || 'ADMIN';
const password = process.env.ORACLE_ADB_PASSWORD;

if (!connectString || !password) {
  console.error('Set ORACLE_ADB_CONNECT_STRING and ORACLE_ADB_PASSWORD env vars.');
  process.exit(1);
}

const DDL = [
  `CREATE TABLE nyaayos_users (
    uid_pk VARCHAR2(128) PRIMARY KEY,
    display_name VARCHAR2(255),
    email VARCHAR2(255) UNIQUE NOT NULL,
    phone VARCHAR2(64),
    role VARCHAR2(32) NOT NULL,
    agent_status VARCHAR2(32),
    verified_advocate NUMBER(1) DEFAULT 0,
    bar_reg_no VARCHAR2(128),
    jurisdiction VARCHAR2(64),
    created_at VARCHAR2(64)
  )`,
  `CREATE TABLE nyaayos_properties (
    id VARCHAR2(128) PRIMARY KEY,
    owner_id VARCHAR2(128) NOT NULL,
    name VARCHAR2(255) NOT NULL,
    address VARCHAR2(500),
    city VARCHAR2(100),
    pincode VARCHAR2(20),
    property_type VARCHAR2(100),
    monthly_rent_paise NUMBER(15),
    security_deposit_paise NUMBER(15),
    status VARCHAR2(64),
    active_tenancy_id VARCHAR2(128),
    current_tenant_name VARCHAR2(255),
    created_at VARCHAR2(64)
  )`,
  `CREATE TABLE nyaayos_tenancies (
    id VARCHAR2(128) PRIMARY KEY,
    property_id VARCHAR2(128),
    landlord_id VARCHAR2(128),
    tenant_id VARCHAR2(128),
    assigned_advocate_id VARCHAR2(128),
    property_name VARCHAR2(255),
    property_address VARCHAR2(500),
    city VARCHAR2(100),
    tenant_name VARCHAR2(255),
    tenant_email VARCHAR2(255),
    landlord_name VARCHAR2(255),
    landlord_email VARCHAR2(255),
    monthly_rent_paise NUMBER(15),
    security_deposit_paise NUMBER(15),
    status VARCHAR2(64),
    agreement_status VARCHAR2(255),
    dispute_status VARCHAR2(500),
    created_at VARCHAR2(64)
  )`,
  `CREATE TABLE nyaayos_rent_records (
    id VARCHAR2(128) PRIMARY KEY,
    tenancy_id VARCHAR2(128),
    tenant_id VARCHAR2(128),
    landlord_id VARCHAR2(128),
    billing_month VARCHAR2(64),
    amount_paise NUMBER(15),
    payment_date VARCHAR2(64),
    payment_mode VARCHAR2(100),
    reference_id VARCHAR2(128),
    status VARCHAR2(64),
    receipt_file VARCHAR2(255),
    receipt_hash VARCHAR2(128),
    created_at VARCHAR2(64)
  )`,
  `CREATE TABLE nyaayos_documents (
    id VARCHAR2(128) PRIMARY KEY,
    tenancy_id VARCHAR2(128),
    name VARCHAR2(255),
    category VARCHAR2(100),
    access_scope VARCHAR2(64),
    uploaded_by VARCHAR2(128),
    uploaded_by_role VARCHAR2(32),
    file_size_bytes NUMBER(15),
    mime_type VARCHAR2(100),
    sha256_hash VARCHAR2(128),
    oci_object_key VARCHAR2(255),
    created_at VARCHAR2(64)
  )`,
  `CREATE TABLE nyaayos_audit_logs (
    id VARCHAR2(128) PRIMARY KEY,
    action VARCHAR2(128),
    actor_uid VARCHAR2(128),
    target_id VARCHAR2(128),
    jurisdiction VARCHAR2(64),
    timestamp_iso VARCHAR2(64),
    entry_hash VARCHAR2(128)
  )`
];

(async () => {
  const conn = await oracledb.getConnection({ user, password, connectString });
  console.log('Connected to Oracle Autonomous AI Database (NYAAYOSDB)!');

  for (const sql of DDL) {
    try {
      await conn.execute(sql);
    } catch (err) {
      if (!String(err.message).includes('ORA-00955')) throw err;
    }
  }

  const overview = db.getDatabaseOverview();
  const getRows = (name) => overview.tables.find(t => t.name === name)?.rows || [];

  for (const u of getRows('users')) {
    await conn.execute(
      `MERGE INTO nyaayos_users t USING (SELECT :1 AS uid_pk FROM dual) s ON (t.uid_pk = s.uid_pk)
       WHEN NOT MATCHED THEN INSERT (uid_pk, display_name, email, phone, role, agent_status, verified_advocate, bar_reg_no, jurisdiction, created_at)
       VALUES (:2, :3, :4, :5, :6, :7, :8, :9, :10, :11)`,
      [u.uid, u.uid, u.displayName, u.email, u.phone || '', u.role, u.agentStatus || 'none', u.verifiedAdvocate ? 1 : 0, u.barRegistrationNo || null, u.jurisdiction || 'Rajasthan', u.createdAt]
    );
  }

  for (const p of getRows('properties')) {
    await conn.execute(
      `MERGE INTO nyaayos_properties t USING (SELECT :1 AS id FROM dual) s ON (t.id = s.id)
       WHEN NOT MATCHED THEN INSERT (id, owner_id, name, address, city, pincode, property_type, monthly_rent_paise, security_deposit_paise, status, active_tenancy_id, current_tenant_name, created_at)
       VALUES (:2, :3, :4, :5, :6, :7, :8, :9, :10, :11, :12, :13, :14)`,
      [p.id, p.id, p.ownerId, p.name, p.address || '', p.city || 'Jaipur', p.pincode || '', p.propertyType || '', p.monthlyRentPaise || 0, p.securityDepositPaise || 0, p.status || '', p.activeTenancyId || '', p.currentTenantName || '', p.createdAt]
    );
  }

  for (const t of getRows('tenancies')) {
    await conn.execute(
      `MERGE INTO nyaayos_tenancies tgt USING (SELECT :1 AS id FROM dual) s ON (tgt.id = s.id)
       WHEN NOT MATCHED THEN INSERT (id, property_id, landlord_id, tenant_id, assigned_advocate_id, property_name, property_address, city, tenant_name, tenant_email, landlord_name, landlord_email, monthly_rent_paise, security_deposit_paise, status, agreement_status, dispute_status, created_at)
       VALUES (:2, :3, :4, :5, :6, :7, :8, :9, :10, :11, :12, :13, :14, :15, :16, :17, :18, :19)`,
      [t.id, t.id, t.propertyId || '', t.landlordId || '', t.tenantId || '', t.assignedAdvocateId || null, t.propertyName || '', t.propertyAddress || '', t.city || 'Jaipur', t.tenantName || '', t.tenantEmail || '', t.landlordName || '', t.landlordEmail || '', t.monthlyRentPaise || 0, t.securityDepositPaise || 0, t.status || '', t.agreementStatus || '', t.disputeStatus || 'None', t.createdAt]
    );
  }

  for (const r of getRows('rent_records')) {
    await conn.execute(
      `MERGE INTO nyaayos_rent_records tgt USING (SELECT :1 AS id FROM dual) s ON (tgt.id = s.id)
       WHEN NOT MATCHED THEN INSERT (id, tenancy_id, tenant_id, landlord_id, billing_month, amount_paise, payment_date, payment_mode, reference_id, status, receipt_file, receipt_hash, created_at)
       VALUES (:2, :3, :4, :5, :6, :7, :8, :9, :10, :11, :12, :13, :14)`,
      [r.id, r.id, r.tenancyId || '', r.tenantId || '', r.landlordId || '', r.month || '', r.amountPaise || 0, r.paymentDate || '', r.paymentMode || '', r.referenceId || '', r.status || '', r.receiptFile || '', r.receiptHash || '', r.createdAt]
    );
  }

  for (const d of getRows('documents')) {
    await conn.execute(
      `MERGE INTO nyaayos_documents tgt USING (SELECT :1 AS id FROM dual) s ON (tgt.id = s.id)
       WHEN NOT MATCHED THEN INSERT (id, tenancy_id, name, category, access_scope, uploaded_by, uploaded_by_role, file_size_bytes, mime_type, sha256_hash, oci_object_key, created_at)
       VALUES (:2, :3, :4, :5, :6, :7, :8, :9, :10, :11, :12, :13)`,
      [d.id, d.id, d.tenancyId || '', d.name || '', d.category || '', d.accessScope || 'mutual', d.uploadedBy || '', d.uploadedByRole || '', d.fileSizeBytes || 0, d.mimeType || 'application/pdf', d.sha256Hash || '', d.name || '', d.createdAt]
    );
  }

  for (const a of getRows('audit_logs')) {
    await conn.execute(
      `MERGE INTO nyaayos_audit_logs tgt USING (SELECT :1 AS id FROM dual) s ON (tgt.id = s.id)
       WHEN NOT MATCHED THEN INSERT (id, action, actor_uid, target_id, jurisdiction, timestamp_iso, entry_hash)
       VALUES (:2, :3, :4, :5, :6, :7, :8)`,
      [a.id, a.id, a.action || '', a.actorUid || '', a.targetId || '', a.jurisdiction || 'Rajasthan', a.timestamp || '', a.entryHash || '']
    );
  }

  await conn.commit();
  console.log('Successfully migrated all NyaayOS tables & rows into Oracle Autonomous AI Database (NYAAYOSDB)!');
  await conn.close();
})().catch(err => {
  console.error('Oracle ADB Migration Error:', err);
  process.exit(1);
});
