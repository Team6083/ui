---
"@team6083/ui": patch
---

`memberDisplayName` can be called from server code, such as an auth callback
that builds the stored name. It moved out of the `"use client"` avatar module,
where React Server Components refused the call; imports from the package are
unchanged.
