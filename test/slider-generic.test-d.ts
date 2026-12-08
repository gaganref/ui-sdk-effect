// Compiled by `pnpm typecheck`, never run. Slider is generic, as React's and
// Solid's are: its callbacks' value has the shape of its value.
import type { Html } from "effect/ui/html"
import { Slider } from "../src/slider"

declare const h: Html.H<never>
declare const volume: number
declare const span: number[]

type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false
const exactly = <T, Expected>(_value: T, _same: Equal<T, Expected>) => {}

const one = Slider(h, {
  props: {
    value: volume,
    onValueChange: (value) => exactly<typeof value, number>(value, true),
  },
  view: (slider) => slider.root(h.div),
})
const range = Slider(h, {
  props: {
    value: span,
    onValueCommit: (value) => exactly<typeof value, number[]>(value, true),
  },
  view: (slider) => slider.root(h.div),
})
const inField = Slider(h, {
  props: {
    value: volume,
    thumbInputId: "volume",
    onValueChange: (value) => exactly<typeof value, number>(value, true),
  },
  view: (slider) => slider.root(h.div),
})
const fromDefault = Slider(h, {
  props: {
    defaultValue: 20,
    onValueChange: (value) => {
      exactly<typeof value, number | number[]>(value, true)
      return value === 21
    },
  },
  view: (slider) => slider.root(h.div),
})
const either = Slider(h, {
  props: {
    onValueChange: (value) =>
      exactly<typeof value, number | number[]>(value, true),
  },
  view: (slider) => slider.root(h.div),
})
const wrong = Slider(h, {
  // @ts-expect-error Values are numbers.
  props: { value: "50" },
  view: (slider) => slider.root(h.div),
})

// The events carry what the callbacks get.
const emitted = Slider(h, {
  props: { value: volume },
  onEmit: (event) => {
    if (event._tag === "ValueChange" || event._tag === "ValueCommit") {
      exactly<(typeof event.args)[0], number>(event.args[0], true)
    }
    return undefined
  },
  view: (slider) => slider.root(h.div),
})
const emittedRange = Slider(h, {
  props: { value: span },
  onEmit: (event) => {
    if (event._tag === "ValueChange") {
      exactly<(typeof event.args)[0], number[]>(event.args[0], true)
    }
    return undefined
  },
  view: (slider) => slider.root(h.div),
})

export {
  either,
  emitted,
  emittedRange,
  fromDefault,
  inField,
  one,
  range,
  wrong,
}
