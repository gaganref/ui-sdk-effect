import { toastRegion } from "@ui-sdk/core/toast"
import { createParts, type Parts } from "./create-parts"

/**
 * What a toast's title, description and button labels can be. A view renders
 * them as text.
 * @experimental
 */
type ToastContent = string

const tags = {
  region: "section",
  list: "div",
  root: "div",
  title: "h2",
  description: "p",
  action: "button",
  close: "button",
} as const

/**
 * The parts a `ToastRegion`'s `view` gets.
 * @experimental
 */
type ToastRegionParts = Parts<typeof toastRegion, typeof tags>

/**
 * Shows a toaster's toasts: a landmark region with a list, and the `root`,
 * `title`, `description`, `action` and `close` parts of each toast.
 * Its `view` gets the parts: `region`, `list`, `root`, `title`, `description`, `action` and `close`.
 * @experimental
 */
const ToastRegion = /* @__PURE__ */ createParts(toastRegion, tags, {
  name: "ToastRegion",
})

export type {
  Toast,
  ToastAction,
  ToastActionDetails,
  ToastActionProps,
  ToastButtonState,
  ToastCancel,
  ToastCloseProps,
  ToastDismissDetails,
  ToastDismissReason,
  Toaster,
  ToastItem,
  ToastOptions,
  ToastPauseReason,
  ToastRegionOptions,
  ToastRegionPrimitive,
  ToastRegionState,
  ToastState,
  ToastType,
} from "@ui-sdk/core/toast"

export { createToaster, toast } from "@ui-sdk/core/toast"

export { type ToastContent, ToastRegion, type ToastRegionParts }
