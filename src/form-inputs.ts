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
function formInputs<Textarea, Input, FormInput, ValueInput>(
  h: {
    readonly textarea: Textarea
    readonly input: { key(key: string): Input }
  },
  parts: {
    readonly state: { readonly multiple: boolean }
    readonly api: object
    formInput(element: NoInfer<Textarea>): FormInput
    valueInput(
      element: NoInfer<Input>,
      props: { readonly id: string; readonly value: string }
    ): ValueInput
  }
): Array<Built<FormInput, Textarea> | Built<ValueInput, Input>> {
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
  ] as Array<Built<FormInput, Textarea> | Built<ValueInput, Input>>
}

// What a part returned. A component's part is generic in the element it
// takes, and TypeScript infers what such a part returns as `any`, which would
// reach the requirements of every view that spread the inputs. So for `any`
// this is what the element's own builder returns, which is what the part does.
type Built<Returned, Element> = 0 extends 1 & Returned
  ? Element extends { readonly attr: (...args: any) => infer Same }
    ? Same
    : Returned
  : Returned

export { formInputs }
