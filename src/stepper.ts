import { stepper } from "@ui-sdk/core/stepper"
import { createParts } from "./create-parts"

/**
 * Steps a person goes through in order, like a checkout or a setup wizard,
 * with the current step's content and buttons to move between them. Its
 * `view` gets the parts: `root`, `list`, `item`, `trigger`, `indicator`,
 * `separator`, `title`, `description`, `panel`, `previous` and `next`. The
 * parts inside an item take its `value` too.
 * @experimental
 */
const Stepper = /* @__PURE__ */ createParts(stepper, {
  root: "div",
  list: "ol",
  item: "li",
  trigger: "button",
  indicator: "span",
  separator: "div",
  title: "div",
  description: "div",
  panel: "div",
  previous: "button",
  next: "button",
})

export { createStepperController } from "@ui-sdk/core/stepper"
export type {
  StepperApi,
  StepperChangeOptions,
  StepperController,
  StepperDescriptionState,
  StepperIndicatorState,
  StepperItemProps,
  StepperItemState,
  StepperListState,
  StepperNextState,
  StepperOptions,
  StepperOrientation,
  StepperPanelProps,
  StepperPanelState,
  StepperPreviousState,
  StepperPrimitive,
  StepperSeparatorState,
  StepperState,
  StepperStatus,
  StepperTitleState,
  StepperTriggerState,
  StepperValueChangeReason,
} from "@ui-sdk/core/stepper"

export { Stepper }
