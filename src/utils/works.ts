import { getCollection } from "astro:content";

/** 作品を、ブラウザで遊べるものを先にして取得する (トップページと作品一覧で同じ順に並べる) */
export async function getSortedWorks() {
  const works = await getCollection("works");
  return works.sort((a, b) => Number(Boolean(b.data.play)) - Number(Boolean(a.data.play)));
}

export const workUrl = (id: string) => `/works/${id}/`;
