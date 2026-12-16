import { defineConfig } from "vitepress";

const repository = "https://github.com/SocialGouv-OpenSource/matomo-next";
const siteUrl = "https://socialgouv-opensource.github.io/matomo-next/";
const siteDescription =
  "Matomo analytics for Next.js: page views, events, A/B tests, Tag Manager and a server-side proxy, for the App Router and the Pages Router.";

// The guides are also read on GitHub and on npm, so their descriptions live here rather than in
// front matter.
const descriptions: Record<string, string> = {
  "advanced.md":
    "Every option of trackAppRouter and trackPagesRouter: excluded URLs, search tracking, clean URLs, heartbeat timer, callbacks and debug mode.",
  "events.md":
    "Send custom events to Matomo from a Next.js application with sendEvent and push.",
  "ab-testing.md":
    "Run Matomo A/B Testing experiments in a Next.js application and read the visitor's variant with React hooks.",
  "tag-manager.md":
    "Load a Matomo Tag Manager container in a Next.js application and push events and variables to its data layer.",
  "server-side-proxy.md":
    "Serve the Matomo tracker and its requests from your own domain with a Next.js route handler.",
  "heatmap-session-recording.md":
    "Enable and configure Matomo Heatmap and Session Recording in a Next.js application.",
  "security.md":
    "Content Security Policy, Trusted Types and privacy options for Matomo in a Next.js application.",
};

/** `index.md` -> ``, `events.md` -> `events` (see `cleanUrls`). */
const pageUrl = (relativePath: string): string =>
  siteUrl + relativePath.replace(/(^|\/)index\.md$/, "$1").replace(/\.md$/, "");

export default defineConfig({
  lang: "en",
  title: "matomo-next",
  description: siteDescription,
  base: "/matomo-next/",
  cleanUrls: true,
  sitemap: { hostname: siteUrl },
  head: [
    [
      "link",
      { rel: "icon", type: "image/svg+xml", href: "/matomo-next/favicon.svg" },
    ],
  ],
  markdown: {
    theme: {
      light: "github-light-high-contrast",
      dark: "github-dark-default",
    },
  },
  transformPageData(pageData) {
    const description = descriptions[pageData.relativePath];
    if (description) return { description };
  },
  transformHead({ pageData, title, description }) {
    if (pageData.isNotFound) return [];
    const url = pageUrl(pageData.relativePath);
    return [
      ["link", { rel: "canonical", href: url }],
      ["meta", { property: "og:type", content: "website" }],
      ["meta", { property: "og:site_name", content: "matomo-next" }],
      ["meta", { property: "og:title", content: title }],
      ["meta", { property: "og:description", content: description }],
      ["meta", { property: "og:url", content: url }],
      ["meta", { name: "twitter:card", content: "summary" }],
    ];
  },
  themeConfig: {
    nav: [
      { text: "Quick start", link: "/#quick-start" },
      {
        text: "Guides",
        link: "/advanced",
        activeMatch:
          "^/(advanced|events|ab-testing|tag-manager|server-side-proxy|heatmap-session-recording|security)",
      },
      {
        text: "npm",
        link: "https://www.npmjs.com/package/@socialgouv/matomo-next",
      },
    ],
    sidebar: [
      {
        text: "Introduction",
        items: [{ text: "Quick start", link: "/#quick-start" }],
      },
      {
        text: "Guides",
        items: [
          { text: "Advanced configuration", link: "/advanced" },
          { text: "Event tracking", link: "/events" },
          { text: "A/B testing", link: "/ab-testing" },
          { text: "Tag Manager", link: "/tag-manager" },
          { text: "Server-side proxy", link: "/server-side-proxy" },
          {
            text: "Heatmap & session recording",
            link: "/heatmap-session-recording",
          },
          { text: "Security & privacy", link: "/security" },
        ],
      },
    ],
    outline: [2, 3],
    search: { provider: "local" },
    socialLinks: [{ icon: "github", link: repository }],
    editLink: {
      pattern: `${repository}/edit/master/docs/:path`,
      text: "Edit this page on GitHub",
    },
    footer: {
      message: `Released under the <a href="${repository}/blob/master/LICENSE">Apache-2.0 license</a>.`,
      copyright:
        'Maintained by <span lang="fr">la Fabrique numérique des ministères sociaux</span>.',
    },
  },
});
