import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Field } from "@gaganref/ui-sdk-effect/field"
import {
  createPasswordInputController,
  PasswordInput,
} from "@gaganref/ui-sdk-effect/password-input"
import { Schema } from "effect"
import {
  passwordInputAction,
  passwordInputFixture,
  passwordInputOptions,
} from "tests/fixtures/password-input.ts"
import { mountEffect } from "../../effect/mount"

const { form, email, password } = passwordInputFixture

const FixtureModel = Schema.Struct({
  action: Schema.String,
  visible: Schema.Boolean,
})

const FixtureMessage = UiSchema.TaggedEnum({
  ChangedVisible: { visible: Schema.Boolean, reason: Schema.String },
  Submitted: { type: Schema.String },
})

// The field's type as the page's submit handler sees it. Handlers get the
// form's fields, not the element, so the form is read where the page has it.
function fieldType() {
  const element = document
    .querySelector<HTMLFormElement>("form.password-form")
    ?.elements.namedItem(password.name) as HTMLInputElement | null
  return element?.type ?? ""
}

// Everything read from the URL, and the controller, is made once per page or
// server render.
function fixture() {
  const reveal = createPasswordInputController()
  const { controlled, cancel, ...options } = passwordInputOptions()

  // A canceled change never reaches the model.
  const onVisibleChange = (
    _visible: boolean,
    details: { cancel: () => void }
  ) => {
    if (cancel) {
      details.cancel()
    }
  }

  return Html.component({
    name: "Fixture",
    model: FixtureModel,
    message: FixtureMessage,
  }).make({
    init: () => ({ action: "", visible: !!options.defaultVisible }),
    update: ($, message) =>
      FixtureMessage.match(message, {
        ChangedVisible: ({ visible, reason }) =>
          $.evolve({
            visible,
            action: passwordInputAction.visible(visible, reason),
          }),
        Submitted: ({ type }) =>
          $.evolve({ action: passwordInputAction.submit(type) }),
      }),
    view: (h, model) =>
      h.div.class("fixture").children(
        h.button("Before"),
        h.form
          .attr("aria-label", form.label)
          .class("password-form")
          .on("submit", () => FixtureMessage.Submitted({ type: fieldType() }))
          .children(
            h.fieldset.children(
              h.legend(form.account),
              h.label.children(
                `${email.label} `,
                h.input
                  .class("input")
                  .attr("name", email.name)
                  .attr("value", email.defaultValue)
              ),
              Field(h, {
                view: (field) =>
                  field.root(h.div).children(
                    field.label(h.label).children(password.label),
                    PasswordInput(h, {
                      props: {
                        name: password.name,
                        controller: reveal,
                        ...options,
                        ...(controlled && {
                          visible: model.visible,
                          defaultVisible: undefined,
                        }),
                        onVisibleChange,
                      },
                      onEmit: (event) =>
                        event._tag === "VisibleChange"
                          ? FixtureMessage.ChangedVisible({
                              visible: event.args[0],
                              reason: event.args[1].reason,
                            })
                          : undefined,
                      view: (input) =>
                        input
                          .root(h.div)
                          .class("password-input")
                          .children(
                            input.control(h.input).class("input"),
                            input
                              .toggle(h.button)
                              .class("password-toggle")
                              .attr("aria-label", password.toggle)
                              .children(
                                h.span.attr("aria-hidden", "true").children("👁")
                              )
                          ),
                    }),
                    field.description(h.p).children(password.description)
                  ),
              }),
              h.p.class("caps-lock").children(password.capsLock)
            ),
            h.button.attr("type", "submit").children(form.submit),
            h.button.attr("type", "reset").children(form.reset)
          ),
        h.button
          .on("click", () => {
            reveal.toggleVisible()
            return undefined
          })
          .children(passwordInputFixture.controller),
        h.button("After"),
        h.output
          .attrs({ role: "status", "aria-label": "Last action" })
          .children(model.action)
      ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
