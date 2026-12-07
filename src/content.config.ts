import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { glob } from "astro/loaders";

const works = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "src/contents/works/" }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    /** ブラウザで遊べる作品の URL (例: /works/{slug}/play/)。指定すると「ブラウザで遊ぶ」ボタンが表示される */
    play: z.string().optional(),
  }),
});

const blog = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "src/contents/blog/" }),
  schema: z.object({
    title: z.string(),
    /** 一覧ページの概要文と、meta description / OGP の説明文に使う */
    description: z.string(),
    // 並び替えのため、YYYY/MM/DD 形式 (ゼロ埋め) に限定する
    date: z
      .string()
      .regex(/^\d{4}\/\d{2}\/\d{2}$/, "date は YYYY/MM/DD 形式で書いてください")
      .refine(
        (date) => z.iso.date().safeParse(date.replaceAll("/", "-")).success,
        "date は実在する日付を指定してください"
      ),
  }),
});

export const collections = { works, blog };
