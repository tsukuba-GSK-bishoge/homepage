import { getCollection } from "astro:content";

/** frontmatter の日付 (YYYY/MM/DD) を ISO 形式 (YYYY-MM-DD) に変換する */
export const toIsoDate = (date: string) => date.replaceAll("/", "-");

/** ブログ記事を新しい順に取得する */
export async function getSortedPosts() {
  const posts = await getCollection("blog");
  return posts.sort((a, b) => toIsoDate(b.data.date).localeCompare(toIsoDate(a.data.date)));
}

export const postUrl = (id: string) => `/blog/${id}/`;
