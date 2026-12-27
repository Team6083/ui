# Changelog

## [0.6.0] - 2026-12-28

### Minor Changes

- Runtime config accepts either `apiBaseUrl` or a non-empty `apis` map of named
  services with a `baseUrl` each. `BaseRuntimeConfig` is now a union. Check
  `config.apis` before using the corresponding API settings and use an
  intersection to add app fields.

  `parseBaseConfig` and `baseConfigIssues` take `requires`, either
  `"apiBaseUrl"` or a list of service names, and report a config that uses the
  other form or lacks a required service. `parseBaseConfig` then returns the
  matching new type, `SingleApiRuntimeConfig` or
  `NamedApisRuntimeConfig<Service>`. Apps that read only one form should pass
  it.
- `TitleBar` keeps the description the same distance below the title even when
  the actions in `end` are taller. Long descriptions wrap before the actions.
- Table rows no longer paint the page's background: a `DataTable` or
  `Table.Root` takes the color of the card or dialog it is in, instead of
  showing as a black block in dark mode. The hover of a clickable `DataTable`
  row is now translucent, so it shows on every surface.

  A `stickyHeader` header stays opaque, in the color of the `Card.Root`,
  `Dialog` or `Drawer` around it, else the page's. On a surface of your own, set
  `--table-header-bg` to its color. Sticky cells or rows made by hand need a
  background of their own.

## [0.5.1] - 2026-12-16

### Patch Changes

- `memberDisplayName` can be called from server code, such as an auth callback
  that builds the stored name. It moved out of the `"use client"` avatar module,
  where React Server Components refused the call; imports from the package are
  unchanged.

## [0.5.0] - 2026-12-16

### Minor Changes

- `DataTable` shows lists that a server sorts and pages by cursor, with or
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
- `FilterBar` takes `grouping` (`options`, `value`, `onChange`) and shows a
  `GroupByMenu` between the search box and the 篩選 button. `GroupByMenu` is the
  control for grouping the rows of a `DataTable`: a button that shows the
  current grouping and opens the choices (`options`, with "No grouping" added),
  and an ✕ beside it that removes the grouping. `value` is `null` when not
  grouped; a value that is not in `options` shows as not grouped. Grouping is a
  display choice, not a filter, so it is not counted in `activeCount` and Clear
  filters leaves it.
- The small icon buttons Chakra left with the arrow cursor now show the pointer
  like every other button: the ✕ and ▼ of `Combobox`, the ✕ of `Select` and
  `Tag`, and the calendar and ✕ of `DatePicker`. Disabled, they show
  `not-allowed`.
- `MemberCombobox` picks one member, or several with `multiple`, from a list
  searched by any part of their name, username, `keywords` (such as a student
  number) or email before the "@", by the start of their whole email when the
  search has an "@", and by the start of their id. Names show as
  `memberDisplayName` builds them, with the username and email under each. With
  `name`, the picked ids are submitted in a form. `memberMatches` is the same
  search, for filtering members elsewhere.
- `memberDisplayName` gives the name to show for a member from their profile's
  name claims: their `nickname` when `name_preference` is `"nickname"`, else
  `given_name`, `middle_name` and `family_name` in the order
  `name_order_preference` asks for. Without that preference, a name in Chinese,
  Japanese or Korean puts the family name first and other names put the given
  name first. Parts are joined without spaces when all of them are CJK
  ("林怡君"), with spaces otherwise ("Ada King Lovelace"). A profile with no name
  parts falls back to `name`, then `nickname`.
- Read-only fields now look read-only, so they no longer pass for editable ones
  until someone types. Their text stays full strength, unlike disabled. Fields
  with a box (Input, Textarea, NumberInput, PinInput, Select, Combobox,
  TagsInput, DatePicker, ColorPicker) get a muted fill, or a plain border on the
  `subtle` variant, and hide the buttons that would change the value. Checkbox,
  RadioGroup, Switch, CheckboxCard and RadioCard turn muted gray instead of the
  palette's color; SegmentGroup and RatingGroup only lose the clickable cursor.
  Fields an app has set `readOnly` on change look without any code change.

