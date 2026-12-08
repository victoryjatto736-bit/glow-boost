export const naira = (n: number | string | null | undefined) =>
  '₦' + Number(n ?? 0).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const nairaShort = (n: number | string | null | undefined) =>
  '₦' + Number(n ?? 0).toLocaleString('en-NG', { maximumFractionDigits: 0 });

export const int = (n: number | string | null | undefined) => Number(n ?? 0).toLocaleString('en-NG');

export function dateTime(d: string | Date) {
  return new Date(d).toLocaleString('en-NG', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Lagos',
  });
}

export function timeAgo(d: string | Date) {
  const s = Math.floor((Date.now() - new Date(d).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)}d ago`;
  return dateTime(d);
}

export const STATUS_LABEL: Record<string, string> = {
  pending: 'Pending',
  processing: 'Processing',
  in_progress: 'In progress',
  completed: 'Completed',
  partial: 'Partial',
  canceled: 'Canceled',
  failed: 'Failed',
};

/** Guess the platform from a provider category name. */
export function detectPlatform(text: string) {
  const t = text.toLowerCase();
  const map: [string, string][] = [
    ['instagram', 'Instagram'], ['tiktok', 'TikTok'], ['youtube', 'YouTube'], ['facebook', 'Facebook'],
    ['twitter', 'X'], [' x ', 'X'], ['telegram', 'Telegram'], ['snapchat', 'Snapchat'], ['spotify', 'Spotify'],
    ['threads', 'Threads'], ['linkedin', 'LinkedIn'], ['whatsapp', 'WhatsApp'], ['twitch', 'Twitch'],
    ['discord', 'Discord'], ['audiomack', 'Audiomack'], ['boomplay', 'Boomplay'], ['reddit', 'Reddit'],
    ['pinterest', 'Pinterest'], ['soundcloud', 'SoundCloud'],
  ];
  for (const [k, v] of map) if (` ${t} `.includes(k)) return v;
  return 'Other';
}
