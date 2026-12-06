const crypto = require('crypto');

function getConfig() {
  const endpoint = (process.env.OCI_S3_ENDPOINT || '').replace(/\/+$/, '');
  const bucket = process.env.OCI_BUCKET || 'nyaayos-vault';
  const region = process.env.OCI_REGION || 'ap-hyderabad-1';
  const accessKey = process.env.OCI_S3_ACCESS_KEY || '';
  const secretKey = process.env.OCI_S3_SECRET_KEY || '';
  return { endpoint, bucket, region, accessKey, secretKey, enabled: Boolean(endpoint && accessKey && secretKey) };
}

function hmac(key, data, encoding) {
  return crypto.createHmac('sha256', key).update(data, 'utf8').digest(encoding);
}

function sha256Hex(data) {
  return crypto.createHash('sha256').update(data).digest('hex');
}

function signRequest({ method, objectKey, payload = Buffer.alloc(0), contentType = 'application/octet-stream' }) {
  const cfg = getConfig();
  if (!cfg.enabled) throw new Error('OCI Object Storage is not configured.');

  const urlObj = new URL(`${cfg.endpoint}/${cfg.bucket}/${encodeURIComponent(objectKey)}`);
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);
  const payloadHash = sha256Hex(payload);

  const canonicalHeaders =
    (method === 'PUT' ? `content-type:${contentType}\n` : '') +
    `host:${urlObj.host}\n` +
    `x-amz-content-sha256:${payloadHash}\n` +
    `x-amz-date:${amzDate}\n`;

  const signedHeaders =
    (method === 'PUT' ? 'content-type;' : '') +
    'host;x-amz-content-sha256;x-amz-date';

  const canonicalRequest = [
    method,
    urlObj.pathname,
    '',
    canonicalHeaders,
    signedHeaders,
    payloadHash
  ].join('\n');

  const credentialScope = `${dateStamp}/${cfg.region}/s3/aws4_request`;
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest)
  ].join('\n');

  const kDate = hmac(`AWS4${cfg.secretKey}`, dateStamp);
  const kRegion = hmac(kDate, cfg.region);
  const kService = hmac(kRegion, 's3');
  const kSigning = hmac(kService, 'aws4_request');
  const signature = hmac(kSigning, stringToSign, 'hex');

  const authorization = `AWS4-HMAC-SHA256 Credential=${cfg.accessKey}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const headers = {
    'x-amz-date': amzDate,
    'x-amz-content-sha256': payloadHash,
    Authorization: authorization
  };
  if (method === 'PUT') headers['Content-Type'] = contentType;

  return { url: urlObj.toString(), headers };
}

async function putObject(objectKey, buffer, contentType = 'application/pdf') {
  const { url, headers } = signRequest({ method: 'PUT', objectKey, payload: buffer, contentType });
  const res = await fetch(url, { method: 'PUT', headers, body: buffer });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`OCI Object Storage PUT failed (${res.status}): ${errText}`);
  }
  return { objectKey, etag: res.headers.get('etag') || '' };
}

async function getObjectBuffer(objectKey) {
  const { url, headers } = signRequest({ method: 'GET', objectKey });
  const res = await fetch(url, { method: 'GET', headers });
  if (!res.ok) return null;
  const arr = await res.arrayBuffer();
  return Buffer.from(arr);
}

module.exports = {
  isConfigured: () => getConfig().enabled,
  putObject,
  getObjectBuffer
};
