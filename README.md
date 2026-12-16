<p align="center">
  <img src="https://raw.githubusercontent.com/SocialGouv-OpenSource/matomo-next/master/.github/matomo.png" alt="Matomo logo" width="160">
</p>

<h1 align="center">Matomo Next</h1>

<p align="center">
  <a href="https://github.com/SocialGouv-OpenSource/matomo-next/actions/workflows/ci.yml"><img src="https://github.com/SocialGouv-OpenSource/matomo-next/actions/workflows/ci.yml/badge.svg?branch=master" alt="CI status"></a>
  <a href="https://www.npmjs.com/package/@socialgouv/matomo-next"><img src="https://img.shields.io/npm/v/@socialgouv/matomo-next.svg" alt="npm version"></a>
  <a href="https://github.com/SocialGouv-OpenSource/matomo-next/blob/master/LICENSE"><img src="https://img.shields.io/npm/l/@socialgouv/matomo-next.svg" alt="License"></a>
</p>

Matomo Next adds [Matomo](https://matomo.org) analytics to a Next.js application, with the App Router or the Pages Router. It loads the Matomo tracker, sends a page view on each navigation, and gives you typed helpers for events, A/B tests, the Tag Manager and a server-side proxy.

Documentation site: https://socialgouv-opensource.github.io/matomo-next/

## Install

```bash
npm install @socialgouv/matomo-next
```

It needs Next.js 13 or later, React 18 or later, and Node.js 18 or later.

Set the address of your Matomo instance and the ID of your site, for example in `.env.local`:

```bash
NEXT_PUBLIC_MATOMO_URL=https://matomo.example.com
NEXT_PUBLIC_MATOMO_SITE_ID=1
```

## App Router

Create a client component that calls `trackAppRouter` when the URL changes:

```tsx
// app/matomo.tsx
"use client";

import { trackAppRouter } from "@socialgouv/matomo-next";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect } from "react";

export function Matomo() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    trackAppRouter({
      url: process.env.NEXT_PUBLIC_MATOMO_URL,
      siteId: process.env.NEXT_PUBLIC_MATOMO_SITE_ID!,
      pathname,
      searchParams,
    });
  }, [pathname, searchParams]);

  return null;
}
```

Render it in the root layout. `useSearchParams` requires the `Suspense` boundary:

```tsx
// app/layout.tsx
import { Suspense, type ReactNode } from "react";
import { Matomo } from "./matomo";

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <Suspense fallback={null}>
          <Matomo />
        </Suspense>
      </body>
    </html>
  );
}
```

## Pages Router

Call `trackPagesRouter` once, in `_app`. It then follows the router events by itself:

```tsx
// pages/_app.tsx
import { trackPagesRouter } from "@socialgouv/matomo-next";
import type { AppProps } from "next/app";
import { useEffect } from "react";

export default function App({ Component, pageProps }: AppProps) {
  useEffect(() => {
    trackPagesRouter({
      url: process.env.NEXT_PUBLIC_MATOMO_URL,
      siteId: process.env.NEXT_PUBLIC_MATOMO_SITE_ID!,
    });
  }, []);

  return <Component {...pageProps} />;
}
```

## Send an event

```ts
import { sendEvent } from "@socialgouv/matomo-next";

sendEvent({ category: "video", action: "play", name: "intro" });
```

## Guides

- [Configuration](https://github.com/SocialGouv-OpenSource/matomo-next/blob/master/docs/advanced.md): every option, URL filtering, site search, callbacks.
- [Events](https://github.com/SocialGouv-OpenSource/matomo-next/blob/master/docs/events.md): events, goals, custom dimensions and other Matomo commands.
- [A/B testing](https://github.com/SocialGouv-OpenSource/matomo-next/blob/master/docs/ab-testing.md): register tests and read the variant in a component.
- [Tag Manager](https://github.com/SocialGouv-OpenSource/matomo-next/blob/master/docs/tag-manager.md): load a container and push to its data layer.
- [Server-side proxy](https://github.com/SocialGouv-OpenSource/matomo-next/blob/master/docs/server-side-proxy.md): send the requests through your own domain.
- [Heatmap and session recording](https://github.com/SocialGouv-OpenSource/matomo-next/blob/master/docs/heatmap-session-recording.md): load and configure the Matomo plugin.
- [Security and privacy](https://github.com/SocialGouv-OpenSource/matomo-next/blob/master/docs/security.md): Content Security Policy, Trusted Types, cookies, excluded pages.

## Contributing

Development needs the Node.js version in `.nvmrc` and [pnpm](https://pnpm.io).

```bash
pnpm install
pnpm format        # write the formatting
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm check:package # after a build: check what npm would receive
```

Commit messages follow [Conventional Commits](https://www.conventionalcommits.org). To release, a maintainer starts the `ci` workflow by hand on `master`:

```bash
gh workflow run ci.yml --ref master -f release=dry-run # show the next version
gh workflow run ci.yml --ref master -f release=publish
```

After the checks, it reads the commits since the last tag to choose the version, updates the changelog, creates the GitHub release and publishes to npm.

## License

[Apache-2.0](https://github.com/SocialGouv-OpenSource/matomo-next/blob/master/LICENSE)
