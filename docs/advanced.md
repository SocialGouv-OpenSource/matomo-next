# Configuration

Every option of `trackAppRouter` and `trackPagesRouter`. Both functions accept the same settings.

## Options

| Option                          | Type                     | Default                                             | Description                                                                                                                              |
| ------------------------------- | ------------------------ | --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `siteId`                        | `string`                 | required                                            | ID of the site in Matomo                                                                                                                 |
| `url`                           | `string`                 | none                                                | Address of the Matomo instance, with its sub-path if it has one. Required unless the [server-side proxy](./server-side-proxy.md) is used |
| `useProxy`                      | `boolean`                | `true`                                              | Use the proxy instead of `url` when `withMatomoProxy()` is configured                                                                    |
| `pathname`                      | `string`                 | `""`                                                | App Router only, required there: the value of `usePathname()`                                                                            |
| `searchParams`                  | `URLSearchParams`        | none                                                | App Router only: the value of `useSearchParams()`                                                                                        |
| `jsTrackerFile`                 | `string`                 | `"matomo.js"`, or the random name set by the proxy  | File name of the tracker script                                                                                                          |
| `phpTrackerFile`                | `string`                 | `"matomo.php"`, or the random name set by the proxy | File name of the tracking endpoint                                                                                                       |
| `excludeUrlsPatterns`           | `RegExp[]`               | `[]`                                                | Pages that are not tracked. See [Exclude pages](#exclude-pages)                                                                          |
| `cleanUrl`                      | `boolean`                | `false`                                             | Remove the query string and the hash from tracked URLs. See [Clean URLs](#clean-urls)                                                    |
| `searchRoutes`                  | `string[]`               | `["/recherche", "/search"]`                         | Routes tracked as site searches. See [Site search](#site-search)                                                                         |
| `searchKeyword`                 | `string`                 | `"q"`                                               | Query parameter that holds the search text                                                                                               |
| `disableCookies`                | `boolean`                | `false`                                             | Track without cookies                                                                                                                    |
| `enableHeartBeatTimer`          | `boolean`                | `false`                                             | Measure the time spent on a page more accurately. See [Heartbeat timer](#heartbeat-timer)                                                |
| `heartBeatTimerInterval`        | `number`                 | none, Matomo then uses 15                           | Interval of the heartbeat timer, in seconds                                                                                              |
| `enableHeatmapSessionRecording` | `boolean`                | `false`                                             | Load the [Heatmap & Session Recording](./heatmap-session-recording.md) plugin                                                            |
| `heatmapConfig`                 | `HeatmapConfig`          | `{}`                                                | Settings of that plugin                                                                                                                  |
| `abTests`                       | `ABTestDefinition[]`     | none                                                | [A/B tests](./ab-testing.md) to register                                                                                                 |
| `nonce`                         | `string`                 | none                                                | Nonce of the injected scripts. See [Security](./security.md#nonce)                                                                       |
| `trustedPolicyName`             | `string`                 | `"matomo-next"`                                     | Name of the Trusted Types policy. See [Security](./security.md#trusted-types)                                                            |
| `debug`                         | `boolean`                | `false`                                             | Write messages to the console. See [Debug mode](#debug-mode)                                                                             |
| `onInitialization`              | `() => void`             | none                                                | See [Callbacks](#callbacks)                                                                                                              |
| `onRouteChangeStart`            | `(path: string) => void` | none                                                | See [Callbacks](#callbacks)                                                                                                              |
| `onRouteChangeComplete`         | `(path: string) => void` | none                                                | See [Callbacks](#callbacks)                                                                                                              |
| `onScriptLoadingError`          | `() => void`             | none                                                | See [Callbacks](#callbacks)                                                                                                              |

The types `InitSettings` and `HeatmapConfig` are exported by the package.

The examples below use `trackPagesRouter`. With `trackAppRouter`, also pass `pathname` and `searchParams`.

## Exclude pages

```js
trackPagesRouter({
  url: MATOMO_URL,
  siteId: MATOMO_SITE_ID,
  excludeUrlsPatterns: [/^\/login/, /\?token=/],
});
```

Patterns are tested against the path and the query string, for example `/login?token=abc`, on the landing page and on each navigation. With the Pages Router, the hash is included.

For an excluded page:

- no page view is sent, and the route change callbacks are not called;
- its URL is never sent as the URL or the referrer of another page;
- A/B tests wait for the first page that is not excluded.

The tracker script is still loaded. Events that you send yourself from an excluded page are sent too. If the visitor landed on that page, Matomo attaches the address of the page to them.

## Clean URLs

```js
trackPagesRouter({
  url: MATOMO_URL,
  siteId: MATOMO_SITE_ID,
  cleanUrl: true,
});
```

| Visited URL                | `cleanUrl: false`          | `cleanUrl: true`           |
| -------------------------- | -------------------------- | -------------------------- |
| `/products?id=123`         | `/products?id=123`         | `/products`                |
| `/search?q=keyword&page=2` | `/search?q=keyword&page=2` | `/search?q=keyword&page=2` |

Search routes keep their query string.

## Site search

When the visitor navigates to a search route, a site search is sent in place of the page view. The search text is read from the `q` parameter by default.

```js
trackPagesRouter({
  url: MATOMO_URL,
  siteId: MATOMO_SITE_ID,
  searchRoutes: ["/find"],
  searchKeyword: "query", // /find?query=...
});
```

A search route matches itself and its sub-paths: `/search` matches `/search`, `/search?q=a` and `/search/images`, but not `/search-guide`.

With the Pages Router, a search page opened directly is sent as a page view.

## Disable cookies

```js
trackPagesRouter({
  url: MATOMO_URL,
  siteId: MATOMO_SITE_ID,
  disableCookies: true,
});
```

See [Privacy](./security.md#privacy) for what this option does and does not cover.

## Heartbeat timer

Matomo measures the time spent on a page from the next request. Without another page view, it cannot tell how long the visitor stayed. With the heartbeat timer, the tracker also sends a request when the visitor leaves or hides the page, if they stayed at least `heartBeatTimerInterval` seconds.

```js
trackPagesRouter({
  url: MATOMO_URL,
  siteId: MATOMO_SITE_ID,
  enableHeartBeatTimer: true,
  heartBeatTimerInterval: 30,
});
```

## Debug mode

```js
trackPagesRouter({
  url: MATOMO_URL,
  siteId: MATOMO_SITE_ID,
  debug: process.env.NODE_ENV === "development",
});
```

The console then shows:

- a warning when there is neither a `url` nor a proxy, so nothing is tracked;
- the pages that are excluded;
- each step of the Heatmap & Session Recording setup, and its loading error.

To know when the tracker script itself fails to load, use `onScriptLoadingError`.

## Callbacks

- `onInitialization()`: called once, before the first page view is queued.
- `onRouteChangeStart(path)`: called on each navigation to a page that is not excluded, before its page view is sent. With the App Router, the new page is already displayed.
- `onRouteChangeComplete(path)`: called when the navigation is complete. With the App Router, the page view is queued just before.
- `onScriptLoadingError()`: called when the tracker script fails to load. It is also called for the Heatmap & Session Recording script.

The route change callbacks are not called for the landing page.

```js
import { push, trackPagesRouter } from "@socialgouv/matomo-next";

trackPagesRouter({
  url: MATOMO_URL,
  siteId: MATOMO_SITE_ID,
  onInitialization: () => {
    push(["setCustomDimension", 1, "premium"]);
  },
  onRouteChangeStart: (path) => {
    console.log("Navigating to", path);
  },
  onScriptLoadingError: () => {
    console.error("The Matomo script could not be loaded");
  },
});
```

## Deprecated names

`initAppRouter` and `initPagesRouter` are the former names of `trackAppRouter` and `trackPagesRouter`. They still work. `init` is deprecated too: it calls `trackAppRouter` when `pathname` or `searchParams` is set, and `trackPagesRouter` otherwise.
