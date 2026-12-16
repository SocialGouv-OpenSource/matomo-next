# Security and privacy

## Content Security Policy

### Nonce

If your policy uses nonces, pass the nonce of the request. It is set on every script that the library injects:

```js
trackPagesRouter({
  url: MATOMO_URL,
  siteId: MATOMO_SITE_ID,
  nonce: "your-nonce-value",
});
```

### Trusted Types

The URL of every injected script goes through one Trusted Types policy: the tracker, the [Heatmap & Session Recording](./heatmap-session-recording.md) plugin and the [Tag Manager](./tag-manager.md) container. If you enforce Trusted Types, allow the name of that policy, next to the ones that Next.js needs:

```txt
Content-Security-Policy: require-trusted-types-for 'script'; trusted-types matomo-next nextjs nextjs#bundler;
```

To use another name:

```js
trackPagesRouter({
  url: MATOMO_URL,
  siteId: MATOMO_SITE_ID,
  trustedPolicyName: "your-policy-name",
});
```

If you use `initTagManager` with the tracker, give both the same name, or allow both names.

## Privacy

These options reduce the data that you collect. They do not make a site compliant with the GDPR by themselves: that also depends on the settings of your Matomo instance, on what you track, and on what you tell your visitors.

### Cookies

With `disableCookies`, the Matomo tracker sets no cookie:

```js
trackPagesRouter({
  url: MATOMO_URL,
  siteId: MATOMO_SITE_ID,
  disableCookies: true,
});
```

### Pages and URLs

Do not track pages that contain personal data or secrets in their URL, and remove the query string from the others:

```js
trackAppRouter({
  url: MATOMO_URL,
  siteId: MATOMO_SITE_ID,
  pathname,
  searchParams,
  excludeUrlsPatterns: [/^\/admin/, /\?token=/],
  cleanUrl: true,
});
```

See [Exclude pages](./advanced.md#exclude-pages) for what is sent from an excluded page, and [Clean URLs](./advanced.md#clean-urls).

### Do Not Track

The browser sends the `DNT` header to Matomo by itself. With the [server-side proxy](./server-side-proxy.md), the handler forwards it. Whether Matomo respects it is a setting of your Matomo instance.
