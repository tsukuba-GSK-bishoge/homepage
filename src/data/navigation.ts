export interface NavTab {
  text: string;
  jaText: string;
  url: string;
}

export const NAV_TABS = [
  { text: "HOME", jaText: "ホーム", url: "/" },
  { text: "ABOUT", jaText: "班について", url: "/about/" },
  { text: "WORKS", jaText: "作品紹介", url: "/works/" },
  { text: "MEMBERS", jaText: "メンバー募集", url: "/members/" },
  { text: "BLOG", jaText: "ブログ", url: "/blog/" },
] as const satisfies readonly NavTab[];

/** 現在のページに対応するタブ名。どのタブにも該当しないページ (404 など) は空文字列 */
export type NavSelection = (typeof NAV_TABS)[number]["text"] | "";
