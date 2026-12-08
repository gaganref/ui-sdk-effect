// Compiled by `pnpm typecheck`, never run. `formInputs` returns the elements
// its parts build, so a view that spreads them keeps its own requirements.
import type { View } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Combobox } from "../src/combobox"
import { formInputs } from "../src/form-inputs"
import { Listbox } from "../src/listbox"
import { contents } from "../src/primitive"
import { Select } from "../src/select"

declare const h: Html.H<"picked">

type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false
const exactly = <T, Expected>(_value: T, _same: Equal<T, Expected>) => {}

const select = Select(h, {
  view: (select) => {
    const inputs = formInputs(h, select)
    const formInput = select.formInput(h.textarea)
    const valueInput = select.valueInput(h.input.key("a"), {
      id: "a",
      value: "a",
    })
    exactly<typeof inputs, Array<typeof formInput | typeof valueInput>>(
      inputs,
      true
    )
    return contents(h).children(select.trigger(h.button), ...inputs)
  },
})
exactly<typeof select, View.Child<"picked", never>>(select, true)

// A part the author wraps, to add an attribute of their own, is taken too.
const wrapped = Select(h, {
  view: (select) =>
    contents(h).children(
      ...formInputs(h, {
        ...select,
        formInput: (element: typeof h.textarea) =>
          select.formInput(element).attr("data-source", "select"),
      })
    ),
})
exactly<typeof wrapped, View.Child<"picked", never>>(wrapped, true)
// So is one that builds another element around the part's.
const boxed = Select(h, {
  view: (select) =>
    contents(h).children(
      ...formInputs(h, {
        ...select,
        formInput: (element: typeof h.textarea) =>
          h.div.children(select.formInput(element)),
      })
    ),
})
exactly<typeof boxed, View.Child<"picked", never>>(boxed, true)

const combobox = Combobox(h, {
  view: (combobox) =>
    contents(h).children(
      combobox.input(h.input),
      ...formInputs(h, combobox)
    ),
})
exactly<typeof combobox, View.Child<"picked", never>>(combobox, true)

const listbox = Listbox(h, {
  view: (listbox) =>
    listbox.root(h.div).children(...formInputs(h, listbox)),
})
exactly<typeof listbox, View.Child<"picked", never>>(listbox, true)

export { boxed, combobox, listbox, select, wrapped }
