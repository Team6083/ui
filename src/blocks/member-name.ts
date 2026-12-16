// No "use client": server code (e.g. an auth callback building the stored name) calls this too.

/** The name fields of a member's profile, as the account server's token claims carry them. */
export interface MemberNameProfile {
  name?: string
  given_name?: string
  family_name?: string
  middle_name?: string
  nickname?: string
  name_preference?: "full_name" | "nickname"
  name_order_preference?: "given_family" | "family_given"
}

/** Chinese, Japanese and Korean: written family name first, with no spaces. */
const CJK = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u

/**
 * The name to show for a member: their nickname when they prefer it, else their
 * full name built from its parts. Without a `name_order_preference`, a name in
 * Chinese, Japanese or Korean puts the family name first and other names put the
 * given name first. Parts are joined with spaces unless all of them are CJK.
 * Falls back to `name`, then `nickname`, when the profile has no name parts.
 */
export function memberDisplayName(profile: MemberNameProfile): string {
  const nickname = profile.nickname?.trim()
  if (profile.name_preference === "nickname" && nickname) return nickname

  const given = profile.given_name?.trim() ?? ""
  const middle = profile.middle_name?.trim() ?? ""
  const family = profile.family_name?.trim() ?? ""
  if (!given && !family) return profile.name?.trim() || nickname || ""

  const present = [given, middle, family].filter(Boolean)
  const order = profile.name_order_preference ?? (present.some((part) => CJK.test(part)) ? "family_given" : "given_family")
  const parts = (order === "family_given" ? [family, middle, given] : [given, middle, family]).filter(Boolean)
  return parts.join(present.every((part) => CJK.test(part)) ? "" : " ")
}
