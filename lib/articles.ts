import rawArticles from './articles.json';

export interface Article {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  tags: string[];
  reading_time: string;
  published_at: string;
  is_published: boolean;
}

export const FLAGSHIP_AND_DEFAULT_ARTICLES: Article[] = rawArticles as Article[];

export const DEFAULT_ARTICLE_MAP: Record<string, Article> = (() => {
  const map: Record<string, Article> = {};
  for (const article of FLAGSHIP_AND_DEFAULT_ARTICLES) {
    map[article.slug] = article;
  }
  // Legacy slug alias to guarantee zero 404s
  if (map['nextjs-16-async-server-components-turbopack']) {
    map['nextjs-16-async-server-components'] =
      map['nextjs-16-async-server-components-turbopack'];
  }
  return map;
})();

/**
 * Merges database articles with cross-published flagship vault essays so newly
 * shipped flagship essays appear automatically even before re-seeding Supabase,
 * while letting any matching Supabase slug override the static copy.
 */
export function mergeWithFlagshipArticles(dbArticles: Article[]): Article[] {
  if (!dbArticles || dbArticles.length === 0) {
    return FLAGSHIP_AND_DEFAULT_ARTICLES;
  }
  const seenSlugs = new Set(dbArticles.map((a) => a.slug));
  const merged = [...dbArticles];
  for (const article of FLAGSHIP_AND_DEFAULT_ARTICLES) {
    if (!seenSlugs.has(article.slug)) {
      merged.push(article);
    }
  }
  return merged.sort(
    (a, b) =>
      new Date(b.published_at).getTime() - new Date(a.published_at).getTime()
  );
}
