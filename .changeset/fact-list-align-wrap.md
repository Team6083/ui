---
"@team6083/ui": patch
---

`FactList`: a fact is as tall as its own content rather than its grid row,
so a badge beside a taller fact no longer stretches. A long unbroken value,
such as a URL or a reference, wraps inside its column instead of running into
the next, also when it sits in an element such as a `Text`, `Code` or `Link`.
