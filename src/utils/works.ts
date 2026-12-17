import { getCollection } from "astro:content";

/**
 * 作品を、作品番号 (頒布順) の新しい順に取得する (トップページと作品一覧で同じ順に並べる)。
 * 作品番号は 1 から作品数までの連番でなければならず、重複や欠番があるとビルドを失敗させる。
 */
export async function getSortedWorks() {
  const works = await getCollection("works");
  const byNumber = new Map<number, string>();
  for (const work of works) {
    const other = byNumber.get(work.data.workNumber);
    if (other) throw new Error(`作品番号 ${work.data.workNumber} が ${other} と ${work.id} で重複しています`);
    byNumber.set(work.data.workNumber, work.id);
  }
  // 重複がなく全件が 1〜作品数 に収まっていれば、欠番もない
  const outOfRange = works.filter((work) => work.data.workNumber > works.length);
  if (outOfRange.length > 0) {
    const missing = Array.from({ length: works.length }, (_, i) => i + 1).filter((n) => !byNumber.has(n));
    throw new Error(
      `作品番号は 1 から ${works.length} までの連番にしてください (欠番: ${missing.join(", ")}、範囲外: ${outOfRange
        .map((work) => `${work.id} の ${work.data.workNumber}`)
        .join(", ")})`
    );
  }
  return works.sort((a, b) => b.data.workNumber - a.data.workNumber);
}

export const workUrl = (id: string) => `/works/${id}/`;
