// Brand colour + short label for each platform, used for the little platform badges.
export const PLATFORM_STYLE: Record<string, { bg: string; fg: string; short: string }> = {
  Instagram: { bg: 'linear-gradient(135deg,#F58529,#DD2A7B 55%,#8134AF)', fg: '#fff', short: 'IG' },
  TikTok: { bg: '#111111', fg: '#fff', short: 'TT' },
  YouTube: { bg: '#FF0033', fg: '#fff', short: 'YT' },
  Facebook: { bg: '#1877F2', fg: '#fff', short: 'FB' },
  X: { bg: '#000000', fg: '#fff', short: 'X' },
  Twitter: { bg: '#000000', fg: '#fff', short: 'X' },
  Telegram: { bg: '#229ED9', fg: '#fff', short: 'TG' },
  Spotify: { bg: '#1DB954', fg: '#fff', short: 'SP' },
  Threads: { bg: '#101010', fg: '#fff', short: '@' },
  Snapchat: { bg: '#FFFC00', fg: '#111', short: 'SC' },
  LinkedIn: { bg: '#0A66C2', fg: '#fff', short: 'in' },
  Reddit: { bg: '#FF4500', fg: '#fff', short: 'R' },
  Pinterest: { bg: '#E60023', fg: '#fff', short: 'P' },
  SoundCloud: { bg: '#FF5500', fg: '#fff', short: 'SC' },
};

export function platformStyle(p?: string | null) {
  return PLATFORM_STYLE[p || ''] || { bg: '#C2255C', fg: '#fff', short: (p || '★').slice(0, 2) };
}