### Patch Changes

- `MemberCombobox`'s remove label and `SelectionBar`'s count no longer treat `$`
  patterns (`$$`, `$&`) in a name as replacement patterns, so a name like
  "Cost $$" reads as written.

## [0.4.0] - 2026-12-04

### Minor Changes

- `DataTable`: a column whose `cell` returns `null`, `undefined`, `false` or `""`
  has no value for that row (`0` still counts as a value). On a phone the card
  leaves out that line, label included; the `primary` line always stays, and a
  card keeps at least one line. The table shows the new `emptyCell` prop, e.g.
  `emptyCell="—"`, read out to screen readers as "No value" / "無資料", or
  nothing by default. Apps that return a dash today see no change; apps that
  return `null` lose the empty "label:" lines on cards.
- `DataTable` takes `onRowClick` to make whole rows clickable with a pointer,
  e.g. to open a record. Clicks stay with what they land on when that is a link,
  button, input, other control, the checkbox, the ⋯ menu or anything under
  `data-row-click-ignore`; drags that select text and clicks that close an open
  menu or popover do not open a row either. Rows take no focus, so keep a link
  to the record in the row for keyboards and screen readers.
- `InfoTip` takes `status`, named like Chakra's `Alert status`: `"info"` (the
  default gray ⓘ), `"warning"` (an orange triangle) or `"error"` (a red
  circle). Its button's label is now translated and says what pressing it does
  ("More info" / "更多資訊", "Show warning" / "查看警告", "Show error" /
  "查看錯誤") instead of the English "info".
- `SelectionBar` fits the count and the main action on one line on a phone.
  Below `sm`, Clear selection is an ✕ with a tooltip (still named "Clear
  selection" / "取消選取" for screen readers). The count is never shortened;
  actions that do not fit move to a row of their own. From `sm` up the bar
  looks as before.

### Patch Changes

- `DataTable`: every checkbox now lines up with the text beside it, in the
  header, on group headings, on rows and on phone cards; each sat 1.5 to 3px
  above it. The ⋯ button on a phone card lines up with the card's first line
  too. A group heading's line sits in the middle of its row, with the same
  space above and below.
- `FactList`: a fact is as tall as its own content rather than its grid row,
  so a badge beside a taller fact no longer stretches. A long unbroken value,
  such as a URL or a reference, wraps inside its column instead of running into
  the next, also when it sits in an element such as a `Text`, `Code` or `Link`.

## [0.3.0] - 2026-11-27

### Minor Changes

- `AppShell`'s `nav` accepts a group: `{ label, icon?, items: [...] }`, where
  `items` are the same links as top-level items. On desktop the group is a ghost
  button with a chevron that opens a menu of its pages, highlighted while any of
  them is active; the active one is shaded and marked `aria-current="page"`. In the phone
  drawer it is a heading with its pages indented beneath it; picking one closes
  the drawer. Links still go through `renderLink`. A group is for admin-style
  sets of pages that share one entry, one level deep. `NavItem` is now
  `NavLink | NavGroup` (both exported); existing `nav` arrays keep working.

  Code that reads `item.href` from a `NavItem` no longer type-checks; type it as
  `NavLink` instead. A group with no items is not shown, so apps can filter its
  items by permission.
- `DataTable` looks like a plain Chakra table, as OverHours' tables did: no
  border or rounded frame around it on desktop, and no fill behind the header
  row (the header text stays muted). An app that wants the list set apart puts
  its `FilterBar`, table and pager together in a `Card.Root`.

  Style props passed to `DataTable` (`mt`, `w`, `maxW`, `display`, `css`…) now
  apply to the whole block (phone sort control, table and pager) instead of the
  table inside it, and an empty list's `empty` content gets them too. That
  includes props apps may have meant for the table, such as `minW`,
  `tableLayout`, `bg` or `borderWidth`; to style the table itself use
  `css={{ "& table": { … } }}`. The table's own props (`size`, `variant`,
  `striped`, `aria-label`…) still reach `Table.Root`.
