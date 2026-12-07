import type { APIRoute, GetStaticPaths } from "astro";
import { getCollection } from "astro:content";
import { renderWorkOgImage } from "../../../utils/ogImage";

export const getStaticPaths = (async () => {
  const works = await getCollection("works");
  return works.map((work) => ({ params: { slug: work.id }, props: { title: work.data.title } }));
}) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ params, props }) => {
  const image = await renderWorkOgImage(params.slug!, props.title as string);
  return new Response(new Uint8Array(image), { headers: { "Content-Type": "image/jpeg" } });
};
