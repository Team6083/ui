---
"@team6083/ui": minor
---

`DataTable`: a column whose `cell` returns `null`, `undefined`, `false` or `""`
has no value for that row (`0` still counts as a value). On a phone the card
leaves out that line, label included; the `primary` line always stays, and a
card keeps at least one line. The table shows the new `emptyCell` prop, e.g.
`emptyCell="—"`, read out to screen readers as "No value" / "無資料", or
nothing by default. Apps that return a dash today see no change; apps that
return `null` lose the empty "label:" lines on cards.
