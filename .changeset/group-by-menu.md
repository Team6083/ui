---
"@team6083/ui": minor
---

`FilterBar` takes `grouping` (`options`, `value`, `onChange`) and shows a
`GroupByMenu` between the search box and the 篩選 button. `GroupByMenu` is the
control for grouping the rows of a `DataTable`: a button that shows the current grouping and opens the
choices (`options`, with "No grouping" added), and an ✕ beside it that removes
the grouping. `value` is `null` when not grouped; a value that is not in
`options` shows as not grouped. Grouping is a display choice, not a filter, so
it is not counted in `activeCount` and Clear filters leaves it.
