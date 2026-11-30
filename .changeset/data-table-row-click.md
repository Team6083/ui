---
"@team6083/ui": minor
---

`DataTable` takes `onRowClick` to make whole rows clickable with a pointer,
e.g. to open a record. Clicks stay with what they land on when that is a link,
button, input, other control, the checkbox, the ⋯ menu or anything under
`data-row-click-ignore`; drags that select text and clicks that close an open
menu or popover do not open a row either. Rows take no focus, so keep a link
to the record in the row for keyboards and screen readers.
