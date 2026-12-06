'use strict';

const fs = require('node:fs');
const path = require('node:path');

const dist = path.resolve(__dirname, '..', 'dist');
const assets = path.join(dist, 'assets');
if (!fs.existsSync(assets)) throw new Error('Production assets are missing; run npm run build first.');

const appBundles = fs.readdirSync(assets)
  .filter(name => name.endsWith('.js') && !name.startsWith('vendor-'));
const forbidden = /mock|demo|simulat|preview|escrow|kyc|otp|police verification/i;
const hits = [];
for (const name of appBundles) {
  const content = fs.readFileSync(path.join(assets, name), 'utf8');
  if (forbidden.test(content)) hits.push(name);
}

const previewChunkNames = appBundles.filter(name => /AdminScreen|AdvocateWorkspace|DesignSystem|CreateTenancyWizard|TenantDashboard|LandlordDashboard|SignInScreen|RegisterScreen/i.test(name));
if (previewChunkNames.length) hits.push(...previewChunkNames);
if (hits.length) {
  for (const name of [...new Set(hits)]) console.error(`Production preview marker/chunk: ${name}`);
  process.exitCode = 1;
} else {
  console.log(`Production bundle check passed: ${appBundles.length} app JS assets contain no preview/simulation markers.`);
}
