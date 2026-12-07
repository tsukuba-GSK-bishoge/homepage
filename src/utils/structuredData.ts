// 構造化データ (JSON-LD, https://schema.org/)。検索結果でのサイト名・記事情報の表示に使われる
import { BRAND_NAME, SITE_DESCRIPTION, SITE_SHORT_NAME, SITE_TITLE, TWITTER_URL } from "../data/site";

const absolute = (path: string, site: URL) => new URL(path, site).href;

export function organization(site: URL) {
  return {
    "@type": "Organization",
    "@id": absolute("/#organization", site),
    name: SITE_TITLE,
    alternateName: [SITE_SHORT_NAME, BRAND_NAME],
    url: absolute("/", site),
    logo: absolute("/web-app-manifest-512x512.png", site),
    sameAs: [TWITTER_URL],
  };
}

/** トップページ用: サイト (WebSite) と運営団体 (Organization) */
export function websiteGraph(site: URL) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": absolute("/#website", site),
        name: SITE_TITLE,
        alternateName: [SITE_SHORT_NAME, BRAND_NAME],
        url: absolute("/", site),
        description: SITE_DESCRIPTION,
        inLanguage: "ja",
        publisher: { "@id": absolute("/#organization", site) },
      },
      organization(site),
    ],
  };
}

/** ブログ記事用 */
export function blogPosting(
  site: URL,
  post: { title: string; description: string; url: string; datePublished: string; image: string }
) {
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.description,
    url: absolute(post.url, site),
    mainEntityOfPage: absolute(post.url, site),
    datePublished: post.datePublished,
    image: absolute(post.image, site),
    inLanguage: "ja",
    author: organization(site),
    publisher: organization(site),
  };
}
