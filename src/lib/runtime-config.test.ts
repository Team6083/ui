import { createRuntimeConfig } from "../blocks/runtime-config.js"
import {
  baseConfigIssues,
  ConfigError,
  loadRuntimeConfig,
  parseBaseConfig,
  type BaseRuntimeConfig,
  type NamedApisRuntimeConfig,
  type SingleApiRuntimeConfig,
} from "./runtime-config.js"

const valid = { apiBaseUrl: "https://api.example.test", oidc: { authority: "https://id.example.test/realms/x", clientId: "app-web", scope: "openid profile email" } }

function fetchReturning(response: Response | Error) {
  return vi.fn<typeof fetch>(async () => {
    if (response instanceof Error) throw response
    return response
  })
}

describe("parseBaseConfig", () => {
  it("accepts the common fields", () => {
    expect(parseBaseConfig(valid)).toEqual(valid)
  })

  it("accepts multiple named services", () => {
    const apis = { orders: { baseUrl: valid.apiBaseUrl }, parts: { baseUrl: "https://parts.example.test" } }
    expect(parseBaseConfig({ oidc: valid.oidc, apis }).apis).toEqual(apis)
  })

  it("requires exactly one API format", () => {
    const apis = { orders: { baseUrl: valid.apiBaseUrl } }
    expect(() => parseBaseConfig({ ...valid, apis })).toThrow(/exactly one/)
    expect(() => parseBaseConfig({ oidc: valid.oidc })).toThrow(/exactly one/)
  })

  it.each([null, [], {}, "invalid"])("rejects invalid apis %j", (apis) => {
    expect(() => parseBaseConfig({ oidc: valid.oidc, apis })).toThrow(/non-empty object/)
  })

  it("reports service and OIDC errors together", () => {
    expect(baseConfigIssues({ apis: { orders: null, parts: { baseUrl: " " }, users: {} } })).toEqual([
      "apis.orders.baseUrl is missing or empty",
      "apis.parts.baseUrl is missing or empty",
      "apis.users.baseUrl is missing or empty",
      "oidc is missing",
    ])
  })

  it("lists every problem at once", () => {
    const error = (() => {
      try {
        parseBaseConfig({ apiBaseUrl: "", oidc: { clientId: "x" } })
      } catch (e) {
        return e
      }
    })()
    expect(error).toBeInstanceOf(ConfigError)
    expect((error as ConfigError).issues).toEqual([
      "apiBaseUrl is missing or empty",
      "oidc.authority is missing or empty",
      "oidc.scope is missing or empty",
    ])
  })
})

