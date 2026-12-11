---
"@team6083/ui": minor
---

Read-only fields now look read-only, so they no longer pass for editable ones until someone types. Their text stays full strength, unlike disabled. Fields with a box (Input, Textarea, NumberInput, PinInput, Select, Combobox, TagsInput, DatePicker, ColorPicker) get a muted fill, or a plain border on the `subtle` variant, and hide the buttons that would change the value. Checkbox, RadioGroup, Switch, CheckboxCard and RadioCard turn muted gray instead of the palette's color; SegmentGroup and RatingGroup only lose the clickable cursor. Fields an app has set `readOnly` on change look without any code change.
