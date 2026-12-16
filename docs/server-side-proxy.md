# Server-side proxy

The proxy sends the Matomo requests through your own Next.js server. The browser only talks to your domain, under a path that changes with each build, so ad blockers have neither a known domain nor a fixed path to match.

```
Browser -> yoursite.com/api/a3f7b2c1e90/t3fa1c0d2e4
        -> Next.js rewrite -> /api/mp/t3fa1c0d2e4
        -> your route handler -> matomo.example.com/matomo.php
```

## Setup

### 1. Wrap the Next.js configuration

```js
// next.config.mjs
import { withMatomoProxy } from "@socialgouv/matomo-next/server-proxy";

const nextConfig = {
  // your configuration
};

export default withMatomoProxy({
  matomoUrl: "https://matomo.example.com",
})(nextConfig);
```

A `next.config.js` in CommonJS works too, with `require`.

### 2. Create the route handler

```ts
// app/api/mp/[...path]/route.ts
import { createMatomoProxyHandler } from "@socialgouv/matomo-next/server-proxy";

export const { GET, POST } = createMatomoProxyHandler();
```

The handler reads the address of your Matomo instance from `MATOMO_PROXY_TARGET`, which `withMatomoProxy` sets.

### 3. Call the tracker

Nothing else changes. `trackAppRouter`, `trackPagesRouter` and `initTagManager` use the proxy when it is configured, and you can leave out `url`:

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
      siteId: process.env.NEXT_PUBLIC_MATOMO_SITE_ID!,
      pathname,
      searchParams,
    });
  }, [pathname, searchParams]);

  return null;
}
```

To call Matomo directly even when the proxy is configured, pass `url` and `useProxy: false`.

## Pages Router

Route handlers also work in a project that otherwise only has a `pages/` folder (Next.js 13.4 or later). Add the file of step 2, `app/api/mp/[...path]/route.ts`, next to `pages/`. If your pages are in `src/pages`, it goes in `src/app/api/mp/[...path]/route.ts`. You do not need a layout or any other file in `app/`.

Then call `trackPagesRouter` in `_app` without a `url`.

If you copied a handler to `pages/api/mp/[...path].ts` from an earlier version of this page, replace it with this route: that handler did not translate the random file names, changed the body of the requests, and could be made to request another host.

## What is forwarded

| Request                         | Path on your domain                  | Path on Matomo          |
| ------------------------------- | ------------------------------------ | ----------------------- |
| Tracker script                  | `/api/{random}/{random}.js`          | `/matomo.js`            |
| Tracking requests               | `/api/{random}/{random}`             | `/matomo.php`           |
| Plugin files                    | `/api/{random}/plugins/...`          | `/plugins/...`          |
| [Tag Manager](./tag-manager.md) | `/api/{random}/js/container_{id}.js` | `/js/container_{id}.js` |

If `matomoUrl` has a sub-path, such as `https://example.com/matomo`, it is kept.

A `.js` or `.php` file at the root always goes to `matomo.js` or `matomo.php`, whatever its name. The `jsTrackerFile` and `phpTrackerFile` options therefore cannot select another file on Matomo through the proxy.

With each request, the handler forwards:

- the method, the body and the query string, including repeated parameters;
- the `User-Agent`, `Accept`, `Accept-Language`, `Content-Type`, `DNT` and `Sec-GPC` headers;
- the address of the visitor, as `X-Forwarded-For`, when your host gives it in `X-Forwarded-For` or `X-Real-IP`.

Cookies are not forwarded. From the response, it returns the status, the body, `Content-Type` and `Cache-Control`.

Matomo sees your server as the client. To use the address of the visitor, it must trust the header, in its `config.ini.php`:

```ini
[General]
proxy_client_headers[] = HTTP_X_FORWARDED_FOR
```

## API

### `withMatomoProxy(options)`

Returns a function that takes a Next.js configuration and returns it with a rewrite and environment variables added. Your own rewrites are kept.

