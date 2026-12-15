---
"@team6083/ui": minor
---

`DataTable` shows lists that a server sorts and pages by cursor, with or
without a total. `sort.manual` keeps `rows` in the order they came, without a
made-up `pagination.count`. A column's `sortDirections` lists the directions
its header goes through before going off (`["desc"]` for a key the server
sorts newest first only); the phone sort select keeps to them too. With a
manual sort, `sortDirections` alone makes a header sortable, without a
`sortValue`.

`pagination` takes `hasNext` for a server that pages by cursor: the pager then
offers previous and next around the page number, calling `onPageChange` with
the page before or after, and the rows-per-page select works as before. With
`count` too it also shows the page count and the number of rows; either way
the page is taken as given, never held to a page count. In development the
table warns when `hasNext` goes from a boolean to `undefined`, which turns a
cursor-paged table into a numbered one for a render. `pagination.loading`
makes the pager's buttons wait and marks the table `aria-busy`, with or
without a cursor. A cursor-paged table with no rows keeps its pager beside
`empty`, so an empty page with more after it, or an emptied later page, still
leads on or back. Tables that pass none of these look and behave as before.

An unsorted header of a column that sorts one way shows that direction's
arrow, faint, instead of both. On a phone, the button that flips the sort
direction no longer shows when the sort is by a column the table does not
show (the select then reads "Default order").
