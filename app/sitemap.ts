import { MetadataRoute } from 'next';
import { createClient } from '@/lib/supabase/server';
import { FLAGSHIP_AND_DEFAULT_ARTICLES } from '@/lib/articles';

interface SitemapArticle {
  slug: string;
  updated_at?: string;
  published_at?: string;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://thomaspayne.dev';
  const now = new Date().toISOString();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${baseUrl}/about`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/portfolio`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/writing`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/dashboard`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/contact`,
      lastModified: now,
      changeFrequency: 'yearly',
      priority: 0.7,
    },
  ];

  const articleSlugMap = new Map<string, string>();
  for (const a of FLAGSHIP_AND_DEFAULT_ARTICLES) {
    articleSlugMap.set(a.slug, a.published_at || now);
  }

  try {
    const supabase = await createClient();
    if (supabase) {
      const { data: articles } = await supabase
        .from('articles')
        .select('slug, updated_at, published_at')
        .eq('is_published', true);

      if (articles && articles.length > 0) {
        for (const a of articles as SitemapArticle[]) {
          articleSlugMap.set(a.slug, a.updated_at || a.published_at || now);
        }
      }
    }
  } catch {
    // Offline or unseeded DB fallback
  }

  const articleRoutes: MetadataRoute.Sitemap = Array.from(articleSlugMap.entries()).map(
    ([slug, lastMod]) => ({
      url: `${baseUrl}/writing/${slug}`,
      lastModified: lastMod,
      changeFrequency: 'monthly',
      priority: 0.8,
    })
  );

  const caseStudyRoutes: MetadataRoute.Sitemap = [
    'personal-website-v2-obsidian-edition',
    'linear-graph-agent-sync',
    'tactical-matrix-hud',
  ].map((slug) => ({
    url: `${baseUrl}/portfolio/${slug}`,
    lastModified: now,
    changeFrequency: 'monthly',
    priority: 0.8,
  }));

  return [...staticRoutes, ...articleRoutes, ...caseStudyRoutes];
}
