---
"@team6083/ui": patch
---

`MemberCombobox`'s remove label and `SelectionBar`'s count no longer treat `$`
patterns (`$$`, `$&`) in a name as replacement patterns, so a name like
"Cost $$" reads as written.
