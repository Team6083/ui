---
"@team6083/ui": minor
---

`DataTable` shows lists that a server sorts and pages by cursor, with no total.
`sort.manual` keeps `rows` in the order they came, without a made-up
`pagination.count`. A column's `sortDirections` lists the directions its header
goes through before going off (`["desc"]` for a key the server sorts newest
first only); the phone sort select keeps to them too. With a manual sort,
`sortDirections` alone makes a header sortable, without a `sortValue`.
`pagination` also takes `DataCursorPagination` (`page`, `hasNext`,
`onPrevious`, `onNext`, `loading`): a pager with previous and next around the
page number, and no range or page numbers. Tables that pass neither look and
behave as before.
