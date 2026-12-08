// Compiled by `pnpm typecheck`, never run. Tabs is generic, as React's is:
// `T` comes from the value and reaches `onValueChange`.
import type { Html } from "effect/ui/html"
import { Tabs } from "../src/tabs"

declare const h: Html.H<never>
declare const tab: "account" | "billing"

type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false
const exactly = <T, Expected>(_value: T, _same: Equal<T, Expected>) => {}

const typed = Tabs(h, {
  props: {
    value: tab,
    onValueChange: (value) =>
      exactly<typeof value, "account" | "billing" | null>(value, true),
  },
  view: (tabs) => tabs.root(h.div),
})
const plain = Tabs(h, {
  props: {
    onValueChange: (value) => exactly<typeof value, string | null>(value, true),
  },
  view: (tabs) => tabs.root(h.div),
})
const wrong = Tabs(h, {
  // @ts-expect-error `loop` is a boolean.
  props: { loop: "yes" },
  view: (tabs) => tabs.root(h.div),
})

const fromDefault = Tabs(h, {
  props: {
    defaultValue: "first",
    onValueChange: (value) => {
      exactly<typeof value, string | null>(value, true)
      return value === "second"
    },
  },
  view: (tabs) => tabs.root(h.div),
})

// The `ValueChange` event carries what `onValueChange` gets.
const emitted = Tabs(h, {
  props: { value: tab },
  onEmit: (event) => {
    if (event._tag === "ValueChange") {
      exactly<(typeof event.args)[0], "account" | "billing" | null>(
        event.args[0],
        true
      )
    }
    return undefined
  },
  view: (tabs) => tabs.root(h.div),
})

export { emitted, fromDefault, plain, typed, wrong }
