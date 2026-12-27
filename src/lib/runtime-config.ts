// SPAs read their environment from /config.json at start-up instead of baking
// it into the build.

interface OidcRuntimeConfig {
  oidc: { authority: string; clientId: string; scope: string }
}

/** The common fields of an app that calls one API. */
export type SingleApiRuntimeConfig = OidcRuntimeConfig & { apiBaseUrl: string; apis?: never }

/** The common fields of an app that calls APIs by service name. */
export type NamedApisRuntimeConfig<Service extends string = string> = OidcRuntimeConfig & {
  apis: Record<Service, { baseUrl: string }>
  apiBaseUrl?: never
}

/** The fields every app's config.json has; apps add their own after these. */
export type BaseRuntimeConfig = SingleApiRuntimeConfig | NamedApisRuntimeConfig

export interface BaseConfigOptions {
  /**
   * What the app reads: "apiBaseUrl", or the names of the services it needs
   * under apis. Without it, either form is accepted.
   */
  requires?: "apiBaseUrl" | ServiceNames
}

type ServiceNames<Service extends string = string> = readonly [Service, ...Service[]]

/** Every problem found in config.json, so they can be fixed in one pass. */
export class ConfigError extends Error {
  override readonly name = "ConfigError"

  constructor(readonly issues: string[]) {
    super(issues.join("\n"))
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

/**
 * Checks the common fields and returns the problems found (empty when valid).
 * Use it inside an app's own parser so the app's fields are reported together
 * with these.
 */
export function baseConfigIssues(raw: unknown, { requires }: BaseConfigOptions = {}): string[] {
  if (!isRecord(raw)) return ["config.json is not a JSON object"]

  const issues: string[] = []
  const requireString = (value: unknown, path: string) => {
    if (typeof value !== "string" || value.trim() === "") issues.push(`${path} is missing or empty`)
  }

  const hasSingle = Object.hasOwn(raw, "apiBaseUrl")
  const hasNamed = Object.hasOwn(raw, "apis")
  const requireServices = (apis: Record<string, unknown>, services: readonly string[]) => {
    for (const service of new Set([...services, ...Object.keys(apis)])) {
      const api = Object.hasOwn(apis, service) ? apis[service] : undefined
      requireString(isRecord(api) ? api.baseUrl : undefined, `apis.${service}.baseUrl`)
    }
  }

  // The form the app does not use is only reported, not checked further: the
  // fix is to remove it.
  if (requires === "apiBaseUrl") {
    if (hasNamed) issues.push("config.json must contain apiBaseUrl, not apis")
    if (hasSingle || !hasNamed) requireString(raw.apiBaseUrl, "apiBaseUrl")
  } else if (requires) {
    const names = requires.join(", ")
    if (hasSingle) issues.push(`config.json must contain apis (${names}), not apiBaseUrl`)
    if (hasNamed && !isRecord(raw.apis)) issues.push(`apis must be an object (${names})`)
    else if (hasNamed || !hasSingle) requireServices(isRecord(raw.apis) ? raw.apis : {}, requires)
  } else {
    if (hasSingle === hasNamed) issues.push("config.json must contain exactly one of apiBaseUrl or apis")
    if (hasSingle) requireString(raw.apiBaseUrl, "apiBaseUrl")
    if (hasNamed) {
      if (!isRecord(raw.apis) || Object.keys(raw.apis).length === 0) issues.push("apis must be a non-empty object")
      else requireServices(raw.apis, [])
    }
  }

  if (!isRecord(raw.oidc)) {
    issues.push("oidc is missing")
  } else {
    requireString(raw.oidc.authority, "oidc.authority")
    requireString(raw.oidc.clientId, "oidc.clientId")
    requireString(raw.oidc.scope, "oidc.scope")
  }
  return issues
}

/**
 * Parser for apps whose config.json has only the common fields. The result's
 * type follows `requires`.
 */
export function parseBaseConfig(raw: unknown, options: { requires: "apiBaseUrl" }): SingleApiRuntimeConfig
export function parseBaseConfig<Service extends string>(raw: unknown, options: { requires: ServiceNames<Service> }): NamedApisRuntimeConfig<Service>
// Last, because TypeScript infers from the last overload when the function
// itself is passed as `parse`.
export function parseBaseConfig(raw: unknown, options?: BaseConfigOptions): BaseRuntimeConfig
export function parseBaseConfig(raw: unknown, options?: BaseConfigOptions): BaseRuntimeConfig {
  const issues = baseConfigIssues(raw, options)
  if (issues.length > 0) throw new ConfigError(issues)
  return raw as BaseRuntimeConfig
}

export interface LoadRuntimeConfigOptions<T> {
  /** Validates the parsed JSON; throw a ConfigError listing every problem. */
  parse: (raw: unknown) => T
  /** The app's base path (Vite's import.meta.env.BASE_URL). Defaults to "/". */
  basePath?: string
  fetch?: typeof fetch
}

/** Fetches and validates config.json; throws a ConfigError on any failure. */
export async function loadRuntimeConfig<T>({ parse, basePath = "/", fetch: fetchFn = fetch }: LoadRuntimeConfigOptions<T>): Promise<T> {
  const url = `${basePath.endsWith("/") ? basePath : `${basePath}/`}config.json`

  let response: Response
  try {
    response = await fetchFn(url, { cache: "no-cache" })
  } catch (error) {
    throw new ConfigError([`could not fetch ${url}: ${error instanceof Error ? error.message : String(error)}`])
  }
  if (!response.ok) throw new ConfigError([`could not fetch ${url}: HTTP ${response.status}`])
  // A static host's SPA fallback answers a missing config.json with index.html.
  if (/text\/html/i.test(response.headers.get("Content-Type") ?? "")) {
    throw new ConfigError([`${url} was answered with an HTML page; is config.json deployed?`])
  }

  let raw: unknown
  try {
    raw = await response.json()
  } catch {
    throw new ConfigError([`${url} is not valid JSON`])
  }

  try {
    return parse(raw)
  } catch (error) {
    if (error instanceof ConfigError) throw error
    throw new ConfigError([error instanceof Error ? error.message : String(error)])
  }
}
