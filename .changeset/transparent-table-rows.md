---
"@team6083/ui": minor
---

Table rows no longer paint the page's background: a `DataTable` or `Table.Root` takes the color of the card or dialog it is in, instead of showing as a black block in dark mode. The hover of a clickable `DataTable` row is now translucent, so it shows on every surface.

A `stickyHeader` header stays opaque, in the color of the `Card.Root`, `Dialog` or `Drawer` around it, else the page's. On a surface of your own, set `--table-header-bg` to its color. Sticky cells or rows made by hand need a background of their own.