- `DataTable` can sort and paginate, both opt-in and controlled by the app like
  `selection`.

  - `sort={{ by, onChange }}` with a `sortValue` on a column makes its header a
    button: ascending, descending, then off (`by: null`, back to the app's row
    order). The sorted header sets `aria-sort` and shows an arrow. Strings compare
    in the `UiProvider` locale, numbers and dates numerically, `null` last either
    way. With `groupBy`, rows sort within each group and the groups keep their
    order. On a phone, where cards have no headers, the table shows a sort select
    with a direction button instead.
  - `pagination={{ page, pageSize, onPageChange }}` slices `rows` after sorting
    and before grouping, with the range ("11–20 / 134") and page buttons under
    the table (prev / "3 / 14" / next on a phone). `onPageSizeChange` adds a
    rows-per-page select (`pageSizes`, default `[10, 25, 50]`); `count` is for
    server paging, where `rows` is already the current page and the table sorts
    nothing itself. The pager is hidden when everything fits on one page. Picks
    persist across pages; the header checkbox picks the current page. When the
    list shrinks below the current page, the table calls `onPageChange` with the
    last page.

  New exports: `DataSort`, `DataPagination`, `SortDirection`.
- `FactList` and `Totals` are built on Chakra's `DataList`. Their props are the
  same and they take `DataList.Root` props, but their text follows DataList's
  sizes: labels and values are `sm` by default (`size="lg"` for body-size text).
  `FactList` keeps `minChildWidth`, which now defaults to 9rem on a phone (two
  columns) and 12rem from md; apps that passed `{ base: "9rem", md: "12rem" }`
  can drop it.
- `TitleBar` replaces `PageHeader` and `SectionHeader`, which are removed. It
  assumes nothing about where it sits, so the same component heads a page, a
  section, a card or a dialog. Its slots are named by place, not by content:

  - `level` (1–4) sets the heading and its default size (`3xl`, `2xl` below
    `md`; then `xl`, `md`, `sm`); `size` overrides the size. It is `2` by
    default.
  - `start` goes before the title (a back button, an avatar, an icon), `after`
    right behind it (a status, a count, small tools), `end` on the right
    (actions), all on one line; `description` goes under the title, lined up
    with it.
  - `end` never wraps; on a phone the app keeps it short, e.g. icon-only
    buttons below `sm`.
  - When the title's line runs out of room, `after` moves under the title as
    one group. `keepAfterInline` keeps it beside the title and wraps the title
    instead, for a status that reads with the title.
  - It sets no margin; space it from its container.

  To migrate:

  - `<PageHeader title badge actions />` →
    `<TitleBar level={1} title after end />`, plus the spacing the page needs
    (the old one had `mb="4"`).
  - `<SectionHeader title count={n} tools actions />` →
    `<TitleBar title after={<><Badge colorPalette="brand">{n}</Badge>{tools}</>} end />`
    (the old one had `mb="3"`). Use `colorPalette="brand"` only for a live list.
  - `<SectionHeader as="h3" />` → `<TitleBar level={3} />`.

### Patch Changes

- `DataTable`'s header row lines up with the rows under it on desktop: the
  select-all checkbox now sits over the row checkboxes, and the column headings
  start where the cell text starts, instead of 4px to the left.
- `DataTable`'s sortable numeric columns put the sort arrow before the heading,
  so the heading ends where the numbers under it end. A group heading row no
  longer spans one column more than the table has when rows can be picked.
- `FilterBar`'s filter popover no longer slides sideways while filters are set or
  cleared, even though the button grows and shrinks with the count badge (and, on
  a phone, moves as the search box makes room). While open, it keeps the button's
  horizontal place and width from when it opened; it still follows scrolling,
  flips above the button when there is no room, and re-places as its own content
  grows. The next open uses the button's new size. Apps can drop CSS that set the
  trigger's `minW` through `data-scope` / `data-part` selectors. Passing
  `getAnchorElement` in `positioning` replaces this.
