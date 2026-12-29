---
"@team6083/ui": minor
---

Status colors are darker, so their text has at least 4.5:1 contrast. In light
mode `fg.error`, `fg.warning` and `fg.success` use the 700 shades. `green.solid`
is now `green.700` in both modes and `orange.solid` is `orange.700` in light
mode, which changes solid green and orange buttons and badges, success and
warning toasts, and the reload button of the update banner.

The font stack no longer starts with Inter: devices that have Inter installed
now show the system's font, like every other device.
