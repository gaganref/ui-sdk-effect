import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Avatar } from "@gaganref/ui-sdk-effect/avatar"
import { OTPInput } from "@gaganref/ui-sdk-effect/otp-input"
import { Progress } from "@gaganref/ui-sdk-effect/progress"
import { Schema } from "effect"
import { mountEffect } from "../../effect/mount"

const FixtureMessage = UiSchema.TaggedEnum({
  Finished: {},
})

// Parts rendered as other elements, and from their state, for Progress,
// Avatar and OTP Input.
function fixture() {
  return Html.component({
    name: "Fixture",
    model: Schema.Number,
    message: FixtureMessage,
  }).make({
    init: () => 40,
    update: (_$, message) =>
      FixtureMessage.match(message, {
        Finished: () => 100,
      }),
    view: (h, value) =>
      h.div.class("fixture").children(
        h.button("Before"),
        Progress(h, {
          props: { value },
          view: (progress) =>
            progress
              .root(h.section)
              .attr("aria-label", "Export")
              .class(`gauge is-${progress.stateOf("root").status}`)
              .children(
                progress
                  .value(h.span)
                  .children(`${progress.stateOf("value").percent}% done`),
                progress
                  .track(h.div)
                  .class("gauge-track")
                  .children(progress.indicator(h.div).class("gauge-indicator"))
              ),
        }),
        Avatar(h, {
          view: (avatar) =>
            avatar
              .root(h.div)
              .class("avatar")
              .children(
                avatar.present("fallback")
                  ? avatar
                      .fallback(h.span)
                      .class(
                        `avatar-fallback is-${avatar.stateOf("fallback").loadingStatus}`
                      )
                      .children("RF")
                  : null
              ),
        }),
        OTPInput(h, {
          props: { maxLength: 4 },
          view: (otp) =>
            otp
              .root(h.section)
              .class("otp")
              .children(
                ...[0, 1, 2, 3].map((index) => {
                  // Slots are told apart by their index.
                  const slot = { index, id: String(index) }
                  const state = otp.stateOf("slot", slot)
                  return otp
                    .slot(h.div.key(slot.id), slot)
                    .class(`otp-slot${state.active ? " is-active" : ""}`)
                    .children(state.char ?? "·")
                }),
                // The one real input, over the slots, which takes focus and is named.
                otp.control(h.input).attr("aria-label", "PIN")
              ),
        }),
        h.button
          .on("click", () => FixtureMessage.Finished())
          .children("Finish"),
        h.button("After"),
        h.output.attrs({ role: "status", "aria-label": "Last action" })
      ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
