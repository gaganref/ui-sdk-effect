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

// A part the author wraps to add an attribute is typed the same way.
const wrapped = Select(h, {
  view: (select) =>
    contents(h).children(
      ...formInputs(h, {
        ...select,
        formInput: (element) =>
          select.formInput(element.attr("data-source", "select")),
      })
    ),
})
exactly<typeof wrapped, View.Child<"picked", never>>(wrapped, true)
// Parts that draw another element, or that the author writes, are taken as
// before, and give what the author's functions return.
const boxed = Select(h, {
  view: (select) => {
    const inputs = formInputs(h, {
      ...select,
      formInput: (element) => h.div.children(select.formInput(element)),
      valueInput: (element, props) =>
        h.div.children(select.valueInput(element, props)),
    })
    const box = h.div.children(select.formInput(h.textarea))
    exactly<typeof inputs, Array<typeof box>>(inputs, true)
    return contents(h).children(...inputs)
  },
})
exactly<typeof boxed, View.Child<"picked", never>>(boxed, true)
const written = <Built extends View.Content<never>>(build: () => Built) => {
  const inputs: Built[] = formInputs(h, {
    state: { multiple: false },
    api: {},
    formInput: build,
    valueInput: build,
  })
  return inputs
}
// So is an `h` whose elements don't say what `attr` returns.
const untyped = <Built extends View.Content<never>>(
  elements: {
    textarea: View.PartTarget<"textarea">
    input: { key(key: string): View.PartTarget<"input"> }
  },
  build: () => Built
) => {
  const inputs: Built[] = formInputs(elements, {
    state: { multiple: false },
    api: {},
    formInput: build,
    valueInput: build,
  })
  return inputs
}
const explicit = formInputs<
  typeof h.textarea,
  ReturnType<typeof h.input.key>,
  string,
  number
>(h, {
  state: { multiple: false },
  api: {},
  formInput: () => "form",
  valueInput: () => 1,
})
exactly<typeof explicit, Array<string | number>>(explicit, true)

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

export { boxed, combobox, explicit, listbox, select, untyped, wrapped, written }
