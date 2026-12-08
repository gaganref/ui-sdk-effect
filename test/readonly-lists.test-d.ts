// Compiled by `pnpm typecheck`, never run. An Effect UI model's arrays are
// readonly, and a select takes one as its list, where core declares a mutable
// array.
import type { Html } from "effect/ui/html"
import { Select } from "../src/select"

declare const h: Html.H<never>
declare const roles: ReadonlyArray<{
  readonly value: string
  readonly label: string
}>
declare const counts: ReadonlyArray<{
  readonly value: number
  readonly label: string
}>
declare const names: ReadonlyArray<string>
const letters = ["a", "b"] as const
declare const role: string | null

type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false
const exactly = <T, Expected>(_value: T, _same: Equal<T, Expected>) => {}

// A select's items, and the value type still comes from them, for the
// callback and for the event.
const fromItems = Select(h, {
  props: {
    items: roles,
    value: role,
    onValueChange: (value) => exactly<typeof value, string | null>(value, true),
  },
  onEmit: (event) => {
    if (event._tag === "ValueChange") {
      exactly<(typeof event.args)[0], string | null>(event.args[0], true)
    }
    return undefined
  },
  view: (select) => select.root(h.div),
})
const fromItemValues = Select(h, {
  props: {
    items: counts,
    onValueChange: (value) => exactly<typeof value, number | null>(value, true),
  },
  view: (select) => select.root(h.div),
})
const fromStrings = Select(h, {
  props: {
    items: names,
    emptyItems: names,
    onValueChange: (value) => exactly<typeof value, string | null>(value, true),
  },
  view: (select) => select.root(h.div),
})
const fromLiterals = Select(h, {
  props: {
    items: letters,
    onValueChange: (value) =>
      exactly<typeof value, "a" | "b" | null>(value, true),
  },
  view: (select) => select.root(h.div),
})
const severalFromItems = Select(h, {
  props: {
    multiple: true,
    items: roles,
    onValueChange: (value) => exactly<typeof value, string[]>(value, true),
  },
  view: (select) => select.root(h.div),
})
// A list written `as const`, whose items are readonly too.
const sizes = [
  { value: "small", label: "Small" },
  { value: "large", label: "Large" },
] as const
const fromConstItems = Select(h, {
  props: {
    items: sizes,
    onValueChange: (value) =>
      exactly<typeof value, "small" | "large" | null>(value, true),
  },
  onEmit: (event) => {
    if (event._tag === "ValueChange") {
      exactly<(typeof event.args)[0], "small" | "large" | null>(
        event.args[0],
        true
      )
    }
    return undefined
  },
  view: (select) => select.root(h.div),
})

// What isn't a list still isn't taken.
const wrong = Select(h, {
  // @ts-expect-error `items` is a list.
  props: { items: "apple" },
  view: (select) => select.root(h.div),
})

export {
  fromConstItems,
  fromItems,
  fromItemValues,
  fromLiterals,
  fromStrings,
  severalFromItems,
  wrong,
}