| Option        | Type     | Default     | Description                                                              |
| ------------- | -------- | ----------- | ------------------------------------------------------------------------ |
| `matomoUrl`   | `string` | required    | Address of your Matomo instance                                          |
| `proxyPath`   | `string` | random      | Public path of the proxy. A fixed path is easier for ad blockers to list |
| `handlerPath` | `string` | `"/api/mp"` | Path of your route handler                                               |
| `siteId`      | `string` | none        | Only exposed as `NEXT_PUBLIC_MATOMO_PROXY_SITE_ID`, for you to read      |

It sets these variables:

| Variable                                    | Value                                                   |
| ------------------------------------------- | ------------------------------------------------------- |
| `NEXT_PUBLIC_MATOMO_PROXY_PATH`             | Public path, for example `/api/a3f7b2c1e90`             |
| `NEXT_PUBLIC_MATOMO_PROXY_JS_TRACKER_FILE`  | Random name of the script, for example `s3fa1c0d2e4.js` |
| `NEXT_PUBLIC_MATOMO_PROXY_PHP_TRACKER_FILE` | Random name of the endpoint, for example `t3fa1c0d2e4`  |
| `NEXT_PUBLIC_MATOMO_PROXY_SITE_ID`          | `siteId`, if you passed it                              |
| `MATOMO_PROXY_TARGET`                       | `matomoUrl`, for the route handler                      |

The random names are drawn once per build. To share them between the processes of a build, the library also keeps them in `MATOMO_PROXY_RANDOM_PATH`, `MATOMO_PROXY_RANDOM_JS_FILE` and `MATOMO_PROXY_RANDOM_PHP_FILE`.

`MATOMO_PROXY_TARGET` is meant for the server. Do not read it in a client component: Next.js would then write its value in the browser bundle.

### `createMatomoProxyHandler()`

Returns the `GET` and `POST` route handlers. They answer with a status of 500 when `MATOMO_PROXY_TARGET` is not set, and 502 when Matomo cannot be reached.

### `getProxyPath()` and `getProxyUrl()`

`getProxyPath()` returns the public path, or `null` without a proxy. In the browser, `getProxyUrl()` returns the same path with the origin, for example `https://yoursite.com/api/a3f7b2c1e90`. The trackers call them for you.

### `generateProxyPath()`

Returns a new random path segment on each call, for example `/a3f7b2c1e90`.

## Imports

Import the proxy functions from `@socialgouv/matomo-next/server-proxy`. The former path, `@socialgouv/matomo-next/lib/server-proxy`, still works. The package root exports them too, but it also loads the trackers, React and `next/router`, which a route handler does not need.

## Combine with other plugins

```js
// next.config.mjs
import { withMatomoProxy } from "@socialgouv/matomo-next/server-proxy";
import createBundleAnalyzer from "@next/bundle-analyzer";

const withBundleAnalyzer = createBundleAnalyzer({ enabled: false });
const withMatomo = withMatomoProxy({ matomoUrl: "https://matomo.example.com" });

export default withMatomo(withBundleAnalyzer({}));
```

## Troubleshooting

### The proxied URLs return a 404

Check that the route handler is at the path given by `handlerPath`, which is `/api/mp` by default.

The App Router treats a folder whose name starts with `_` as a [private folder](https://nextjs.org/docs/app/getting-started/project-structure#private-folders), outside routing. Early versions of this page used `app/api/__mp`, which never becomes a route: rename it to `app/api/mp`.

If you have your own handler at `pages/api/__mp/[...path].ts` and want to keep it, set `handlerPath: "/api/__mp"`.

### `Could not parse module '.../app-route/vendored/contexts/router-context.js'`

Up to version 1.14, importing `createMatomoProxyHandler` from the package root made Turbopack fail with Next.js 16. Import it from `@socialgouv/matomo-next/server-proxy`.

## Security considerations

- The proxy path is **random** and **changes every build** — ad-blockers cannot maintain a static blocklist
- The random names only make the proxy harder to list. They are visible in the browser, and do not protect access to it
- The handler only sends requests to the origin of `matomoUrl`, under its path. The requested path cannot select another host, and `.` or `..` segments get a status of 400. Redirects answered by Matomo itself are followed
- Consider adding rate limiting in production, in your Next.js middleware or on your hosting platform

Source: [`src/server-proxy.ts`](https://github.com/SocialGouv-OpenSource/matomo-next/blob/master/src/server-proxy.ts).
