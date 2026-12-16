# Matomo Tag Manager

Load a [Matomo Tag Manager](https://matomo.org/tag-manager/) (MTM) container in your Next.js app and push events to its `_mtm` data layer.

> This is the tag manager of Matomo, **not** Google Tag Manager. If you manage your Matomo tracker through an MTM container, use this integration _instead of_ `trackAppRouter` / `trackPagesRouter`: the container injects its own tracker. You can combine both if your container does not include the Matomo Analytics tag.

## Quick Start

### App Router

```tsx
// app/matomo-tag-manager.tsx
"use client";

import { useEffect } from "react";
import { initTagManager } from "@socialgouv/matomo-next";

export function MatomoTagManager() {
  useEffect(() => {
    initTagManager({
      url: process.env.NEXT_PUBLIC_MATOMO_URL,
      containerId: process.env.NEXT_PUBLIC_MATOMO_CONTAINER_ID,
    });
  }, []);

  return null;
}
```

Render it once in your root layout:

```tsx
// app/layout.tsx
import type { ReactNode } from "react";
import { MatomoTagManager } from "./matomo-tag-manager";

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <MatomoTagManager />
      </body>
    </html>
  );
}
```

### Pages Router

```tsx
// pages/_app.tsx
import type { AppProps } from "next/app";
import { useEffect } from "react";
import { initTagManager } from "@socialgouv/matomo-next";

export default function App({ Component, pageProps }: AppProps) {
  useEffect(() => {
    initTagManager({
      url: process.env.NEXT_PUBLIC_MATOMO_URL,
      containerId: process.env.NEXT_PUBLIC_MATOMO_CONTAINER_ID,
    });
  }, []);

  return <Component {...pageProps} />;
}
```

`initTagManager` is the equivalent of the snippet Matomo shows under _Tag Manager → Install Code_: it seeds the `_mtm` data layer with the `mtm.Start` event and injects `{url}/js/container_{containerId}.js`. The container is loaded once: calling `initTagManager` again does nothing.

## Tracking client-side navigations (SPA)

By default, an MTM container only fires its page-view triggers on the initial page load. For Next.js client-side navigations you have two options:

1. **History Change trigger (recommended)**: in Matomo, edit your container's page-view trigger and use the **History Change** trigger type (or add it alongside the Pageview trigger). The container then detects `pushState` navigations by itself, without extra code.

2. **Push your own events**: fire a custom event on every route change and create a matching custom-event trigger in your container:

   ```tsx
   "use client";

   import { useEffect } from "react";
   import { usePathname } from "next/navigation";
   import { pushTagManager } from "@socialgouv/matomo-next";

   export function TagManagerPageViews() {
     const pathname = usePathname();

     useEffect(() => {
       pushTagManager({ event: "route-change", pathname });
     }, [pathname]);

     return null;
   }
   ```

## Pushing events and variables

`pushTagManager` pushes any entry to the `_mtm` data layer. Use it for custom-event triggers and data-layer variables:

```ts
import { pushTagManager } from "@socialgouv/matomo-next";

// Fire a custom event your container listens to
pushTagManager({ event: "order-completed", revenue: 42 });

// Expose a data-layer variable to your tags
pushTagManager({ userStatus: "logged-in" });
```

It can be called before `initTagManager`: entries are queued in `_mtm` and processed once the container loads.

## Using the server-side proxy

If the [server-side proxy](./server-side-proxy.md) is configured via `withMatomoProxy()`, the container script is automatically loaded through your own domain (`{proxyPath}/js/container_{containerId}.js`), and you can leave out `url`:

```tsx
initTagManager({
  containerId: process.env.NEXT_PUBLIC_MATOMO_CONTAINER_ID,
});
```

Set `useProxy: false`, with a `url`, to call the Matomo instance directly. A `containerUrl` is always used as is, without the proxy.

> Note: the tags configured **inside** your container decide where tracking requests go. If your container includes the Matomo Analytics tag pointing at your Matomo domain, those requests do not go through the proxy.

## Container environments

Matomo Tag Manager containers have environments (live, staging, dev…). Non-live container files carry an extra suffix in their name. Use `containerUrl` to load one of those:

```tsx
initTagManager({
  containerUrl:
    "https://analytics.example.com/js/container_aBcDeF12_staging_581d….js",
});
```

## API Reference

### `initTagManager(settings)`

| Option                 | Type         | Required | Description                                                                      |
| ---------------------- | ------------ | -------- | -------------------------------------------------------------------------------- |
| `url`                  | `string`     | no       | Matomo base URL. Optional when the server-side proxy is configured               |
| `containerId`          | `string`     | yes\*    | Container ID (e.g. `aBcDeF12`). \*Not needed if `containerUrl` is provided       |
| `containerUrl`         | `string`     | no       | Full container script URL. Replaces `url` and `containerId`, and skips the proxy |
| `useProxy`             | `boolean`    | no       | Prefer the server-side proxy when available. Default: `true`                     |
| `nonce`                | `string`     | no       | CSP nonce added to the injected `<script>` tag                                   |
| `trustedPolicyName`    | `string`     | no       | Trusted Types policy name. Default: `"matomo-next"`                              |
| `onScriptLoadingError` | `() => void` | no       | Called when the container script fails to load                                   |
| `debug`                | `boolean`    | no       | Log configuration problems to the console. Default: `false`                      |

### `pushTagManager(entry)`

Pushes an entry (`Record<string, unknown>`) to the `_mtm` data layer. Creates the data layer if needed, so it is safe to call before `initTagManager`.
