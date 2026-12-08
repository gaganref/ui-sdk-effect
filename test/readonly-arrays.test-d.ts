// Compiled by `pnpm typecheck`, never run. An Effect UI model's arrays are
// readonly, and props take them where core declares a mutable array.
import type { Html } from "effect/ui/html"
import { Accordion } from "../src/accordion"
import { Combobox } from "../src/combobox"
import { Listbox } from "../src/listbox"
import { Select } from "../src/select"
import { Slider } from "../src/slider"
import { ToggleGroup } from "../src/toggle"

declare const h: Html.H<never>
declare const roles: ReadonlyArray<{
  readonly value: string
  readonly label: string
}>
declare const counts: ReadonlyArray<{
  readonly value: number
  readonly label: string
  readonly keywords: ReadonlyArray<string>
}>
declare const names: ReadonlyArray<string>
const letters = ["a", "b"] as const
declare const grouped: ReadonlyArray<
  | { readonly value: string; readonly label: string }
  | {
      readonly type: "group"
      readonly label: string
      readonly items: ReadonlyArray<{
        readonly value: string
        readonly label: string
      }>
    }
  | { readonly type: "separator" }
>
declare const role: string | null
declare const span: ReadonlyArray<number>

type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false
const exactly = <T, Expected>(_value: T, _same: Equal<T, Expected>) => {}

// A select's items, and the value type still comes from them.
const fromItems = Select(h, {
  props: {
    items: roles,
    value: role,
    onValueChange: (value) => exactly<typeof value, string | null>(value, true),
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
  props: { items: names, emptyItems: names },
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
const fromGroups = Select(h, {
  props: {
    items: grouped,
    onValueChange: (value) => exactly<typeof value, string | null>(value, true),
  },
  view: (select) => select.root(h.div),
})
// Several values, which a model holds as a readonly array.
const several = Select(h, {
  props: {
    multiple: true,
    items: roles,
    value: names,
    onValueChange: (value) => exactly<typeof value, string[]>(value, true),
  },
  view: (select) => select.root(h.div),
})
const severalByDefault = Select(h, {
  props: { multiple: true, defaultValue: names },
  view: (select) => select.root(h.div),
})
const range = Slider(h, {
  props: { value: span },
  view: (slider) => slider.root(h.div),
})

// The components whose call isn't generic take them too.
const combobox = Combobox(h, {
  props: { multiple: true, items: roles, value: names },
  view: (combobox) => combobox.input(h.input),
})
const listbox = Listbox(h, {
  props: { multiple: true, items: grouped, value: names },
  view: (listbox) => listbox.root(h.div),
})
const accordion = Accordion(h, {
  props: { multiple: true, value: names },
  view: (accordion) => accordion.root(h.div),
})
const toggles = ToggleGroup(h, {
  props: { multiple: true, value: names },
  view: (toggles) => toggles.group(h.div),
})

// A callback still gets the array core made, which is the caller's to keep.
const writable = Accordion(h, {
  props: {
    multiple: true,
    value: names,
    onValueChange: (value) => {
      const kept: string[] = Array.isArray(value) ? value : []
      return kept
    },
  },
  view: (accordion) => accordion.root(h.div),
})
// What isn't an array still isn't taken.
const wrong = Select(h, {
  // @ts-expect-error `items` is a list.
  props: { items: "apple" },
  view: (select) => select.root(h.div),
})

export {
  accordion,
  combobox,
  fromGroups,
  fromItems,
  fromItemValues,
  fromLiterals,
  fromStrings,
  listbox,
  range,
  several,
  severalByDefault,
  toggles,
  wrong,
  writable,
}
