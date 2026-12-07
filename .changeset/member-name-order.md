---
"@team6083/ui": minor
---

`memberDisplayName` gives the name to show for a member from their profile's
name claims: their `nickname` when `name_preference` is `"nickname"`, else
`given_name`, `middle_name` and `family_name` in the order
`name_order_preference` asks for. Without that preference, a name in Chinese,
Japanese or Korean puts the family name first and other names put the given
name first. Parts are joined without spaces when all of them are CJK
("林怡君"), with spaces otherwise ("Ada King Lovelace"). A profile with no name
parts falls back to `name`, then `nickname`.
