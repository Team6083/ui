---
"@team6083/ui": minor
---

Runtime config accepts either `apiBaseUrl` or a non-empty `apis` map of named services with a `baseUrl` each. `BaseRuntimeConfig` is now a union. Check `config.apis` before using the corresponding API settings and use an intersection to add app fields.

`parseBaseConfig` and `baseConfigIssues` take `requires`, either `"apiBaseUrl"` or a list of service names, and report a config that uses the other form or lacks a required service. `parseBaseConfig` then returns the matching new type, `SingleApiRuntimeConfig` or `NamedApisRuntimeConfig<Service>`. Apps that read only one form should pass it.
