---
"@team6083/ui": minor
---

`DataTable`: a column whose `cell` returns `null`, `undefined`, `false` or `""`
has no value for that row. On a phone the card leaves out that line, label
included (the `primary` line always stays), and the table shows the new
`emptyCell` prop, e.g. `emptyCell="—"`, or nothing by default. Apps that
return a dash today see no change; apps that return `null` lose the empty
"label:" lines on cards.
