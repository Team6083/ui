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

export type InfoTipStatus = "info" | "warning" | "error"

// Icon and color per status; the colors follow DESIGN.md's status colors (orange needs attention, red is a problem).
const looks = {
  info: { icon: <LuInfo />, colorPalette: "gray" },
  warning: { icon: <LuTriangleAlert />, colorPalette: "orange" },
  error: { icon: <LuCircleAlert />, colorPalette: "red" },
} as const

export interface InfoTipProps extends Partial<ToggleTipProps> {
  /**
   * What the tip is about, named like Chakra's `Alert status`: "info" (the
   * default) is a gray ⓘ, "warning" an orange triangle for something that
   * needs attention, "error" a red circle for a problem. The button's label
   * follows it, in the app's locale ("Show warning"). An app that sets its own
   * `aria-label` in `buttonProps` should keep the status in it, e.g.
   * "3 of 5 received, show warning".
   */
  status?: InfoTipStatus
  buttonProps?: IconButtonProps | undefined
}

// Our addition to Chakra's snippet: the status, and a translated label instead of "info".
export const InfoTip = React.forwardRef<HTMLDivElement, InfoTipProps>(
  function InfoTip(props, ref) {
    const { children, status = "info", buttonProps, ...rest } = props
    // An unknown status from plain JS falls back to info rather than failing to render.
    const known = Object.hasOwn(looks, status) ? status : "info"
    const label = useUiMessages().tip[known]
    return (
      <ToggleTip content={children} {...rest} ref={ref}>
        <IconButton
          variant="ghost"
          aria-label={label}
          size="2xs"
          colorPalette={looks[known].colorPalette}
          {...buttonProps}
        >
          {looks[known].icon}
        </IconButton>
      </ToggleTip>
    )
  },
)
