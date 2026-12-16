---
layout: home
title: Matomo analytics for Next.js
---

<main class="home-page">

<section class="home-intro">
<div class="home-text">

# Matomo analytics for Next.js

Page views, events, A/B tests, Tag Manager and a server-side proxy, for the App Router and the Pages Router.

::: code-group

```bash [npm]
npm install @socialgouv/matomo-next
```

```bash [pnpm]
pnpm add @socialgouv/matomo-next
```

```bash [yarn]
yarn add @socialgouv/matomo-next
```

:::

[Quick start](#quick-start) [Browse the guides](./advanced.md)

</div>
<div class="home-code">

```js
// A visitor follows a link from "/" to "/about".
// The library queues these calls for Matomo:

_paq.push(["setReferrerUrl", "/"]);
_paq.push(["setCustomUrl", "/about"]);
_paq.push(["deleteCustomVariables", "page"]);
_paq.push(["setDocumentTitle", "About us"]);
_paq.push(["trackPageView"]);
```

Next.js changes pages without reloading the document, so the standard Matomo snippet only sees the first one. This library follows the router and records each page.

</div>
</section>

## Quick start

<section class="home-row">
<div class="home-text">

### Set your Matomo instance

Add the URL and the site ID to `.env.local`. Both are read in the browser, so their names start with `NEXT_PUBLIC_`.

</div>
<div class="home-code">

```ini
NEXT_PUBLIC_MATOMO_URL=https://analytics.example.com
NEXT_PUBLIC_MATOMO_SITE_ID=1
```

</div>
</section>

<section class="home-row">
<div class="home-text">

### Add the tracker

With the **App Router**, create the client component, then render it in the root layout. You need both files. `useSearchParams()` requires the `Suspense` boundary.

With the **Pages Router**, one call in `_app.jsx` is enough.

</div>
<div class="home-code">

::: code-group

```jsx [app/matomo.jsx]
"use client";

import { trackAppRouter } from "@socialgouv/matomo-next";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect } from "react";

const MATOMO_URL = process.env.NEXT_PUBLIC_MATOMO_URL;
const MATOMO_SITE_ID = process.env.NEXT_PUBLIC_MATOMO_SITE_ID;

export function MatomoAnalytics() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    trackAppRouter({
      url: MATOMO_URL,
      siteId: MATOMO_SITE_ID,
      pathname,
      searchParams,
    });
  }, [pathname, searchParams]);

  return null;
}
```

```jsx [app/layout.jsx]
import { Suspense } from "react";
import { MatomoAnalytics } from "./matomo";

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        {children}
        <Suspense fallback={null}>
          <MatomoAnalytics />
        </Suspense>
      </body>
    </html>
  );
}
```

```jsx [pages/_app.jsx]
import { useEffect } from "react";
import { trackPagesRouter } from "@socialgouv/matomo-next";

const MATOMO_URL = process.env.NEXT_PUBLIC_MATOMO_URL;
const MATOMO_SITE_ID = process.env.NEXT_PUBLIC_MATOMO_SITE_ID;

function MyApp({ Component, pageProps }) {
  useEffect(() => {
    trackPagesRouter({ url: MATOMO_URL, siteId: MATOMO_SITE_ID });
  }, []);

  return <Component {...pageProps} />;
}

export default MyApp;
```

:::

</div>
</section>

## What it does

<section class="home-row">
<div class="home-text">

### Page views and searches

Records the first page and every route change. Search pages are recorded as Matomo site searches. You can exclude URLs or drop their query string.

[Advanced configuration](./advanced.md)

</div>
<div class="home-code">

```js
trackPagesRouter({
  url: MATOMO_URL,
  siteId: MATOMO_SITE_ID,
  searchRoutes: ["/search"],
  excludeUrlsPatterns: [/^\/admin/],
  cleanUrl: true,
});
```

</div>
</section>

<section class="home-row">
<div class="home-text">

### Events

Sends a typed event with a category, an action and, if you need them, a name and a value.

[Event tracking](./events.md)

</div>
<div class="home-code">

```js
import { sendEvent } from "@socialgouv/matomo-next";

sendEvent({
  category: "video",
  action: "play",
  name: "intro-video",
  value: 120,
});
```

</div>
</section>

<section class="home-row">
<div class="home-text">

### A/B tests

Reads the variant that Matomo picked for the visitor. Requires the A/B Testing plugin on your Matomo instance.

[A/B testing](./ab-testing.md)

</div>
<div class="home-code">

```jsx
import { useABTestVariant } from "@socialgouv/matomo-next";

export function HeroSection() {
  const variant = useABTestVariant("homepage-hero");

  if (variant === "new-hero") {
    return <NewHeroSection />;
  }
  return <OriginalHeroSection />;
}
```

</div>
</section>

<section class="home-row">
<div class="home-text">

### Tag Manager

Loads a Matomo Tag Manager container and pushes events and variables to its data layer.

[Tag Manager](./tag-manager.md)

</div>
<div class="home-code">

```js
import { initTagManager, pushTagManager } from "@socialgouv/matomo-next";

initTagManager({ url: MATOMO_URL, containerId: "aBcDeF12" });

pushTagManager({ event: "order-completed", revenue: 42 });
```

</div>
</section>

<section class="home-row">
<div class="home-text">

### Server-side proxy

Serves the tracker and receives its requests on your own domain. A route handler in your application forwards them to Matomo.

[Server-side proxy](./server-side-proxy.md)

</div>
<div class="home-code">

::: code-group

```js [next.config.mjs]
import { withMatomoProxy } from "@socialgouv/matomo-next/server-proxy";

const nextConfig = {};

export default withMatomoProxy({
  matomoUrl: "https://analytics.example.com",
})(nextConfig);
```

```js [app/api/mp/[...path]/route.js]
import { createMatomoProxyHandler } from "@socialgouv/matomo-next/server-proxy";

export const { GET, POST } = createMatomoProxyHandler();
```

:::

</div>
</section>

<section class="home-row">
<div class="home-text">

### Privacy and opt-in features

Tracking without cookies is an option. A nonce and a Trusted Types policy name can be set for your Content Security Policy. Heatmaps and session recording stay off until you enable them.

[Security and privacy](./security.md) [Heatmap and session recording](./heatmap-session-recording.md)

</div>
<div class="home-code">

```js
trackPagesRouter({
  url: MATOMO_URL,
  siteId: MATOMO_SITE_ID,
  disableCookies: true,
  nonce: "your-nonce-value",
  enableHeatmapSessionRecording: true,
});
```

</div>
</section>

</main>
