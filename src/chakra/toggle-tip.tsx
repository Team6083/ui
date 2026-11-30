"use client"

import { Popover as ChakraPopover, IconButton, type IconButtonProps, Portal } from "@chakra-ui/react"
import * as React from "react"
import { LuCircleAlert, LuInfo, LuTriangleAlert } from "react-icons/lu"

import { useUiMessages } from "../i18n.js"

// Chakra UI's toggle-tip snippet: a tip that opens on click, so it also works by keyboard and on touch screens

export interface ToggleTipProps extends ChakraPopover.RootProps {
  showArrow?: boolean
  portalled?: boolean
  portalRef?: React.RefObject<HTMLElement | null>
  content?: React.ReactNode
  contentProps?: ChakraPopover.ContentProps
}

export const ToggleTip = React.forwardRef<HTMLDivElement, ToggleTipProps>(
  function ToggleTip(props, ref) {
    const {
      showArrow,
      children,
      portalled = true,
      content,
      contentProps,
      portalRef,
      ...rest
    } = props

    return (
      <ChakraPopover.Root
        {...rest}
        positioning={{ ...rest.positioning, gutter: 4 }}
      >
        <ChakraPopover.Trigger asChild>{children}</ChakraPopover.Trigger>
        <Portal disabled={!portalled} container={portalRef}>
          <ChakraPopover.Positioner>
            <ChakraPopover.Content
              width="auto"
              px="2"
              py="1"
              textStyle="xs"
              rounded="sm"
              ref={ref}
              {...contentProps}
            >
              {showArrow && (
                <ChakraPopover.Arrow>
                  <ChakraPopover.ArrowTip />
                </ChakraPopover.Arrow>
              )}
              {content}
            </ChakraPopover.Content>
          </ChakraPopover.Positioner>
        </Portal>
      </ChakraPopover.Root>
    )
  },
)

export type InfoTipTone = "info" | "warning" | "error"

// Icon and color per tone; the colors follow DESIGN.md's status colors (orange needs attention, red is a problem).
const tones = {
  info: { icon: <LuInfo />, colorPalette: "gray" },
  warning: { icon: <LuTriangleAlert />, colorPalette: "orange" },
  error: { icon: <LuCircleAlert />, colorPalette: "red" },
} as const

export interface InfoTipProps extends Partial<ToggleTipProps> {
  /**
   * What the tip is about: "info" (the default) is a gray ⓘ, "warning" an
   * orange triangle for something that needs attention, "error" a red circle
   * for a problem. The button's label follows the tone, in the app's locale.
   */
  tone?: InfoTipTone
  buttonProps?: IconButtonProps | undefined
}

// Our addition to Chakra's snippet: the tone, and a translated label instead of "info".
export const InfoTip = React.forwardRef<HTMLDivElement, InfoTipProps>(
  function InfoTip(props, ref) {
    const { children, tone = "info", buttonProps, ...rest } = props
    const label = useUiMessages().tip[tone]
    return (
      <ToggleTip content={children} {...rest} ref={ref}>
        <IconButton
          variant="ghost"
          aria-label={label}
          size="2xs"
          colorPalette={tones[tone].colorPalette}
          {...buttonProps}
        >
          {tones[tone].icon}
        </IconButton>
      </ToggleTip>
    )
  },
)
