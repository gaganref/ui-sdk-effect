// Compiled by `pnpm typecheck`, never run. Components whose call carries no
// value type take any value their initial one doesn't name, as they always did.
import type { Html } from "effect/ui/html"
import { Checkbox, CheckboxGroup } from "../src/checkbox"
import { Combobox } from "../src/combobox"
import { Listbox } from "../src/listbox"
import { RadioGroup } from "../src/radio"

declare const h: Html.H<never>
declare const several: boolean
declare const names: Array<"a" | "b">

const radio = RadioGroup(h, {
  props: {
    defaultValue: "a",
    onValueChange: (value) => value === "b",
  },
  view: (group) =>
    group.group(h.div).children(
      ...["a", "b"].map((value) => group.root(h.button, { value }))
    ),
})
const checks = CheckboxGroup(h, {
  props: {
    defaultValue: ["a"],
    onValueChange: (values) => values.includes("b"),
  },
  view: (group) =>
    group.group(h.div).children(
      ...["a", "b"].map((value) =>
        Checkbox(h, {
          key: value,
          props: { value, group: () => group.api },
          view: (box) => box.root(h.button),
        })
      )
    ),
})
const combobox = Combobox(h, {
  props: {
    items: names,
    multiple: several,
    onValueChange: (value) => String(value),
  },
  view: (combobox) => combobox.root(h.div),
})
const listbox = Listbox(h, {
  props: {
    items: names,
    multiple: several,
    onValueChange: (value) => String(value),
  },
  view: (listbox) => listbox.root(h.div),
})

export { checks, combobox, listbox, radio }
