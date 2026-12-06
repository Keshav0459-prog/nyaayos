export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export async function apiRequest(url, options = {}) {
  const method = String(options.method || 'GET').toUpperCase();
  const headers = new Headers(options.headers || {});
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    headers.set('X-Requested-With', 'XMLHttpRequest');
  }
  if (options.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  const response = await fetch(url, { ...options, method, headers, credentials: 'same-origin' });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = response.status === 401
      ? 'Your session ended. Sign in again to continue.'
      : response.status === 403
        ? 'You do not have permission for this action.'
        : response.status === 429
          ? 'Too many requests. Please try again later.'
          : body.error || 'The request could not be completed.';
    throw new ApiError(message, response.status);
  }
  return body;
}

export function formatPaise(amountPaise) {
  const rupees = Number(amountPaise) / 100;
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(rupees);
}
