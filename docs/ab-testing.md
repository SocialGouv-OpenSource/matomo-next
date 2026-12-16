# A/B testing

Integrate Matomo's [A/B Testing plugin](https://plugins.matomo.org/AbTesting) with your Next.js application.

## Prerequisites

- Matomo instance with the **A/B Testing** plugin enabled
- Experiments configured in your Matomo dashboard

## Quick Start

### 1. Define your tests

Create a configuration file for your experiments:

```ts
// config/ab-tests.ts
import type { ABTestDefinition } from "@socialgouv/matomo-next";

export const AB_TESTS: ABTestDefinition[] = [
  {
    name: "homepage-hero", // Must match Matomo experiment name
    percentage: 100, // % of visitors included
    variations: [{ name: "original" }, { name: "new-hero" }],
  },
];
```

### 2. Pass tests to the tracker

Pass `abTests` to `trackAppRouter` or `trackPagesRouter`:

```tsx
// app/matomo.tsx
"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { trackAppRouter } from "@socialgouv/matomo-next";
import { AB_TESTS } from "@/config/ab-tests";

export function Matomo() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    trackAppRouter({
      url: process.env.NEXT_PUBLIC_MATOMO_URL!,
      siteId: process.env.NEXT_PUBLIC_MATOMO_SITE_ID!,
      pathname,
      searchParams,
      abTests: AB_TESTS,
    });
  }, [pathname, searchParams]);

  return null;
}
```

For the Pages Router:

```tsx
// pages/_app.tsx
import type { AppProps } from "next/app";
import { useEffect } from "react";
import { trackPagesRouter } from "@socialgouv/matomo-next";
import { AB_TESTS } from "@/config/ab-tests";

export default function App({ Component, pageProps }: AppProps) {
  useEffect(() => {
    trackPagesRouter({
      url: process.env.NEXT_PUBLIC_MATOMO_URL!,
      siteId: process.env.NEXT_PUBLIC_MATOMO_SITE_ID!,
      abTests: AB_TESTS,
    });
  }, []);

  return <Component {...pageProps} />;
}
```

### 3. Use the variant in your components

```tsx
"use client";

import { useABTestVariant } from "@socialgouv/matomo-next";

export function HeroSection() {
  const variant = useABTestVariant("homepage-hero");

  if (variant === "new-hero") {
    return <NewHeroSection />;
  }

  // Default / original / loading state
  return <OriginalHeroSection />;
}
```

## API Reference

### `abTests` (InitSettings option)

Test definitions for `trackAppRouter` or `trackPagesRouter`. They are registered once, on the first page that `excludeUrlsPatterns` does not exclude. Changing the list afterwards has no effect.

```ts
trackAppRouter({
  url: "https://matomo.example.com",
  siteId: "1",
  pathname,
  searchParams,
  abTests: [
    {
      name: "homepage-hero",
      percentage: 100,
      variations: [{ name: "original" }, { name: "new-hero" }],
    },
  ],
});
```

### `initABTesting(params)` (advanced)

Call it yourself to register tests later, for example after a consent. Call the tracker first: without its queue, `initABTesting` does nothing.

| Parameter             | Type                 | Required | Description                      |
| --------------------- | -------------------- | -------- | -------------------------------- |
| `enabled`             | `boolean`            | yes      | Master switch                    |
| `pathname`            | `string`             | yes      | Current pathname                 |
| `tests`               | `ABTestDefinition[]` | yes      | Array of experiment definitions  |
| `excludeUrlsPatterns` | `RegExp[]`           | no       | Do nothing if `pathname` matches |

### `ABTestDefinition`

| Field           | Type                | Required | Description                                   |
| --------------- | ------------------- | -------- | --------------------------------------------- |
| `name`          | `string`            | yes      | Experiment name (must match Matomo dashboard) |
| `percentage`    | `number`            | yes      | Percentage of visitors included (0–100)       |
| `variations`    | `ABTestVariation[]` | yes      | Array of `{ name: string }`                   |
| `startDateTime` | `string`            | no       | ISO 8601 start date                           |
| `endDateTime`   | `string`            | no       | ISO 8601 end date                             |
| `trigger`       | `() => boolean`     | no       | Return `false` to leave the visitor out       |

### `useABTestVariant(testName, timeoutMs?)`

React hook that returns the activated variant name.

- Returns `null` while the test is loading, or if the visitor does not take part in it
- Returns the variant `string` once Matomo activates a variation
- Checks every 100 ms, and gives up after `timeoutMs` (5000 by default)

```ts
const variant = useABTestVariant("homepage-hero");
// variant: "original" | "new-hero" | null
```

### `useABTestVariantSync(testName)`

The same hook, built on `useSyncExternalStore`: if the variant is already known, the first client render has it. It also checks every 100 ms, but has no timeout.

### `getABTestState(testName)`

Reads the state of a test outside React. Returns `null` if the test is not registered.

```ts
const state = getABTestState("homepage-hero");
// { abTest: "homepage-hero", variant: "new-hero", isReady: true }
```

### `readABTestState(testName)`

Does the same as `getABTestState`.

## Advanced Usage

### Scheduled experiments

```ts
{
  name: "summer-sale",
  percentage: 100,
  variations: [{ name: "original" }, { name: "sale-banner" }],
  startDateTime: "2025-06-01T00:00:00Z",
  endDateTime: "2025-08-31T23:59:59Z",
}
```

### Custom triggers

Only include logged-in visitors:

```ts
{
  name: "premium-feature",
  percentage: 100,
  variations: [{ name: "original" }, { name: "new-feature" }],
  trigger: () => {
    return document.cookie.includes("logged_in=true");
  },
}
```

### Excluding URLs

The `excludeUrlsPatterns` of the tracker apply to the A/B tests too. If the visitor lands on an excluded page, the tests are registered on the next page that is not excluded:

```ts
trackAppRouter({
  url: "https://matomo.example.com",
  siteId: "1",
  pathname,
  searchParams,
  excludeUrlsPatterns: [/^\/admin/, /^\/api/],
  abTests: AB_TESTS,
});
```

`initABTesting` only tests its patterns against `pathname`:

```ts
initABTesting({
  enabled: true,
  pathname,
  excludeUrlsPatterns: [/^\/admin/, /^\/api/],
  tests: AB_TESTS,
});
```

### Multiple concurrent experiments

Each test has its own state:

```ts
const heroVariant = useABTestVariant("homepage-hero");
const ctaVariant = useABTestVariant("cta-color");
```

## How It Works

1. On the first page that is not excluded, the tracker calls `initABTesting()` with your `abTests`
2. `initABTesting()` pushes an `AbTesting::create` command for each test to the `_paq` queue
3. Matomo's A/B Testing plugin evaluates participation and assigns a variant
4. The assigned variant is stored in `window.__MATOMO_AB_TEST__`
5. `useABTestVariant()` reads it until a variant is ready, or until its timeout
6. Your component re-renders with the correct variant
