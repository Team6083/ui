---
"@team6083/ui": minor
---

Runtime config accepts either `apiBaseUrl` or a non-empty `apis` map of named services with a `baseUrl` each. `BaseRuntimeConfig` is now a union. Check `config.apis` before using the corresponding API settings and use an intersection to add app fields.
