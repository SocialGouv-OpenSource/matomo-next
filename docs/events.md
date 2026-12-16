# Events

## sendEvent

```js
import { sendEvent } from "@socialgouv/matomo-next";

sendEvent({ category: "contact", action: "click phone" });

sendEvent({ category: "video", action: "play", name: "intro-video" });

sendEvent({
  category: "purchase",
  action: "buy",
  name: "product-123",
  value: 99,
});
```

| Parameter  | Type     | Required | Description                        |
| ---------- | -------- | -------- | ---------------------------------- |
| `category` | `string` | yes      | Category of the event              |
| `action`   | `string` | yes      | What happened                      |
| `name`     | `string` | no       | Label of the event                 |
| `value`    | `number` | no       | A number. It requires a `name` too |

## push

`push` adds any command of the [Matomo JavaScript tracker](https://developer.matomo.org/api-reference/tracking-javascript) to its queue. You can call it before the tracker is loaded. Call it in the browser only, for example in an event handler or an effect.

```js
import { push } from "@socialgouv/matomo-next";

// An event
push(["trackEvent", "contact", "click phone"]);

// A custom dimension, sent with the following requests
push(["setCustomDimension", 1, "premium-user"]);

// A goal
push(["trackGoal", 1]);
```

`sendEvent` has the same constraint, since it uses `push`.
