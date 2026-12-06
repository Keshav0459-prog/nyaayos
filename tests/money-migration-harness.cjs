const assert = require('node:assert/strict');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const dataDir = process.env.NYAAYOS_MIGRATION_DATA_DIR;
if (!dataDir) throw new Error('A temporary migration data directory is required.');
process.env.DATA_DIR = dataDir;
process.env.SEED_DEMO = '1';
const dbModulePath = require.resolve('../server/db.js');
let db = require(dbModulePath);
assert.equal(db.getTenancyById('tenancy-demo-402').monthlyRentPaise, 1850000);
db.close();

const sqlite = new DatabaseSync(path.join(dataDir, 'nyaayos.sqlite3'));
sqlite.exec(`
  ALTER TABLE tenancies DROP COLUMN monthlyRentPaise;
  ALTER TABLE tenancies DROP COLUMN securityDepositPaise;
  ALTER TABLE tenancies DROP COLUMN maintenanceChargesPaise;
  ALTER TABLE properties DROP COLUMN monthlyRentPaise;
  ALTER TABLE properties DROP COLUMN securityDepositPaise;
  ALTER TABLE rent_records DROP COLUMN amountPaise;
  ALTER TABLE tenancies ADD COLUMN monthlyRent REAL;
  ALTER TABLE tenancies ADD COLUMN securityDeposit REAL;
  ALTER TABLE tenancies ADD COLUMN maintenanceCharges REAL;
  ALTER TABLE properties ADD COLUMN monthlyRent REAL;
  ALTER TABLE properties ADD COLUMN securityDeposit REAL;
  ALTER TABLE rent_records ADD COLUMN amount REAL;
  UPDATE tenancies SET monthlyRent = 12543.21, securityDeposit = 459.87, maintenanceCharges = 23.45 WHERE id = 'tenancy-demo-402';
  UPDATE properties SET monthlyRent = 22222.22, securityDeposit = 111.11 WHERE id = 'prop-demo-1';
  UPDATE rent_records SET amount = 123.45 WHERE id = 'rec-2025-01';
`);
sqlite.close();

delete require.cache[dbModulePath];
db = require(dbModulePath);
const tenancy = db.getTenancyById('tenancy-demo-402');
const property = db.getProperties('demo-landlord-mehta').find(item => item.id === 'prop-demo-1');
const rentRecord = db.getRentRecords('tenancy-demo-402').find(item => item.id === 'rec-2025-01');
assert.equal(tenancy.monthlyRentPaise, 1254321);
assert.equal(tenancy.securityDepositPaise, 45987);
assert.equal(tenancy.maintenanceChargesPaise, 2345);
assert.equal(property.monthlyRentPaise, 2222222);
assert.equal(property.securityDepositPaise, 11111);
assert.equal(rentRecord.amountPaise, 12345);
db.close();
const inspect = new DatabaseSync(path.join(dataDir, 'nyaayos.sqlite3'));
for (const [table, legacyColumn] of [['tenancies', 'monthlyRent'], ['tenancies', 'securityDeposit'], ['tenancies', 'maintenanceCharges'], ['properties', 'monthlyRent'], ['properties', 'securityDeposit'], ['rent_records', 'amount']]) {
  assert.equal(inspect.prepare(`PRAGMA table_info(${table})`).all().some(item => item.name === legacyColumn), false, `${table}.${legacyColumn} should be removed after migration`);
}
inspect.close();
process.stdout.write(`monthly rent ${tenancy.monthlyRentPaise}, deposit ${tenancy.securityDepositPaise}, maintenance ${tenancy.maintenanceChargesPaise}, property rent ${property.monthlyRentPaise}, rent record ${rentRecord.amountPaise}\n`);
