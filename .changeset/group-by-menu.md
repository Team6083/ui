---
"@team6083/ui": minor
---

`GroupByMenu` is the control for grouping the rows of a `DataTable`, for
`FilterBar`'s `actions`: a button that shows the current grouping and opens the
choices (`options`, with "No grouping" added), and an ✕ beside it that removes
the grouping. `value` is `null` when not grouped; a value that is not in
`options` shows as not grouped. Grouping is a display choice, not a filter, so
it is not counted in `activeCount` and Clear filters leaves it.
