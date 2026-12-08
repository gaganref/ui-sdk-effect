// Compiled by `pnpm typecheck`, never run. Select is generic, as React's is:
// `T` comes from `items` or the value, and reaches `onValueChange` and the
// `ValueChange` event.
import type { Html } from "effect/ui/html"
import { Select } from "../src/select"

declare const h: Html.H<never>
type Fruit = { name: string }
declare const apple: Fruit
declare const several: boolean
declare const names: Array<"a" | "b">

type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false
const exactly = <T, Expected>(_value: T, _same: Equal<T, Expected>) => {}

const fromValue = Select(h, {
  props: {
    value: apple,
    onValueChange: (value) => exactly<typeof value, Fruit | null>(value, true),
  },
  view: (select) => select.root(h.div),
})
const fromItems = Select(h, {
  props: {
    items: [{ value: 1, label: "One" }],
    onValueChange: (value) => exactly<typeof value, number | null>(value, true),
  },
  view: (select) => select.root(h.div),
})
const fromLiterals = Select(h, {
  props: {
    items: ["a", "b"] as const,
    onValueChange: (value) =>
      exactly<typeof value, "a" | "b" | null>(value, true),
  },
  view: (select) => select.root(h.div),
})
const multiple = Select(h, {
  props: {
    multiple: true,
    value: [1, 2],
    onValueChange: (value) => exactly<typeof value, number[]>(value, true),
  },
  view: (select) => select.root(h.div),
})
const plain = Select(h, {
  props: {
    onValueChange: (value) => exactly<typeof value, string | null>(value, true),
  },
  view: (select) => select.root(h.div),
})

const fromDefault = Select(h, {
  props: {
    defaultValue: "a",
    onValueChange: (value) => {
      exactly<typeof value, string | null>(value, true)
      return value === "b"
    },
  },
  view: (select) => select.root(h.div),
})
const multipleAtRunTime = Select(h, {
  props: {
    items: names,
    multiple: several,
    onValueChange: (value) => String(value),
  },
  view: (select) => select.root(h.div),
})

// The `ValueChange` event carries what `onValueChange` gets.
const emitted = Select(h, {
  props: { value: apple },
  onEmit: (event) => {
    if (event._tag === "ValueChange") {
      exactly<(typeof event.args)[0], Fruit | null>(event.args[0], true)
    }
    return undefined
  },
  view: (select) => select.root(h.div),
})
const emittedFromItems = Select(h, {
  props: { items: [{ value: 1, label: "One" }] },
  onEmit: (event) => {
    if (event._tag === "ValueChange") {
      exactly<(typeof event.args)[0], number | null>(event.args[0], true)
    }
    return undefined
  },
  view: (select) => select.root(h.div),
})
const emittedMultiple = Select(h, {
  props: { multiple: true, value: [1, 2] },
  onEmit: (event) => {
    if (event._tag === "ValueChange") {
      exactly<(typeof event.args)[0], number[]>(event.args[0], true)
    }
    return undefined
  },
  view: (select) => select.root(h.div),
})
// The other events keep their arguments.
const emittedOpen = Select(h, {
  props: { value: apple },
  onEmit: (event) => {
    if (event._tag === "OpenChange") {
      exactly<(typeof event.args)[0], boolean>(event.args[0], true)
    }
    return undefined
  },
  view: (select) => select.root(h.div),
})

// A list held in a variable infers the value type as a literal list does,
// for the callback and for the event.
declare const fruits: Array<{ value: string; label: string }>
declare const picked: string | null
const fromVariable = Select(h, {
  props: {
    items: fruits,
    onValueChange: (value) => exactly<typeof value, string | null>(value, true),
  },
  view: (select) => select.root(h.div),
})
const emittedFromVariable = Select(h, {
  props: { items: fruits, value: picked },
  onEmit: (event) => {
    if (event._tag === "ValueChange") {
      exactly<(typeof event.args)[0], string | null>(event.args[0], true)
    }
    return undefined
  },
  view: (select) => select.root(h.div),
})
const severalFromVariable = Select(h, {
  props: {
    multiple: true,
    items: fruits,
    onValueChange: (value) => exactly<typeof value, string[]>(value, true),
  },
  view: (select) => select.root(h.div),
})

// Lists the generic call doesn't read a value type from still compile, with
// the value left `any`, as before the call took a list held in a variable: a
// group of strings, items beside strings, items with props of the author's
// own, a group held in a variable, and readonly arrays inside an item.
const untyped = <T>(_value: T, _any: 0 extends 1 & T ? true : false) => {}
const groups = [{ type: "group", items: ["red"] }]
const keywords = ["warm"] as const
const fromGroupOfStrings = Select(h, {
  props: {
    items: [{ type: "group", items: ["red"] }],
    onValueChange: (value) => untyped(value, true),
  },
  view: (select) => select.root(h.div),
})
const fromItemsAndStrings = Select(h, {
  props: {
    items: [{ value: "red" as const, label: "Red" }, "blue"],
    onValueChange: (value) => untyped(value, true),
  },
  view: (select) => select.root(h.div),
})
const fromItemsWithProps = Select(h, {
  props: {
    items: [
      { value: "red", label: "Red", swatch: "#f00" },
      { type: "group", items: [{ value: "blue", label: "Blue", swatch: "#00f" }] },
    ],
    onValueChange: (value) => untyped(value, true),
  },
  view: (select) => select.root(h.div),
})
const fromGroupsVariable = Select(h, {
  props: {
    items: groups,
    onValueChange: (value) => untyped(value, true),
  },
  view: (select) => select.root(h.div),
})
const fromReadonlyInside = Select(h, {
  props: {
    items: [
      { value: "red", label: "Red", keywords },
      { type: "group", items: keywords },
    ],
    onValueChange: (value) => untyped(value, true),
  },
  view: (select) => select.root(h.div),
})

export {
  emitted,
  emittedFromItems,
  emittedFromVariable,
  emittedMultiple,
  emittedOpen,
  fromDefault,
  fromGroupOfStrings,
  fromGroupsVariable,
  fromItems,
  fromItemsAndStrings,
  fromItemsWithProps,
  fromReadonlyInside,
  fromLiterals,
  fromValue,
  fromVariable,
  multiple,
  multipleAtRunTime,
  plain,
  severalFromVariable,
}
