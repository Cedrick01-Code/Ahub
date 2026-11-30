import test from 'node:test';
import assert from 'node:assert/strict';

test('Resend email service exposes configuration status without leaking secrets', async () => {
  const originalNodeEnv = process.env.NODE_ENV;
  const originalApiKey = process.env.RESEND_API_KEY;
  const originalFrom = process.env.EMAIL_FROM;
  process.env.NODE_ENV = 'test';
  delete process.env.RESEND_API_KEY;
  delete process.env.EMAIL_FROM;

  try {
    const { emailStatus, sendEmailOtp, getLastTestEmailOtp } = await import('../src/services/email.js');
    assert.deepEqual(emailStatus(), { enabled: false, provider: 'resend' });
    await sendEmailOtp('person@example.com', '123456', 5);
    assert.equal(getLastTestEmailOtp(), '123456');

    process.env.RESEND_API_KEY = 'test-secret';
    process.env.EMAIL_FROM = 'AHub <test@example.com>';
    assert.deepEqual(emailStatus(), { enabled: true, provider: 'resend' });
  } finally {
    if (originalNodeEnv === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = originalNodeEnv;
    if (originalApiKey === undefined) delete process.env.RESEND_API_KEY; else process.env.RESEND_API_KEY = originalApiKey;
    if (originalFrom === undefined) delete process.env.EMAIL_FROM; else process.env.EMAIL_FROM = originalFrom;
  }
});
