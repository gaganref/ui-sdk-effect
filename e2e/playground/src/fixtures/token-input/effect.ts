import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { contents } from "@gaganref/ui-sdk-effect/primitive"
import {
  fromText,
  TokenInput,
  type TokenInputRenderToken,
  TokenInputTokens,
  type TokenInputValue,
  toText,
} from "@gaganref/ui-sdk-effect/token-input"
import {
  TriggerMenu,
  type TriggerMenuDataItem,
} from "@gaganref/ui-sdk-effect/trigger-menu"
import { Schema } from "effect"
import {
  pendingSelect,
  tokenInputFixture as f,
  tokenInputOptions,
  tokenTriggers,
} from "tests/fixtures/token-input.ts"
import { mountEffect } from "../../effect/mount"

const FixtureMessage = UiSchema.TaggedEnum({
  Changed: { value: Schema.Unknown, action: Schema.String },
  Submitted: { submitted: Schema.String },
})

// Each token's chip: its label and a remove button.
const renderToken: TokenInputRenderToken = (h, token, { label }) =>
  token
    .token(h.span)
    .class("token")
    .children(label, token.tokenRemove(h.span).children(" ×"))

function fixture() {
  const { value, pending, fail, form, otherForm, controlled, ...options } =
    tokenInputOptions()
  const triggers = tokenTriggers()
  const initial = fromText(value)
  return Html.component({
    name: "Fixture",
    model: Schema.Struct({
      action: Schema.String,
      submitted: Schema.String,
      current: Schema.Unknown,
    }),
    message: FixtureMessage,
  }).make({
    init: () => ({ action: "", submitted: "", current: initial }),
    update: ($, message) =>
      FixtureMessage.match(message, {
        Changed: ({ value, action }) => $.evolve({ current: value, action }),
        Submitted: ({ submitted }) => $.evolve({ submitted }),
      }),
    view: (h, model) =>
      h.div.class("fixture").children(
        h.button("Before"),
        h.form
          .class("composer")
          .attr("aria-label", f.formLabel)
          .on("submit", ({ entries }) =>
            FixtureMessage.Submitted({
              submitted: String(
                entries.find(([name]) => name === f.name)?.[1] ?? null
              ),
            })
          )
          .children(
            TokenInput(h, {
              props: {
                ...options,
                name: f.name,
                ...(otherForm && { form: "other" }),
                ...(controlled
                  ? { value: model.current as TokenInputValue }
                  : { defaultValue: initial }),
                ...(!form && { onSubmit: () => {} }),
              },
              onEmit: (event) =>
                event._tag === "ValueChange"
                  ? FixtureMessage.Changed({
                      value: event.args[0],
                      action: `${event.args[1].reason}:${toText(event.args[0])}`,
                    })
                  : event._tag === "Submit"
                    ? FixtureMessage.Submitted({
                        submitted: toText(event.args[0]),
                      })
                    : undefined,
              view: (input) =>
                contents(h).children(
                  h.label
                    .class("label")
                    .attr("id", "prompt-label")
                    .children(f.label),
                  input
                    .editor(h.div, { placeholder: f.placeholder })
                    .class("editor")
                    .attr("aria-labelledby", "prompt-label")
                    .onMount(
                      TokenInputTokens({
                        input: input.instance,
                        render: renderToken,
                      })
                    ),
                  TriggerMenu(h, {
                    props: {
                      triggers,
                      editor: input.api.editor,
                      onSelect: (_selected, details) =>
                        pending && details.trigger === "@"
                          ? pendingSelect({ fail })
                          : undefined,
                    },
                    view: (menu) =>
                      contents(h).children(
                        menu.present("hint", { text: true })
                          ? menu.hint(h.span, { text: true }).class("hint")
                          : null,
                        menu.present("content")
                          ? menu
                              .content(h.div)
                              .class("popup list-popup")
                              .children(
                                menu.list(h.div).children(
                                  ...(
                                    menu.state.items as TriggerMenuDataItem[]
                                  ).map((item) =>
                                    menu
                                      .item(h.div.key(item.value), {
                                        value: item.value,
                                        label: item.label,
                                        disabled: item.disabled,
                                      })
                                      .class("item")
                                      .children(item.label)
                                  )
                                )
                              )
                          : null
                      ),
                  }),
                  input.state.name ? input.formInput(h.textarea) : null
                ),
            }),
            h.button.attr("type", "submit").children(f.submit)
          ),
        otherForm
          ? h.form
              .attrs({ id: "other", "aria-label": "Other" })
              .on("submit", ({ entries }) =>
                FixtureMessage.Submitted({
                  submitted: `other:${entries.find(([name]) => name === f.name)?.[1] ?? null}`,
                })
              )
          : null,
        h.textarea.attr("aria-label", f.scratch),
        h.button("After"),
        h.output
          .attrs({ role: "status", "aria-label": "Last action" })
          .children(model.action),
        h.output
          .attrs({ role: "status", "aria-label": "Submitted" })
          .children(model.submitted)
      ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