describe("requires", () => {
  const { oidc, apiBaseUrl } = valid
  const api = { baseUrl: apiBaseUrl }

  it("accepts the form the app reads, and extra services", () => {
    expect(baseConfigIssues(valid, { requires: "apiBaseUrl" })).toEqual([])
    expect(baseConfigIssues({ oidc, apis: { orders: api, parts: api, users: api } }, { requires: ["orders", "parts"] })).toEqual([])
  })

  it.each([
    ["only apis", { oidc, apis: { orders: null } }, ["config.json must contain apiBaseUrl, not apis"]],
    ["both forms", { ...valid, apis: {} }, ["config.json must contain apiBaseUrl, not apis"]],
    ["neither form", { oidc }, ["apiBaseUrl is missing or empty"]],
    ["a blank apiBaseUrl", { oidc, apiBaseUrl: " " }, ["apiBaseUrl is missing or empty"]],
  ])("reports %s when the app reads apiBaseUrl", (_, raw, issues) => {
    expect(baseConfigIssues(raw, { requires: "apiBaseUrl" })).toEqual(issues)
  })

  const missingOrders = "apis.orders.baseUrl is missing or empty"
  const missingParts = "apis.parts.baseUrl is missing or empty"
  it.each([
    ["only apiBaseUrl", valid, ["config.json must contain apis (orders, parts), not apiBaseUrl"]],
    ["both forms", { ...valid, apis: { orders: api, parts: api } }, ["config.json must contain apis (orders, parts), not apiBaseUrl"]],
    ["neither form", { oidc }, [missingOrders, missingParts]],
    ["empty apis", { oidc, apis: {} }, [missingOrders, missingParts]],
    ["apis that is not an object", { oidc, apis: null }, ["apis must be an object (orders, parts)"]],
    ["a misspelled service", { oidc, apis: { order: api, parts: api } }, [missingOrders]],
    ["an invalid required service once", { oidc, apis: { orders: {}, parts: null } }, [missingOrders, missingParts]],
    ["an invalid extra service", { oidc, apis: { orders: api, parts: api, users: {} } }, ["apis.users.baseUrl is missing or empty"]],
  ])("reports %s when the app reads named services", (_, raw, issues) => {
    expect(baseConfigIssues(raw, { requires: ["orders", "parts"] })).toEqual(issues)
  })

  it("does not take an inherited property for a service", () => {
    expect(baseConfigIssues({ oidc, apis: { orders: api } }, { requires: ["constructor", "__proto__"] })).toEqual([
      "apis.constructor.baseUrl is missing or empty",
      "apis.__proto__.baseUrl is missing or empty",
    ])
  })

  it("reports OIDC problems together with the API ones", () => {
    expect(baseConfigIssues({ apiBaseUrl }, { requires: ["orders"] })).toEqual([
      "config.json must contain apis (orders), not apiBaseUrl",
      "oidc is missing",
    ])
    expect(() => parseBaseConfig({ apis: { orders: api } }, { requires: "apiBaseUrl" })).toThrow(
      "config.json must contain apiBaseUrl, not apis\noidc is missing",
    )
  })

  // Checked by npm run typecheck.
  it("types the result after the option", () => {
    const named = { oidc, apis: { orders: api, parts: api } }
    expectTypeOf(parseBaseConfig(valid)).toEqualTypeOf<BaseRuntimeConfig>()
    expectTypeOf(parseBaseConfig(valid, { requires: "apiBaseUrl" })).toEqualTypeOf<SingleApiRuntimeConfig>()
    expectTypeOf(parseBaseConfig(named, { requires: ["orders", "parts"] })).toEqualTypeOf<NamedApisRuntimeConfig<"orders" | "parts">>()
    expectTypeOf(parseBaseConfig(named, { requires: ["orders"] }).apis.orders.baseUrl).toEqualTypeOf<string>()
    // @ts-expect-error -- parts is not among the required services
    void parseBaseConfig(named, { requires: ["orders"] }).apis.parts
    // @ts-expect-error -- the list must name at least one service
    baseConfigIssues(named, { requires: [] })

    expectTypeOf(createRuntimeConfig({ parse: parseBaseConfig }).useRuntimeConfig).returns.toEqualTypeOf<BaseRuntimeConfig>()
    expectTypeOf(
      createRuntimeConfig({ parse: (raw) => parseBaseConfig(raw, { requires: ["orders"] }) }).useRuntimeConfig,
    ).returns.toEqualTypeOf<NamedApisRuntimeConfig<"orders">>()
  })
})

describe("loadRuntimeConfig", () => {
  it("fetches config.json under the base path without the HTTP cache", async () => {
    const fetchFn = fetchReturning(Response.json(valid))
    await expect(loadRuntimeConfig({ parse: parseBaseConfig, basePath: "/app", fetch: fetchFn })).resolves.toEqual(valid)
    expect(fetchFn).toHaveBeenCalledWith("/app/config.json", { cache: "no-cache" })
  })

  it.each([
    ["a network error", new TypeError("offline"), "could not fetch /config.json: offline"],
    ["an HTTP error", new Response("", { status: 404 }), "could not fetch /config.json: HTTP 404"],
    ["invalid JSON", new Response("{"), "/config.json is not valid JSON"],
    ["the SPA fallback's index.html", new Response("<!doctype html>", { headers: { "Content-Type": "text/html" } }), "/config.json was answered with an HTML page; is config.json deployed?"],
  ])("turns %s into a ConfigError", async (_, response, issue) => {
    await expect(loadRuntimeConfig({ parse: parseBaseConfig, fetch: fetchReturning(response) })).rejects.toMatchObject({
      name: "ConfigError",
      issues: [issue],
    })
  })

  it("wraps a parser's plain Error", async () => {
    const parse = () => {
      throw new Error("workspaces is empty")
    }
    await expect(loadRuntimeConfig({ parse, fetch: fetchReturning(Response.json({})) })).rejects.toMatchObject({
      issues: ["workspaces is empty"],
    })
  })
})
