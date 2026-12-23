import { createClient } from '@/lib/supabase/server';
import { FLAGSHIP_AND_DEFAULT_ARTICLES } from '@/lib/articles';

interface FeedArticle {
  title: string;
  slug: string;
  excerpt: string;
  published_at: string;
  tags?: string[];
}

export async function GET() {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://thomaspayne.dev';
  let dbArticles: FeedArticle[] = [];

  try {
    const supabase = await createClient();
    if (supabase) {
      const { data } = await supabase
        .from('articles')
        .select('title, slug, excerpt, published_at, tags')
        .eq('is_published', true)
        .order('published_at', { ascending: false });

      if (data && data.length > 0) {
        dbArticles = data as FeedArticle[];
      }
    }
  } catch {
    // Graceful fallback if offline
  }

  const seen = new Set(dbArticles.map((a) => a.slug));
  const articles: FeedArticle[] = [...dbArticles];
  for (const fallback of FLAGSHIP_AND_DEFAULT_ARTICLES) {
    if (!seen.has(fallback.slug)) {
      articles.push({
        title: fallback.title,
        slug: fallback.slug,
        excerpt: fallback.excerpt,
        published_at: fallback.published_at,
        tags: fallback.tags,
      });
    }
  }
  articles.sort(
    (a, b) => new Date(b.published_at).getTime() - new Date(a.published_at).getTime()
  );

  const itemsXml = articles
    .map((article) => {
      const articleUrl = `${siteUrl}/writing/${article.slug}`;
      const pubDate = new Date(article.published_at).toUTCString();
      const categories = (article.tags || [])
        .map((tag) => `<category>${escapeXml(tag)}</category>`)
        .join('');

      return `
    <item>
      <title>${escapeXml(article.title)}</title>
      <link>${articleUrl}</link>
      <guid isPermaLink="true">${articleUrl}</guid>
      <description>${escapeXml(article.excerpt || '')}</description>
      <pubDate>${pubDate}</pubDate>
      ${categories}
    </item>`;
    })
    .join('');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Thomas Payne // Technical Writing</title>
    <link>${siteUrl}/writing</link>
    <description>Technical essays, architecture teardowns, and engineering notes by Thomas Payne.</description>
    <language>en-us</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${siteUrl}/feed.xml" rel="self" type="application/rss+xml"/>
    ${itemsXml}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 's-maxage=3600, stale-while-revalidate'
    }
  });
}

function escapeXml(unsafe: string): string {
  return unsafe.replace(/[<>&'"]/g, (c) => {
    switch (c) {
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '&':
        return '&amp;';
      case "'":
        return '&apos;';
      case '"':
        return '&quot;';
      default:
        return c;
    }
  });
}
