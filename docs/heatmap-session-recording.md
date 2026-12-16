# Heatmap and session recording

[Heatmap & Session Recording](https://plugins.matomo.org/HeatmapSessionRecording) is a Matomo plugin. It must be installed on your Matomo instance, and the heatmaps and recordings are created there. The library loads the script of the plugin and passes it your settings. It is disabled by default.

```js
trackPagesRouter({
  url: MATOMO_URL,
  siteId: MATOMO_SITE_ID,
  enableHeatmapSessionRecording: true,
});
```

With `trackAppRouter`, also pass `pathname` and `searchParams`.

The script is loaded from `{url}/plugins/HeatmapSessionRecording/tracker.min.js`, or through the [proxy](./server-side-proxy.md) when it is configured.

## Settings

Pass them in `heatmapConfig`:

```js
trackPagesRouter({
  url: MATOMO_URL,
  siteId: MATOMO_SITE_ID,
  enableHeatmapSessionRecording: true,
  heatmapConfig: {
    recordMovements: false,
    maxCaptureTime: 25 * 60,
    trigger: () => document.cookie.includes("recording=accepted"),
  },
});
```

| Setting                        | Type                                     | Default                      | Description                                                                                                                                           |
| ------------------------------ | ---------------------------------------- | ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `captureKeystrokes`            | `boolean`                                | `false`                      | By default, the library tells the plugin never to record keystrokes. With `true`, the settings of each recording in Matomo apply                      |
| `recordMovements`              | `boolean`                                | `true`                       | Set to `false` to stop recording mouse and touch movements. Move heatmaps then have no data                                                           |
| `maxCaptureTime`               | `number`                                 | none, the plugin uses 15 min | Maximum recording time of a page view, in seconds. Matomo recommends less than 29 minutes, since it starts a new visit after 30 minutes of inactivity |
| `disableAutoDetectNewPageView` | `boolean`                                | `false`                      | Set to `true` if you send page views that do not match a new page: they no longer restart the recording                                               |
| `trigger`                      | `(config: { id?: number }) => boolean`   | none                         | Called for each heatmap or recording. Return `false` to skip it                                                                                       |
| `addConfig`                    | `{ heatmap?: object, session?: object }` | none                         | Choose what to record yourself. See [Manual configuration](#manual-configuration)                                                                     |

### Manual configuration

By default, the plugin asks Matomo on each page view which heatmap or recording applies. With `addConfig`, you decide it yourself:

```js
trackPagesRouter({
  url: MATOMO_URL,
  siteId: MATOMO_SITE_ID,
  enableHeatmapSessionRecording: true,
  heatmapConfig: {
    addConfig: {
      heatmap: { id: 5, sample_rate: "100.0" },
      session: { id: 6, sample_rate: "10.0", min_time: 30 },
    },
  },
});
```

The IDs are those of the heatmap and the recording in Matomo. `session` also accepts `keystrokes` and `activity`. An empty object, `addConfig: {}`, records nothing. The [Matomo reference](https://developer.matomo.org/guides/heatmap-session-recording/reference) describes each property.

Up to version 1.15.0, `addConfig` had no effect. `sessionRecording`, the former name of `session`, is still accepted.

## What the plugin masks

According to the [Matomo documentation](https://developer.matomo.org/guides/heatmap-session-recording/setup), when keystrokes are recorded:

- the text typed in form fields is replaced with asterisks;
- `password`, `tel` and `email` inputs and common credit card fields are always masked;
- 7 to 24 digits in sequence are masked, and so is any text that contains an `@`;
- form fields inside an iframe are not recorded.

The rest of the page is recorded as it is displayed. Mask personal data with an attribute:

```html
<!-- Mask an element and its content -->
<div data-matomo-mask>Jane Doe</div>

<!-- Record the text typed in this field as it is -->
<input type="text" name="product" data-matomo-unmask />
```

An excluded page is not tracked, but the plugin is still loaded on it. Use `trigger` to skip pages that must not be recorded.

## Test a recording

When the sample rate is below 100%, add a parameter to the URL of the page:

- `?pk_hsr_forcesample=1` records your visit;
- `?pk_hsr_forcesample=0` does not record it.