- `useFrontendOutdated` and `AppCommitProvider`'s `pollUrl` no longer poll when
  `buildCommit` isn't a SHA (`dev`, `unknown`, `1.2.0`): such a build can never
  be reported as outdated, so the requests were wasted. The README now lists
  `useReloadNeeded`, says what to use for `url` instead of a relative
  `BASE_URL`, and its Vite snippet reads the commit from the resolved config, so
  `version.json` matches the page when `root` or `envDir` is set.

## [0.2.0] - 2026-11-22

### Minor Changes

- `BuildInfo` takes a `name` for this page's build and the builds of the other components it works with as `components` (`[{ name: "API", version, commit, builtAt }]`, e.g. from `GET /api/v1/meta`). The line shows this page's own build, with a warning mark while the app is outdated. Clicking it lists every build's version, commit and build time, with a button that copies them for an issue.

  The line shows the version, else the short commit, in the footer's own color; the build time moves to the details. Only an outdated app's build stands out, in orange with a warning mark.
- `useFrontendOutdated({ buildCommit, url })` is an optional check for a newer front end: it fetches a version file deployed with the front end (e.g. `/version.json` holding `{ "commit": "…" }`) on load, whenever the tab becomes visible again and every `pollIntervalMs` (five minutes by default), and turns true once that commit differs from the build's. It asks no API, so it works however many APIs a page calls. Pass it to `AppCommitProvider`'s new `frontendOutdated`: the banner and `BuildInfo`'s mark show, but `useAppOutdated` stays false and `useCommitCheckedFetch` keeps allowing writes. The banner then says a newer version is available instead of that saving is paused (`outdated.frontendDescription` in the messages). `useReloadNeeded` is true for either kind.

### Patch Changes

- Releases move to npm, where installing needs no token; from this one on, each carries provenance. 0.1.0 is on npm too. Prereleases stay on GitHub Packages. Apps on 0.1.0: remove the `@team6083` lines from `.npmrc`, and the `packages: read` permission and `NODE_AUTH_TOKEN` from the steps that install dependencies.

## [0.1.0] - 2026-11-20

The first release. `0.1.0-alpha.<n>` prereleases came before it.

### Theme and setup

- `system`: the team theme on Chakra's defaults, with a `brand` palette (Chakra's
  blue until the team picks a color); fonts stay Chakra's system stack.
- `UiProvider`: Chakra, color mode and the package's locale (`en`, `zh-TW`).
- Chakra snippets: color mode (`ColorModeButton` offers system, light and dark),
  `Toaster`, `Tooltip`, `ToggleTip`, `InfoTip`.

### Standard blocks

- `StatusPage`, `NoAccessPage`, `ConfigErrorPage`.
- `createRuntimeConfig`, `loadRuntimeConfig` (an HTML answer, the SPA fallback,
  counts as a missing `config.json`), `parseBaseConfig`.
- `AppCommitProvider` (compares the build's commit with `X-App-Commit`, or takes
  `outdated` from apps that detect a new build themselves), `AppOutdatedBanner`,
  `useCommitCheckedFetch`, `commitsDiffer`.
- `readApiError`, `ApiError`, `useApiErrorMessage`.

### Layout

- From OverHours: `AppShell` (header, pages, color mode, account, phone drawer,
  footer, update banner; `width="wide"` for apps with wide tables),
  `PageColumn` (a page's 5xl column inside a wide app), `AccountMenu` (the
  app's own items as children), `LanguageMenu`, `SignOutMenuItem`,
  `SignInButton`, `BuildInfo`, `MemberAvatar`, `PageHeader` (with a `badge`
  beside the title), `SectionHeader`, `EmptyState`.

### Data pages

- `DataTable`: cards on a phone, row actions in a ⋯ menu, picking rows by row,
  group and all, group headings.
- `FilterBar` (search and one button for the filters; `positioning` sets where
  the popover opens, and it scrolls on short screens), `SelectionBar`,
  `FactList`, `Totals`.

### Docs

- `DESIGN.md`: the team's design rules, with OverHours as the reference,
  including "Data pages" and "Reviewing a change".

[Unreleased]: https://github.com/Team6083/ui/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/Team6083/ui/releases/tag/v0.1.0
