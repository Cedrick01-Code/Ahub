let testOtp;

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]));

export const emailStatus = () => ({
  enabled: Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM),
  provider: 'resend',
});

export const sendEmailOtp = async (email, code, expiresInMinutes = 5) => {
  if (process.env.NODE_ENV === 'test') {
    testOtp = String(code);
    return;
  }

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) {
    throw new Error('Email sign-in is not configured. Set RESEND_API_KEY and EMAIL_FROM on the AHub backend.');
  }

  const safeCode = escapeHtml(code);
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [email],
      subject: 'Your AHub sign-in verification code',
      html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#17211b">
        <h2 style="color:#087443">AHub sign-in verification</h2>
        <p>Use this one-time code to finish signing in to your AHub account:</p>
        <p style="font-size:30px;font-weight:700;letter-spacing:8px;padding:16px;background:#f1f7f3;border-radius:10px;text-align:center">${safeCode}</p>
        <p>This code expires in ${expiresInMinutes} minutes. Do not share it with anyone.</p>
        <p>If you did not try to sign in, you can ignore this email.</p>
        <hr/><small>AHub — Rwanda Agriculture Hub</small>
      </div>`,
      ...(process.env.EMAIL_REPLY_TO ? { reply_to: process.env.EMAIL_REPLY_TO } : {}),
    }),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    console.error('Resend email delivery failed:', response.status, detail.slice(0, 500));
    throw new Error('We could not send your verification email. Please try again later or contact AHub support.');
  }
};

export const getLastTestEmailOtp = () => process.env.NODE_ENV === 'test' ? testOtp : undefined;
