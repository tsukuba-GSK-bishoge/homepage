import type { APIRoute, InferGetStaticPropsType } from "astro";
import { getCollection } from "astro:content";
import { renderWorkOgImage } from "../../../utils/ogImage";

export async function getStaticPaths() {
  const works = await getCollection("works");
  return works.map((work) => ({ params: { slug: work.id }, props: { work } }));
}

export const GET: APIRoute<InferGetStaticPropsType<typeof getStaticPaths>> = async ({ props: { work } }) => {
  const image = await renderWorkOgImage(work.id, work.data.title);
  return new Response(new Uint8Array(image), { headers: { "Content-Type": "image/jpeg" } });
};
