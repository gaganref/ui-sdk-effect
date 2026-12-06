import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { createOTPInputController, OTPInput } from "@gaganref/ui-sdk-effect/otp-input"
import { Schema } from "effect"
import {
  otpInputAction,
  otpInputFixture,
  otpInputOptions,
} from "tests/fixtures/otp-input.ts"
import { mountEffect } from "../../effect/mount"

const FixtureMessage = UiSchema.TaggedEnum({
  Acted: { action: Schema.String },
  Submitted: { value: Schema.String },
})

function fixture() {
  const controller = createOTPInputController()
  const { cancel, ...options } = otpInputOptions()
  const { code, recovery, form } = otpInputFixture
  return Html.component({
    name: "Fixture",
    model: Schema.Struct({ action: Schema.String, submitted: Schema.String }),
    message: FixtureMessage,
  }).make({
    init: () => ({ action: "", submitted: "" }),
    update: ($, message) =>
      FixtureMessage.match(message, {
        Acted: ({ action }) => $.evolve({ action }),
        Submitted: ({ value }) => $.evolve({ submitted: value }),
      }),
    view: (h, model) =>
      h.div.class("fixture").children(
        h.button("Before"),
        h.form
          .attr("aria-label", form.label)
          .on("submit", ({ entries }) =>
            FixtureMessage.Submitted({
              value: String(
                entries.find(([name]) => name === code.name)?.[1] ?? null
              ),
            })
          )
          .children(
            OTPInput(h, {
              key: "o-t-p-input-1",
              props: {
                name: code.name,
                maxLength: code.length,
                controller,
                ...options,
                onValueChange: (value, details) => {
                  if (cancel && value.includes(cancel)) {
                    details.cancel()
                  }
                },
              },
              onEmit: (event) =>
                event._tag === "ValueChange"
                  ? FixtureMessage.Acted({
                      action: otpInputAction.change(
                        event.args[0],
                        event.args[1].reason
                      ),
                    })
                  : event._tag === "ValueCommit"
                    ? FixtureMessage.Acted({
                        action: otpInputAction.complete(event.args[0]),
                      })
                    : undefined,
              view: (otp) => {
                let index = 0
                return otp
                  .root(h.div)
                  .class("otp")
                  .children(
                    ...code.groups.flatMap((size, group) => [
                      group > 0
                        ? otp
                            .separator(h.div.key(`separator-${group}`))
                            .class("otp-separator")
                            .children("-")
                        : null,
                      otp
                        .group(h.div.key(`group-${group}`))
                        .class("otp-group")
                        .children(
                          ...Array.from({ length: size }, () => {
                            // Slots are told apart by their index.
                            const slot = { index, id: String(index++) }
                            return otp
                              .slot(h.div.key(slot.id), slot)
                              .class("otp-slot")
                              .children(otp.stateOf("slot", slot).char)
                          })
                        ),
                    ]),
                    otp.control(h.input).attr("aria-label", code.label)
                  )
              },
            }),
            h.button.attr("type", "submit").children(form.submit),
            h.button.attr("type", "reset").children(form.reset)
          ),
        OTPInput(h, {
          key: "o-t-p-input-2",
          props: { maxLength: recovery.length, pattern: "alphanumeric" },
          view: (otp) =>
            otp
              .root(h.div)
              .class("otp")
              .children(
                otp
                  .group(h.div)
                  .class("otp-group")
                  .children(
                    ...Array.from({ length: recovery.length }, (_, index) => {
                      const slot = { index, id: String(index) }
                      return otp
                        .slot(h.div.key(slot.id), slot)
                        .class("otp-slot")
                        .children(otp.stateOf("slot", slot).char)
                    })
                  ),
                otp.control(h.input).attr("aria-label", recovery.label)
              ),
        }),
        h.button
          .on("click", () => {
            controller.setValue(otpInputFixture.filled)
            return undefined
          })
          .children("Fill code"),
        h.button
          .on("click", () => {
            controller.clear()
            return undefined
          })
          .children("Clear code"),
        h.button("After"),
        h.output
          .attrs({ role: "status", "aria-label": "Last action" })
          .children(model.action),
        h.output.attr("aria-label", "Submitted").children(model.submitted)
      ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
