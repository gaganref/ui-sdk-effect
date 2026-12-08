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
function formInputs<
  Textarea extends View.PartTarget<string>,
  Input extends View.PartTarget<string>,
>(
  h: {
    readonly textarea: Textarea
    readonly input: { key(key: string): Input }
  },
  parts: {
    readonly state: { readonly multiple: boolean }
    readonly api: object
    // The element a part returns is read from `h` alone. Inferred from the
    // part, which is generic in the element it takes, it would be `any`.
    formInput(
      element: NoInfer<Textarea>
    ): ReturnType<NoInfer<Textarea>["attr"]>
    valueInput(
      element: NoInfer<Input>,
      props: { readonly id: string; readonly value: string }
    ): ReturnType<NoInfer<Input>["attr"]>
  }
): Array<ReturnType<Textarea["attr"]> | ReturnType<Input["attr"]>> {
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

export { formInputs }
