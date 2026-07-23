import '@testing-library/jest-dom/vitest';

// Route handlers and lib code read these at import time.
process.env.DATABASE_URL ??= 'postgresql://test:test@localhost:5432/test';
process.env.STRIPE_SECRET_KEY ??= 'sk_test_dummy';
process.env.STRIPE_WEBHOOK_SECRET ??= 'whsec_dummy';
process.env.NEXT_PUBLIC_BASE_URL ??= 'http://localhost:3000';
process.env.BETTER_AUTH_SECRET ??= 'test-secret';
process.env.BETTER_AUTH_URL ??= 'http://localhost:3000';
