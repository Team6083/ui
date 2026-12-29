# Design rules

How a team app looks. The reference is OverHours: when this file is silent,
do what OverHours does. The blocks in this package already follow these rules;
the rules are for what each app builds on top of them.

## Frame

- Every app uses `AppShell`: the app name (linking home) and the organization
  on the left; the pages, the color mode toggle and the account on the right;
  the pages fold into a drawer on phones; a quiet footer with the build.
- Content sits in one centered column, `maxW="5xl"`. Never let a page run the
  full width of a monitor: cards stretched across 1800px are mostly empty.
- The width is the app's, not the page's: set `AppShell width` once, so the
  header never moves while navigating. An app with wide tables uses
  `width="wide"` (8xl) and wraps its other pages in `PageColumn`.
- Navigation is ghost buttons with an icon and a word or two, never a row of
  blue text links. The current page is highlighted. Keep it to about five
  entries; admin pages share one: a nav group (`{ label: "管理", icon, items: [...] }`)
  that opens a menu of Users, Teams and the rest, and stays highlighted on any
  of them. A group is for admin-style sets of pages, one level, not for
  nesting the navigation in general; a landing page with tabs is not the way.
- The organization name comes from configuration (`ORG_NAME`, `config.json`),
  never from the code.
- No language picker in the header. The locale follows the browser; an app
  that needs a switch puts `LanguageMenu` in the account menu, where the
  languages stay folded under one 語言 item.
- The account menu holds the app's own account items (profile, settings,
  language) in the app's order, then `SignOutMenuItem` last.
- Color mode is one icon button with three choices: 跟隨系統, 淺色, 深色.

## Color

- Chakra's gray is the default palette: solid buttons are near-black, links
  and text are `fg`. Do not set `colorPalette` on `html` or `body`.
- `brand` marks what is the user's or what is now: today, "You", the current
  user's name, the count of a live list, the main action of a card (簽到).
  A page has a few brand spots, not a brand-colored everything.
- Status colors mean status: `green` done or present, `orange` needs
  attention or locked, `red` destructive or absent, `purple` finished.
  Destructive buttons are `colorPalette="red"`.
- Other hues (teal, cyan, pink) only tell items apart, e.g. avatars by name
  (`MemberAvatar`) or one badge color per role.
- Use semantic tokens (`fg.muted`, `bg.muted`, `border.muted`, `brand.solid`),
  never shade numbers (`gray.500`), so dark mode works without extra code.

## Type

- The system's fonts (Chakra's stack without Inter); no web fonts.
- Every heading with something beside it is a `TitleBar`. One `level={1}`
  per page (`3xl`, `2xl` on a phone); sections are the default `level={2}` (`xl`), cards and
  dialogs `level={3}` (`md`). The app name in the header is `xl`, two steps below the
  page's title so the two never compete. Secondary text is `fg.muted`, not
  smaller gray.
- Do not repeat a heading: a page titled 我的待辦 does not also hold a card
  titled 我的待辦.
- Numbers that line up in a table use `fontVariantNumeric="tabular-nums"`;
  durations read like `28d 20h 52m`.

## Page structure

