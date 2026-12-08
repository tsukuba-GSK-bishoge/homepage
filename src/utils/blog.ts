import { getCollection } from "astro:content";

/** frontmatter の日付 (YYYY/MM/DD) を ISO 形式 (YYYY-MM-DD) に変換する */
export const toIsoDate = (date: string) => date.replaceAll("/", "-");

/** 記事の公開日時 (ISO 8601, 日本時間 0 時)。タイムゾーンがないと Google は Googlebot 側のタイムゾーンで解釈するため付ける */
export const toIsoDateTime = (date: string) => `${toIsoDate(date)}T00:00:00+09:00`;

/** ブログ記事を新しい順に取得する */
export async function getSortedPosts() {
  const posts = await getCollection("blog");
  return posts.sort((a, b) => b.data.date.localeCompare(a.data.date));
}

export const postUrl = (id: string) => `/blog/${id}/`;
