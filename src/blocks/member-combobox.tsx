"use client"

import { Combobox, createListCollection, HStack, Portal, Stack, Tag, Text, useFieldContext, Wrap } from "@chakra-ui/react"
import { useMemo, useState } from "react"

import { useUiMessages } from "../i18n.js"
import { MemberAvatar } from "./member-avatar.js"
import { memberDisplayName, type MemberNameProfile } from "./member-name.js"

/** A member to pick: their profile's name claims plus what else people search them by. */
export interface ComboboxMember extends MemberNameProfile {
  id: string
  /** The `preferred_username` claim. */
  username?: string
  email?: string
  /** The `picture` claim, shown in the avatar. */
  picture?: string | null
  /** More values to find the member by, such as a student or team number. Searched, not shown. */
  keywords?: string[]
}

export interface MemberComboboxProps extends Omit<Combobox.RootProps<ComboboxMember>, "collection" | "children" | "name" | "placeholder"> {
  members: ComboboxMember[]
  /** Submits the picked ids under this name, one field per id, so the combobox works in a plain `<form>`. */
  name?: string
  placeholder?: string
}

const fold = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase()

/** The name to show for a member, falling back to their username or email, never their id unless nothing else exists. */
export function memberLabel(member: ComboboxMember): string {
  return memberDisplayName(member) || member.username || member.email || member.id
}

/**
 * Whether a member matches what was typed. Each word must match one of: any part
 * of their name, username, keywords or the part of their email before the "@";
 * the start of their whole email when the word has an "@"; or the start of their
 * id. Case and accents are ignored.
 */
export function memberMatches(member: ComboboxMember, query: string): boolean {
  const words = fold(query).split(/\s+/).filter(Boolean)
  if (words.length === 0) return true

  const names = [memberDisplayName(member), member.name, member.nickname, member.given_name, member.middle_name, member.family_name]
  const anywhere = [...names, member.username, ...(member.keywords ?? [])].filter((v): v is string => !!v).map(fold)
  const email = member.email ? fold(member.email) : ""
  const emailLocal = email.split("@")[0] ?? ""
  const id = fold(member.id)

  return words.every(
    (word) =>
      anywhere.some((value) => value.includes(word)) ||
      (word.includes("@") ? email.startsWith(word) : emailLocal.includes(word)) ||
      id.startsWith(word),
  )
}

/**
 * Pick one or more members by searching their name, username, email, id or
 * keywords. Every app had its own copy of this Chakra combobox, each searching
 * different fields; this one shows names with `memberDisplayName`, searches the
 * same way everywhere (see `memberMatches`) and submits ids in a form.
 * Other `Combobox.Root` props pass through, including `multiple`.
 */
export function MemberCombobox({ members, name, placeholder, value, defaultValue, onValueChange, onInputValueChange, multiple, required, readOnly, ...rest }: MemberComboboxProps) {
  const t = useUiMessages().member
  const field = useFieldContext()
  const [query, setQuery] = useState("")
  const [uncontrolled, setUncontrolled] = useState(defaultValue ?? [])
  const selected = value ?? uncontrolled

  const byId = useMemo(() => new Map(members.map((member) => [member.id, member])), [members])
  const collection = useMemo(
    () =>
      createListCollection({
        items: members.filter((member) => memberMatches(member, query)),
        itemToValue: (member) => member.id,
        itemToString: memberLabel,
      }),
    [members, query],
  )

  // The text box is empty while picking several, so it may only be required until something is picked.
  const isRequired = required ?? field?.required
  const pickedMembers = selected.flatMap((id) => byId.get(id) ?? [])

  return (
    <Combobox.Root
      openOnClick
      {...rest}
      multiple={multiple}
      readOnly={readOnly}
      required={multiple ? !!isRequired && selected.length === 0 : isRequired}
      collection={collection}
      value={selected}
      onValueChange={(details) => {
        setUncontrolled(details.value)
        onValueChange?.(details)
      }}
      onInputValueChange={(details) => {
        setQuery(details.reason === "input-change" ? details.inputValue : "")
        onInputValueChange?.(details)
      }}
    >
      {multiple && pickedMembers.length > 0 && (
        <PickedTags members={pickedMembers} removeLabel={t.remove} readOnly={readOnly ?? field?.readOnly} />
      )}
      <Combobox.Control>
        <Combobox.Input placeholder={placeholder ?? t.placeholder} />
        <Combobox.IndicatorGroup>
          <Combobox.ClearTrigger />
          <Combobox.Trigger />
        </Combobox.IndicatorGroup>
      </Combobox.Control>
      {name && selected.map((id) => <input key={id} type="hidden" name={name} value={id} />)}
      <Portal>
        <Combobox.Positioner>
          <Combobox.Content>
            <Combobox.Empty>{t.empty}</Combobox.Empty>
            {collection.items.map((member) => {
              const label = memberLabel(member)
              const detail = [member.username, member.email].filter(Boolean).join(" · ")
              return (
                <Combobox.Item item={member} key={member.id}>
                  <HStack gap="2" minW="0">
                    <MemberAvatar name={label} image={member.picture} size="2xs" />
                    <Stack gap="0" minW="0">
                      <Combobox.ItemText truncate>{label}</Combobox.ItemText>
                      {detail && (
                        <Text textStyle="xs" color="fg.muted" truncate>
                          {detail}
                        </Text>
                      )}
                    </Stack>
                  </HStack>
                  <Combobox.ItemIndicator />
                </Combobox.Item>
              )
            })}
          </Combobox.Content>
        </Combobox.Positioner>
      </Portal>
    </Combobox.Root>
  )
}

function PickedTags({ members, removeLabel, readOnly }: { members: ComboboxMember[]; removeLabel: string; readOnly?: boolean }) {
  return (
    <Combobox.Context>
      {(combobox) => (
        <Wrap gap="1" mb="1.5">
          {members.map((member) => {
            const label = memberLabel(member)
            return (
              <Tag.Root key={member.id} size="lg">
                <Tag.StartElement>
                  {/* "full" fills the tag's avatar slot, but its initials keep the label's font size and spill out of it. */}
                  <MemberAvatar name={label} image={member.picture} size="full" css={{ "--avatar-font-size": "calc(var(--tag-avatar-size) * 0.45)" }} />
                </Tag.StartElement>
                <Tag.Label>{label}</Tag.Label>
                {/* Zag's clearValue ignores readOnly, so the ✕ must not be there. */}
                {!combobox.disabled && !readOnly && (
                  <Tag.EndElement>
                    <Tag.CloseTrigger aria-label={removeLabel.replace("{name}", () => label)} onClick={() => combobox.clearValue(member.id)} />
                  </Tag.EndElement>
                )}
              </Tag.Root>
            )
          })}
        </Wrap>
      )}
    </Combobox.Context>
  )
}
