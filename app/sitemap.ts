import type { MetadataRoute } from 'next';

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.elmaboost.space').replace(/\/$/, '');

// Public pages only — dashboard, admin and checkout are private and left out.
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: `${SITE}/`, lastModified: now, changeFrequency: 'daily', priority: 1 },
    { url: `${SITE}/services`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: `${SITE}/api-docs`, lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${SITE}/signup`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${SITE}/login`, lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${SITE}/terms`, lastModified: now, changeFrequency: 'yearly', priority: 0.3 },
  ];
}
