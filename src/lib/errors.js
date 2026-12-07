export class AppError extends Error {
  constructor(message, { status = 500, code = 'INTERNAL_ERROR', details, cause } = {}) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.details = details;
    if (cause) this.cause = cause;
  }
}

export class ProviderNotConfiguredError extends AppError {
  constructor(provider) {
    super(`${provider} is not configured. Add its API key to the server environment.`, {
      status: 503,
      code: 'PROVIDER_NOT_CONFIGURED',
      details: { provider },
    });
    this.provider = provider;
  }
}

export class ProviderError extends AppError {
  constructor(provider, message, { status = 502, cause, upstreamStatus } = {}) {
    super(`${provider}: ${message}`, {
      status,
      code: upstreamStatus === 404 ? 'NOT_FOUND' : 'PROVIDER_ERROR',
      details: { provider, upstreamStatus },
      cause,
    });
    this.provider = provider;
    this.upstreamStatus = upstreamStatus;
  }
}

export const notFound = (what = 'Resource') =>
  new AppError(`${what} not found`, { status: 404, code: 'NOT_FOUND' });
