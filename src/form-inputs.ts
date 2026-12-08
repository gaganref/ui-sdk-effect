import type { View } from "effect/ui"

// The hidden inputs that take part in a form for a list's root, like a
// select's: one for the value, or one more per value with `multiple`.

/**
 * The hidden inputs a select, combobox or listbox submits with: the
 * `formInput` part, and with `multiple` one `valueInput` per value. Spread them
 * among the view's children, where the other adapters render them on their own.
 *
 * @example
 * ```ts
 * contents(h).children(select.trigger(h.button), ...formInputs(h, select))
 * ```
 * @experimental
 */
// Parts that return the element they are given, as a component's do: what
// they return is read from `h`. A component's part is generic in the element
// it takes, and inferred from such a part its element would be `any`, which
// then reached the requirements of every view that spread the inputs.
function formInputs<
  Textarea extends View.PartTarget<string>,
  Input extends View.PartTarget<string>,
>(
  h: {
    readonly textarea: Textarea & Typed<Textarea>
    readonly input: { key(key: string): Input & Typed<Input> }
  },
  parts: {
    readonly state: { readonly multiple: boolean }
    readonly api: object
    formInput(
      element: NoInfer<Textarea>
    ): ReturnType<NoInfer<Textarea>["attr"]>
    valueInput(
      element: NoInfer<Input>,
      props: { readonly id: string; readonly value: string }
    ): ReturnType<NoInfer<Input>["attr"]>
  }
): Array<ReturnType<Textarea["attr"]> | ReturnType<Input["attr"]>>
// Parts that return anything else, like ones that draw an element around.
function formInputs<Textarea, Input, FormInput, ValueInput>(
  h: {
    readonly textarea: Textarea
    readonly input: { key(key: string): Input }
  },
  parts: {
    readonly state: { readonly multiple: boolean }
    readonly api: object
    formInput(element: Textarea): FormInput
    valueInput(
      element: Input,
      props: { readonly id: string; readonly value: string }
    ): ValueInput
  }
): Array<FormInput | ValueInput>
function formInputs<Textarea, Input, FormInput, ValueInput>(
  h: {
    readonly textarea: Textarea
    readonly input: { key(key: string): Input }
  },
  parts: {
    readonly state: { readonly multiple: boolean }
    readonly api: object
    formInput(element: Textarea): FormInput
    valueInput(
      element: Input,
      props: { readonly id: string; readonly value: string }
    ): ValueInput
  }
) {
  const values = parts.state.multiple
    ? (
        parts.api as { internal: { serialized: () => readonly string[] } }
      ).internal.serialized()
    : []
  return [
    parts.formInput(h.textarea),
    ...values.map((key) =>
      parts.valueInput(h.input.key(key), { id: key, value: key })
    ),
  ]
}

// An element whose `attr` says what it returns, as `h`'s do. One that says
// `any` would let any part through as one that returns its element.
type Typed<Element extends View.PartTarget<string>> =
  0 extends 1 & ReturnType<Element["attr"]> ? never : unknown

export { formInputs }
