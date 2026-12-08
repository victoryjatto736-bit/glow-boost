// "How do I copy my link?" — short instructions per platform, shown under the link field.
const HELP: Record<string, { profile: string; post: string; example: string }> = {
  Instagram: { profile: 'Open your profile → tap ⋯ (top right) → Copy profile URL.', post: 'Open the post or reel → tap ⋯ → Copy link.', example: 'https://instagram.com/yourname' },
  TikTok: { profile: 'Open your profile → tap ⇪ Share → Copy link.', post: 'Open the video → tap Share (arrow) → Copy link.', example: 'https://tiktok.com/@yourname' },
  Facebook: { profile: 'Open your page or profile → tap ⋯ → Copy link.', post: 'On the post, tap Share → Copy link.', example: 'https://facebook.com/yourpage' },
  X: { profile: 'Open your profile → tap ⋯ → Share → Copy link.', post: 'On the post, tap Share → Copy link.', example: 'https://x.com/yourname' },
  YouTube: { profile: 'Open your channel → tap ⋯ → Share → Copy link.', post: 'Under the video, tap Share → Copy link.', example: 'https://youtube.com/@yourchannel' },
  Telegram: { profile: 'Open the channel or group → tap its name → copy the t.me link.', post: 'Long-press the post → Copy Post Link.', example: 'https://t.me/yourchannel' },
  Spotify: { profile: 'Open the artist/profile → tap ⋯ → Share → Copy link.', post: 'Open the song or playlist → ⋯ → Share → Copy link.', example: 'https://open.spotify.com/track/…' },
  Threads: { profile: 'Open your profile → tap ⋯ → Copy link.', post: 'On the post, tap Share → Copy link.', example: 'https://threads.net/@yourname' },
  Snapchat: { profile: 'Open your profile → tap Share → Copy link.', post: 'On the Spotlight/story, tap Share → Copy link.', example: 'https://snapchat.com/add/yourname' },
  LinkedIn: { profile: 'Open your profile → tap ⋯ → Share via → Copy link.', post: 'On the post, tap ⋯ → Copy link to post.', example: 'https://linkedin.com/in/yourname' },
  Reddit: { profile: 'Open the profile or community → Share → Copy link.', post: 'On the post, tap Share → Copy link.', example: 'https://reddit.com/r/…' },
};

export function linkExample(platform?: string) {
  return (platform && HELP[platform]?.example) || 'Paste the profile or post link';
}

export default function LinkHelp({ platform, serviceName }: { platform?: string; serviceName?: string }) {
  const h = platform ? HELP[platform] : undefined;
  // Followers/subscribers/members need the profile link; likes/views/comments need the post link.
  const n = (serviceName || '').toLowerCase();
  const wantsProfile = /follower|subscriber|member|page like|friend/.test(n);
  return (
    <details className="group rounded-2xl bg-soft px-4 py-3 text-sm">
      <summary className="cursor-pointer list-none font-bold text-rose-deep">
        <span className="mr-1 inline-block transition group-open:rotate-90" aria-hidden>›</span>
        How do I copy my link?
      </summary>
      <div className="mt-2 flex flex-col gap-2 leading-relaxed text-muted">
        <p>
          <strong className="text-ink">This service needs your {wantsProfile ? 'profile / page link' : 'post or video link'}.</strong>{' '}
          {wantsProfile ? 'Followers and members go to an account.' : 'Likes, views and comments go to one post.'}
        </p>
        {h ? (
          <>
            <p>• <strong className="text-ink">Profile link:</strong> {h.profile}</p>
            <p>• <strong className="text-ink">Post link:</strong> {h.post}</p>
            <p>Example: <code className="break-all rounded bg-white px-1.5 py-0.5 text-ink">{h.example}</code></p>
          </>
        ) : (
          <p>Open the account or post in the app, tap Share, then Copy link, and paste it here.</p>
        )}
        <p>Make sure the account is <strong className="text-ink">public</strong> until the order finishes. We never need your password.</p>
      </div>
    </details>
  );
}