- Group with `Card.Root` (`size="sm"` for side cards, `variant="elevated"`
  for the one card that is the point of the page, like the user's own status)
  or with a `TitleBar` and no frame. Wide screens put the person's own
  card on the left and the shared lists on the right (`SimpleGrid`).
- A title's count is a `Badge` in its `after`, `colorPalette="brand"` only
  for a live list (who is signed in now); small tools (refresh, search) sit
  there too. Its actions go in `end` (幫其他使用者簽到 on a section, 建立團隊
  on the page), next to the content they change, never in the navigation.
- A long title pushes its `after` under it. When the `after` is a status that
  reads with the title (a card's 收集中), set `keepAfterInline` so it stays
  beside the title and the title wraps instead.
- `TitleBar` sets no margin. A page is a `Stack` (`gap="6"` under the page's
  title, `gap="3"` between a section's title and its content).
- An empty list shows `EmptyState`: an icon, a short title (現在沒人) and what to
  do next. Never a bare line of gray text.
- Tables are `Table.Root size="sm"`; ranks, statuses and roles are badges.
- Loading shows skeletons in the shape of the content on first load, then
  keeps the old content while refreshing, with "last updated" text.

## Data pages

Pages whose point is a set of records people pick from and act on (a batch's
items, placing orders, a review queue). OverHours has none this large, so these
rules are the reference here.

- Lists of records are a `DataTable`: numbers right-aligned in tabular figures,
  the record's name as the `primary` column, detail that can go when space runs
  out as `secondary`. On a phone the same rows become cards; never let a phone
  scroll a table sideways to reach a column.
- A `DataTable` draws no frame: its `FilterBar`, the table and its pager sit
  straight on the page as one block. To set the list apart (a list beside
  other cards), put that whole block in a `Card.Root`, not the table alone.
- Make a table sortable (`sort`, with a `sortValue` on the columns people
  order by) when it is a long list people scan by name or date. Short lists
  and lists with a meaningful fixed order (a queue, a ranking) stay as they are.
  When the server sorts, pass `manual: true` and the rows in the order they
  came; a column then needs `sortDirections`, not a `sortValue`. Give a column
  only the directions the server sorts it in (`["desc"]` for newest first), so
  its header never offers an order the list cannot show.
- Paginate (`pagination`) when a list can grow past roughly 50 rows; below that,
  show everything. One pager under the table, never "load more". When the
  server pages, pass `count` and the current page's rows. When it pages by
  cursor, pass `hasNext` as well or instead (`false` on the last page, never
  left out): the pager then offers previous and next around the page number,
  with the page count and the total when there is a `count`. Keep the cursor
  of each page visited and look it up in `onPageChange`; go back to the first
  page, dropping the cursors, when the sort, a filter or the page size changes.
  Pass `loading` while a page is fetched.
- Grouping rows is `FilterBar`'s `grouping` (a `GroupByMenu` between the
  search box and the 篩選 button), with its choice passed to `DataTable`'s
  `groupBy`: not a switch, and not a filter. It is not counted in
  `activeCount` and Clear filters leaves it. Go back to page 1
  when the grouping changes: the table orders rows by group before paging, so
  the same page number would show other rows.
- A cell with no value returns `null`, not a dash (and an empty list becomes
  `null` too): the card on a phone then leaves the line out, and the table
  shows `emptyCell` (usually "—").
- A table with more than about six columns needs `AppShell width="wide"`. If
  it still does not fit, drop `secondary` columns before shrinking text.
- A row's actions go into its ⋯ menu (`rowActions`), destructive ones in red.
  No buttons inside rows, and never a red button on every row.
- When a row stands for a record with a page of its own, the whole row opens
  it (`onRowClick`). Keep the name a link to that page too: rows take no
  focus, so the link is how keyboards and screen readers get there, and it
  opens in a new tab. The row leaves clicks on links, buttons and checkboxes
  to them; mark other widgets in a cell with `data-row-click-ignore`.
- Filters sit behind one 篩選 button with the count of what is set
  (`FilterBar`), next to a search box. Never a row of always-open selects.
- Acting on several records: checkboxes in the table and a `SelectionBar`
  that appears once something is picked, holding the actions and the fields
  they need (e.g. the vendor for a new order). No disabled "Create order from
  0 items" buttons waiting above or below the table.
  On a phone the bar's Clear selection is an ✕, so the count and one main
  action fit on a line; more actions than that move to a row of their own,
  so keep the rest in a ⋯ menu if they must fit.
- Never show a disabled main action as the page's call to action. Hide it
  until it can be used, or say beside it what is missing.
- A record's facts are a `FactList` in a card; amounts that add up are
  `Totals` under the table, the total emphasized.
- A value that can never be edited is a fact, in a `FactList`, not a
  read-only field. A field is `readOnly` only when it can be edited, just not
  now (the record is locked, or the user may not edit it); the theme gives it
  a muted look with full-strength text. `disabled` is for a field that does not
  apply yet, and its value is not sent. Slider and `NativeSelect` show no
  read-only state: use `Select` for a choice that may be read-only.
- Show people and things by name, never by id. An id on screen is a bug.
  (`MemberCombobox` falls back from name to username to email, and shows the id
  only for a member with none of them: the data is wrong, and an id tells you
  which member to fix, where an empty option would not.)
- Picking people is a `MemberCombobox`, one or several (`multiple`), never a
  `Select` of names: people search by name, username, email or a number they
  know, and the combobox searches all of them the same way in every app.
  Pass other things to find someone by as `keywords`.
- Counts go in a `Badge` (a `TitleBar`'s `after`), not in parentheses
  inside a link.
- Dates: `toLocaleDateString` with the time only when it matters, short form
  (`11/23 03:34`); never seconds.

## Reviewing a change

Tests passing says nothing about how a page looks. A change to a page is done
when its screenshots, desktop and phone, have been looked at against this file.
Apps keep a Playwright spec that saves those screenshots for every page.

## Buttons

- One solid button per card or dialog, for its main action. Everything else
  is `outline`, `ghost` or `subtle`.
- Icon buttons have an `aria-label`. Icons come from `react-icons/lu`.
- Buttons that change data lock while they run (`loading`), and are disabled
  while `useAppOutdated()` is true.

## States

- Not signed in to a page that needs it: send to sign-in. Signed in without
  the role: `NoAccessPage`. Bad `config.json`: `ConfigErrorPage`. A newer
  build on the server, or of the front end (`useFrontendOutdated`): the banner
  from `AppShell`; only a newer server build pauses saving. Other errors: an
  `Alert` with the text from `useApiErrorMessage()`.
- Toasts (`toaster`) confirm what just happened; they never carry the only
  copy of an error the user must act on.
