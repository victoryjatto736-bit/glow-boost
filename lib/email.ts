import 'server-only';

/**
 * Sends email through Resend (https://resend.com) using its REST API.
 * Needs RESEND_API_KEY and EMAIL_FROM (e.g. "ElmaBoost <hello@elmaboost.space>") in Vercel.
 * Without them, emails are skipped quietly and the site keeps working.
 */
export const emailReady = () => !!process.env.RESEND_API_KEY && !!process.env.EMAIL_FROM;

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.elmaboost.space').replace(/\/$/, '');

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

/** Branded email layout. `body` is trusted HTML built by us; pass user text through esc(). */
export function layout(title: string, body: string, button?: { href: string; label: string }) {
  return `<!doctype html><html><body style="margin:0;background:#FFF6F8;font-family:Arial,Helvetica,sans-serif;color:#2A1220">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FFF6F8;padding:24px 12px"><tr><td align="center">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:24px;overflow:hidden;border:1px solid #F6D5E1">
      <tr><td style="background:#C2255C;padding:22px 28px"><img src="${SITE}/brand/logo.png" alt="ElmaBoost" height="34" style="display:block;height:34px;filter:brightness(0) invert(1)"></td></tr>
      <tr><td style="padding:28px">
        <h1 style="margin:0 0 12px;font-size:22px;line-height:1.3;color:#2A1220">${esc(title)}</h1>
        <div style="font-size:15px;line-height:1.6;color:#5A3848">${body}</div>
        ${button ? `<p style="margin:24px 0 0"><a href="${button.href}" style="display:inline-block;background:#C2255C;color:#ffffff;text-decoration:none;font-weight:bold;padding:13px 22px;border-radius:999px">${esc(button.label)}</a></p>` : ''}
      </td></tr>
      <tr><td style="padding:18px 28px;border-top:1px solid #F6D5E1;font-size:12px;color:#7A5566">
        ElmaBoost · <a href="${SITE}" style="color:#C2255C">elmaboost.space</a><br>
        You can turn off order emails in Account settings.
      </td></tr>
    </table>
  </td></tr></table></body></html>`;
}

export async function sendEmail(to: string, subject: string, html: string): Promise<boolean> {
  if (!emailReady()) return false;
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: process.env.EMAIL_FROM, to, subject, html }),
      cache: 'no-store',
    });
    return res.ok;
  } catch {
    return false;
  }
}

export { esc, SITE };
