// Compiled by `pnpm typecheck`, never run. An Effect UI model's arrays are
// readonly, and props take one as a list where core declares a mutable array.
import type { Html } from "effect/ui/html"
import { Combobox } from "../src/combobox"
import { Listbox } from "../src/listbox"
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
declare const several: boolean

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
// The plain call takes one too, as with a `multiple` known only at run time.
const atRunTime = Select(h, {
  props: { multiple: several, items: roles },
  view: (select) => select.root(h.div),
})

// The components whose call isn't generic take one too.
const combobox = Combobox(h, {
  props: { items: roles, emptyItems: roles },
  view: (combobox) => combobox.input(h.input),
})
const listbox = Listbox(h, {
  props: { items: names },
  view: (listbox) => listbox.root(h.div),
})

// What isn't a list still isn't taken.
const wrong = Select(h, {
  // @ts-expect-error `items` is a list.
  props: { items: "apple" },
  view: (select) => select.root(h.div),
})

export {
  atRunTime,
  combobox,
  fromItems,
  fromItemValues,
  fromLiterals,
  fromStrings,
  listbox,
  severalFromItems,
  wrong,
}
