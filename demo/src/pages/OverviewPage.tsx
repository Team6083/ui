import { Box, Button, Code, HStack, Link, SegmentGroup, SimpleGrid, Stack, Switch, Text } from "@chakra-ui/react"
import { TitleBar, useColorMode } from "@team6083/ui"
import { LuGithub } from "react-icons/lu"

import { useDemoState } from "../demo-state"
import { Example } from "../Example"
import { FieldStates } from "../FieldStates"
import { WidthSwitch } from "../WidthSwitch"

const SHADES = ["50", "100", "200", "300", "400", "500", "600", "700", "800", "900", "950"]
const SEMANTIC = ["solid", "subtle", "muted", "emphasized", "fg", "border"]

export function OverviewPage() {
  const { locale, setLocale, outdated, setOutdated } = useDemoState()
  const { preference, setColorMode } = useColorMode()

  return (
    <>
      <TitleBar
        level={1}
        mb="6"
        title="@team6083/ui"
        description="The team's Chakra UI v3 theme and the blocks every web app needs. Everything on these pages is the real component, imported from the package."
        end={
          <Button asChild size="sm" variant="outline" px={{ base: "0", sm: "3.5" }} aria-label="View on GitHub">
            <a href="https://github.com/Team6083/ui">
              <LuGithub />
              <Box as="span" hideBelow="sm">
                View on GitHub
              </Box>
            </a>
          </Button>
        }
      />

      <Example
        title="Try it in another setting"
        description="The package's own strings come in English and 繁體中文; the app passes its locale to UiProvider. The same switches are in the header: the color mode button, and 語言 in the account menu. App width is AppShell’s width prop."
      >
        <Stack gap="4">
          <HStack gap="4" wrap="wrap">
            <Text minW="28" fontWeight="medium">
              Locale
            </Text>
            <SegmentGroup.Root size="sm" value={locale} onValueChange={(e) => e.value && setLocale(e.value)}>
              <SegmentGroup.Indicator />
              <SegmentGroup.Items items={[{ value: "en", label: "en" }, { value: "zh-TW", label: "zh-TW" }]} />
            </SegmentGroup.Root>
          </HStack>
          <HStack gap="4" wrap="wrap">
            <Text minW="28" fontWeight="medium">
              Color mode
            </Text>
            <SegmentGroup.Root size="sm" value={preference} onValueChange={(e) => e.value && setColorMode(e.value as typeof preference)}>
              <SegmentGroup.Indicator />
              <SegmentGroup.Items items={["system", "light", "dark"]} />
            </SegmentGroup.Root>
          </HStack>
          <HStack gap="4" wrap="wrap">
            <Text minW="28" fontWeight="medium">
              App width
            </Text>
            <WidthSwitch />
          </HStack>
          <HStack gap="4" wrap="wrap">
            <Text minW="28" fontWeight="medium">
              Update banner
            </Text>
            <Switch.Root checked={outdated} onCheckedChange={(e) => setOutdated(e.checked)}>
              <Switch.HiddenInput />
              <Switch.Control />
              <Switch.Label>The server runs a newer build</Switch.Label>
            </Switch.Root>
          </HStack>
        </Stack>
      </Example>

      <Example
        title="Install"
        description="The package is on npm, along with Chakra UI and the libraries it builds on."
        code={`
npm install @team6083/ui @chakra-ui/react next-themes react-icons
`}
      >
        <Text>
          Then wrap the app in <Code>UiProvider</Code> and build pages from the blocks. See{" "}
          <Link href="https://github.com/Team6083/ui#readme" colorPalette="brand">
            README
          </Link>{" "}
          for Next.js and Vite, and{" "}
          <Link href="https://github.com/Team6083/ui/blob/main/DESIGN.md" colorPalette="brand">
            DESIGN.md
          </Link>{" "}
          for how apps should look.
        </Text>
      </Example>

      <Example
        title="Theme"
        description="Chakra's defaults plus one brand palette (Chakra's blue until the team picks a color). Use colorPalette=&quot;brand&quot; for the app's own accents, never a raw color."
        code={`
import { UiProvider } from "@team6083/ui"

<UiProvider locale={locale}>
  <App />
</UiProvider>

<Button colorPalette="brand">建立批次</Button>
`}
      >
        <Stack gap="5">
          <SimpleGrid columns={{ base: 6, sm: 11 }} gap="1">
            {SHADES.map((shade) => (
              <Stack key={shade} gap="1">
                <Box h="10" rounded="l1" bg={`brand.${shade}`} />
                <Text textStyle="xs" color="fg.muted" textAlign="center">
                  {shade}
                </Text>
              </Stack>
            ))}
          </SimpleGrid>
          <TitleBar level={3} title="Semantic tokens" />
          <SimpleGrid columns={{ base: 3, sm: 6 }} gap="2">
            {SEMANTIC.map((token) => (
              <Stack key={token} gap="1">
                <Box h="8" rounded="l1" bg={token === "fg" || token === "border" ? undefined : `brand.${token}`} borderWidth={token === "border" ? "2px" : undefined} borderColor="brand.border" color="brand.fg" display="flex" alignItems="center" justifyContent="center" fontWeight="semibold">
                  {token === "fg" ? "Aa" : null}
                </Box>
                <Text textStyle="xs" color="fg.muted" textAlign="center">
                  brand.{token}
                </Text>
              </Stack>
            ))}
          </SimpleGrid>
          <HStack gap="2" wrap="wrap">
            <Button colorPalette="brand">Solid</Button>
            <Button colorPalette="brand" variant="subtle">
              Subtle
            </Button>
            <Button colorPalette="brand" variant="outline">
              Outline
            </Button>
            <Button variant="ghost">Ghost</Button>
          </HStack>
        </Stack>
      </Example>

      <Example
        title="Field states"
        description="Read-only is for a value that can be edited, just not now. Its text stays full strength to read and copy, where disabled fades: a box gets a muted fill (the subtle variant a plain border), a choice turns gray, and buttons that would change the value hide. A value that can never be edited belongs in a FactList. Slider and NativeSelect have no read-only look: Slider marks no read-only state, and a native select ignores readonly, so use Select."
        code={`
<Field.Root readOnly>
  <Field.Label>訂單編號</Field.Label>
  <Input value={order.number} />
</Field.Root>
`}
      >
        <FieldStates />
      </Example>
    </>
  )
}
