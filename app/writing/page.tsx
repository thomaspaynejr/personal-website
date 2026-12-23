import { createClient } from '@/lib/supabase/server';
import {
  Article,
  FLAGSHIP_AND_DEFAULT_ARTICLES,
  mergeWithFlagshipArticles,
} from '@/lib/articles';
import WritingClient from './WritingClient';

export type { Article };

export default async function WritingPage() {
  const supabase = await createClient();

  let dbArticles: Article[] = [];

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('articles')
        .select('*')
        .eq('is_published', true)
        .order('published_at', { ascending: false });

      if (!error && data && data.length > 0) {
        dbArticles = data as Article[];
      }
    } catch {
      // Supabase is unseeded or offline - fallback to flagship + sample articles
    }
  }

  const articles =
    dbArticles.length > 0
      ? mergeWithFlagshipArticles(dbArticles)
      : FLAGSHIP_AND_DEFAULT_ARTICLES;

  return <WritingClient initialArticles={articles} />;
}
