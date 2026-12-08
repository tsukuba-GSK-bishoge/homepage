import type { APIRoute, InferGetStaticPropsType } from "astro";
import { getCollection } from "astro:content";
import { renderBlogOgImage } from "../../../utils/ogImage";

export async function getStaticPaths() {
  const posts = await getCollection("blog");
  return posts.map((post) => ({ params: { slug: post.id }, props: { post } }));
}

export const GET: APIRoute<InferGetStaticPropsType<typeof getStaticPaths>> = async ({ props: { post } }) => {
  const image = await renderBlogOgImage(post.id, post.data.title, post.data.date);
  return new Response(new Uint8Array(image), { headers: { "Content-Type": "image/jpeg" } });
};
