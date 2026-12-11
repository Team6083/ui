import {
  Checkbox,
  CheckboxCard,
  ColorPicker,
  Combobox,
  createListCollection,
  DatePicker,
  Field,
  Grid,
  Input,
  NumberInput,
  parseColor,
  parseDate,
  PinInput,
  RadioCard,
  RadioGroup,
  RatingGroup,
  SegmentGroup,
  Select,
  Switch,
  TagsInput,
  Text,
  Textarea,
} from "@chakra-ui/react"
import { Fragment, type ReactNode } from "react"
import { LuCalendar } from "react-icons/lu"

const STATES = [
  { label: "Editable", props: {} },
  { label: "Read-only", props: { readOnly: true } },
  { label: "Disabled", props: { disabled: true } },
] as const

type StateProps = (typeof STATES)[number]["props"]

const vendors = createListCollection({
  items: [
    { label: "台灣文具", value: "tw-stationery" },
    { label: "大同電子", value: "tatung" },
  ],
})

// One row per component; each renders itself in the state it is given.
const ROWS: { name: string; render: (state: StateProps) => ReactNode }[] = [
  { name: "Input", render: (s) => <Input defaultValue="PO-2026-0142" {...s} /> },
  { name: "Input subtle", render: (s) => <Input variant="subtle" defaultValue="PO-2026-0142" {...s} /> },
  { name: "Textarea", render: (s) => <Textarea defaultValue="三月份的耗材補貨" rows={2} {...s} /> },
  {
    name: "NumberInput",
    render: (s) => (
      <NumberInput.Root defaultValue="12" {...s}>
        <NumberInput.Control />
        <NumberInput.Input />
      </NumberInput.Root>
    ),
  },
  {
    name: "PinInput",
    render: (s) => (
      <PinInput.Root defaultValue={["4", "2", "7", "1"]} {...s}>
        <PinInput.HiddenInput />
        <PinInput.Control>
          {[0, 1, 2, 3].map((i) => (
            <PinInput.Input key={i} index={i} />
          ))}
        </PinInput.Control>
      </PinInput.Root>
    ),
  },
  {
    name: "Select",
    render: (s) => (
      <Select.Root collection={vendors} defaultValue={["tatung"]} {...s}>
        <Select.HiddenSelect />
        <Select.Control>
          <Select.Trigger>
            <Select.ValueText />
          </Select.Trigger>
          <Select.IndicatorGroup>
            <Select.ClearTrigger />
            <Select.Indicator />
          </Select.IndicatorGroup>
        </Select.Control>
      </Select.Root>
    ),
  },
  {
    name: "Combobox",
    render: (s) => (
      <Combobox.Root collection={vendors} defaultValue={["tatung"]} defaultInputValue="大同電子" {...s}>
        <Combobox.Control>
          <Combobox.Input />
          <Combobox.IndicatorGroup>
            <Combobox.ClearTrigger />
            <Combobox.Trigger />
          </Combobox.IndicatorGroup>
        </Combobox.Control>
      </Combobox.Root>
    ),
  },
  {
    name: "TagsInput",
    render: (s) => (
      <TagsInput.Root defaultValue={["耗材", "急件"]} {...s}>
        <TagsInput.Control>
          <TagsInput.Items />
          <TagsInput.Input />
        </TagsInput.Control>
      </TagsInput.Root>
    ),
  },
  {
    name: "DatePicker",
    render: (s) => (
      <DatePicker.Root defaultValue={[parseDate("2026-03-15")]} {...s}>
        <DatePicker.Control>
          <DatePicker.Input />
          <DatePicker.IndicatorGroup>
            <DatePicker.Trigger>
              <LuCalendar />
            </DatePicker.Trigger>
          </DatePicker.IndicatorGroup>
        </DatePicker.Control>
      </DatePicker.Root>
    ),
  },
  {
    name: "ColorPicker",
    render: (s) => (
      <ColorPicker.Root defaultValue={parseColor("#3b82f6")} {...s}>
        <ColorPicker.HiddenInput />
        <ColorPicker.Control>
          <ColorPicker.Input />
          <ColorPicker.Trigger />
        </ColorPicker.Control>
      </ColorPicker.Root>
    ),
  },
  {
    name: "Checkbox",
    render: (s) => (
      <Grid gap="2">
        {[true, false].map((checked) => (
          <Checkbox.Root key={String(checked)} defaultChecked={checked} {...s}>
            <Checkbox.HiddenInput />
            <Checkbox.Control />
            <Checkbox.Label>{checked ? "需要發票" : "急件"}</Checkbox.Label>
          </Checkbox.Root>
        ))}
      </Grid>
    ),
  },
  {
    name: "RadioGroup",
    render: (s) => (
      <RadioGroup.Root defaultValue="card" {...s}>
        <Grid gap="2">
          {["card", "cash"].map((value) => (
            <RadioGroup.Item key={value} value={value}>
              <RadioGroup.ItemHiddenInput />
              <RadioGroup.ItemIndicator />
              <RadioGroup.ItemText>{value === "card" ? "刷卡" : "現金"}</RadioGroup.ItemText>
            </RadioGroup.Item>
          ))}
        </Grid>
      </RadioGroup.Root>
    ),
  },
  {
    name: "Switch",
    render: (s) => (
      <Grid gap="2">
        {[true, false].map((checked) => (
          <Switch.Root key={String(checked)} defaultChecked={checked} {...s}>
            <Switch.HiddenInput />
            <Switch.Control />
            <Switch.Label>{checked ? "寄送通知" : "自動續訂"}</Switch.Label>
          </Switch.Root>
        ))}
      </Grid>
    ),
  },
  {
    name: "CheckboxCard",
    render: (s) => (
      <Grid gap="2">
        {[true, false].map((checked) => (
          <CheckboxCard.Root key={String(checked)} size="sm" defaultChecked={checked} {...s}>
            <CheckboxCard.HiddenInput />
            <CheckboxCard.Control>
              <CheckboxCard.Label>{checked ? "含安裝" : "含保固"}</CheckboxCard.Label>
              <CheckboxCard.Indicator />
            </CheckboxCard.Control>
          </CheckboxCard.Root>
        ))}
      </Grid>
    ),
  },
  {
    name: "RadioCard",
    render: (s) => (
      <RadioCard.Root size="sm" defaultValue="pickup" {...s}>
        <Grid gap="2">
          {["pickup", "delivery"].map((value) => (
            <RadioCard.Item key={value} value={value}>
              <RadioCard.ItemHiddenInput />
              <RadioCard.ItemControl>
                <RadioCard.ItemText>{value === "pickup" ? "自取" : "寄送"}</RadioCard.ItemText>
                <RadioCard.ItemIndicator />
              </RadioCard.ItemControl>
            </RadioCard.Item>
          ))}
        </Grid>
      </RadioCard.Root>
    ),
  },
  {
    name: "SegmentGroup",
    render: (s) => (
      <SegmentGroup.Root size="sm" defaultValue="月" {...s}>
        <SegmentGroup.Indicator />
        <SegmentGroup.Items items={["日", "週", "月"]} />
      </SegmentGroup.Root>
    ),
  },
  {
    name: "RatingGroup",
    render: (s) => (
      <RatingGroup.Root count={5} defaultValue={3} {...s}>
        <RatingGroup.HiddenInput />
        <RatingGroup.Control />
      </RatingGroup.Root>
    ),
  },
]

/** Every Chakra field that supports read-only, editable beside read-only beside disabled. */
export function FieldStates() {
  return (
    <Grid templateColumns={{ base: "1fr", md: "8rem repeat(3, 1fr)" }} gap="4" alignItems="start">
      <span />
      {STATES.map(({ label }) => (
        <Text key={label} fontWeight="medium" hideBelow="md">
          {label}
        </Text>
      ))}
      {ROWS.map(({ name, render }) => (
        <Fragment key={name}>
          <Text textStyle="sm" color="fg.muted" pt="2" fontWeight={{ base: "medium", md: "normal" }}>
            {name}
          </Text>
          {STATES.map(({ label, props }) => (
            <Field.Root key={label} {...props}>
              <Text textStyle="xs" color="fg.muted" hideFrom="md">
                {label}
              </Text>
              {render(props)}
            </Field.Root>
          ))}
        </Fragment>
      ))}
    </Grid>
  )
}
