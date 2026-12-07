import type { APIRoute, GetStaticPaths } from "astro";
import { getCollection } from "astro:content";
import { renderBlogOgImage } from "../../../utils/ogImage";

export const getStaticPaths = (async () => {
  const posts = await getCollection("blog");
  return posts.map((post) => ({ params: { slug: post.id }, props: { title: post.data.title, date: post.data.date } }));
}) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ params, props }) => {
  const image = await renderBlogOgImage(params.slug!, props.title as string, props.date as string);
  return new Response(new Uint8Array(image), { headers: { "Content-Type": "image/jpeg" } });
};
