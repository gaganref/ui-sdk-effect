import { dialog } from "@ui-sdk/core/dialog"
import { createConnected, createParts } from "./create-parts"

/**
 * A window over the page that asks for the user's attention.
 * Its `view` gets the parts: `trigger`, `backdrop`, `content`, `title`, `description`, `close`, `shortcut` and `viewport`.
 * @experimental
 */
const Dialog = /* @__PURE__ */ createParts(
  dialog,
  {
    trigger: "button",
    backdrop: "div",
    content: "div",
    title: "h2",
    description: "p",
    close: "button",
    shortcut: "kbd",
    viewport: "div",
  },
  { ownKey: ["viewport"] }
)

/**
 * A trigger outside the dialog, and the shortcut inside it, connected
 * through the dialog's `controller`. Until the dialog mounts, the trigger is a plain button.
 * @experimental
 */
const ConnectedDialog = /* @__PURE__ */ createConnected(dialog, {
  trigger: { type: "button" },
  shortcut: {},
})

export { createDialogController } from "@ui-sdk/core/dialog"
export type {
  AlertDialogBackdropState,
  AlertDialogCloseActionDetails,
  AlertDialogCloseProps,
  AlertDialogCloseState,
  AlertDialogContentProps,
  AlertDialogContentState,
  AlertDialogController,
  AlertDialogOpenChangeReason,
  AlertDialogOptions,
  AlertDialogPayloadChangeReason,
  AlertDialogPrimitive,
  AlertDialogShortcutProps,
  AlertDialogShortcutState,
  AlertDialogTriggerProps,
  AlertDialogTriggerState,
  ConfirmEntry,
  ConfirmOptions,
  DialogApi,
  DialogBackdropState,
  DialogCloseActionDetails,
  DialogCloseProps,
  DialogCloseState,
  DialogContentProps,
  DialogContentState,
  DialogController,
  DialogDismissAttemptDetails,
  DialogDismissReason,
  DialogFinalFocus,
  DialogInitialFocus,
  DialogOpenChangeDetails,
  DialogOpenChangeReason,
  DialogOptions,
  DialogPayloadChangeReason,
  DialogPrimitive,
  DialogSharedOptions,
  DialogShortcutProps,
  DialogShortcutState,
  DialogTriggerProps,
  DialogTriggerState,
} from "@ui-sdk/core/dialog"

export { ConnectedDialog, Dialog }
