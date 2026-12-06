import test from 'node:test';
import assert from 'node:assert/strict';
import { ApiError, apiRequest, formatPaise } from '../src/services/apiClient.js';

test('API client adds CSRF and same-origin credentials for mutations', async () => {
  const originalFetch = globalThis.fetch;
  let captured;
  globalThis.fetch = async (url, options) => {
    captured = { url, options };
    return { ok: true, json: async () => ({ success: true }) };
  };
  try {
    const result = await apiRequest('/api/example', { method: 'POST', body: JSON.stringify({ value: 1 }) });
    assert.deepEqual(result, { success: true });
    assert.equal(captured.options.headers.get('X-Requested-With'), 'XMLHttpRequest');
    assert.equal(captured.options.headers.get('Content-Type'), 'application/json');
    assert.equal(captured.options.credentials, 'same-origin');
  } finally { globalThis.fetch = originalFetch; }
});

test('API client maps authentication, authorization and rate limit responses', async () => {
  const originalFetch = globalThis.fetch;
  try {
    for (const [status, message] of [[401, /session ended/i], [403, /permission/i], [429, /try again later/i]]) {
      globalThis.fetch = async () => ({ ok: false, status, json: async () => ({ error: 'server detail' }) });
      await assert.rejects(apiRequest('/api/example'), error => error instanceof ApiError && error.status === status && message.test(error.message));
    }
  } finally { globalThis.fetch = originalFetch; }
});

test('paise formatting displays rupee values without converting API amounts to floats', () => {
  assert.equal(formatPaise(123456), '₹1,234.56');
});
