import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import {
  ConnectedNumberInput,
  createNumberInputController,
  NumberInput,
} from "@gaganref/ui-sdk-effect/number-input"
import { Schema } from "effect"
import { numberInputScrubFixture as f } from "tests/fixtures/number-input-scrub.ts"
import { mountEffect } from "../../effect/mount"

const FixtureModel = Schema.Struct({
  action: Schema.String,
  commits: Schema.Array(Schema.String),
})

const FixtureMessage = UiSchema.TaggedEnum({
  Changed: { value: Schema.String },
  Committed: { value: Schema.String },
})

function fixture() {
  const controller = createNumberInputController()
  return Html.component({
    name: "Fixture",
    model: FixtureModel,
    message: FixtureMessage,
  }).make({
    init: () => ({ action: "", commits: [] }),
    update: ($, message) =>
      FixtureMessage.match(message, {
        Changed: ({ value }) => $.evolve({ action: value }),
        Committed: ({ value }) =>
          $.evolve({ commits: [...$.model.commits, value] }),
      }),
    view: (h, model) =>
      h.div.class("fixture").children(
        h.button("Before"),
        h.div
          .attrs({ role: "toolbar", "aria-label": f.toolbarLabel })
          .class("row")
          .children(
            ConnectedNumberInput(h, {
              key: "connected-number-input-1",
              props: { controller },
              view: (remote) =>
                remote
                  .scrubArea(h.span, { id: "toolbar" })
                  .class("number-input-scrub")
                  .children(f.toolbarScrub),
            })
          ),
        h.table.children(
          h.thead.children(
            h.tr.children(
              ConnectedNumberInput(h, {
                key: "connected-number-input-2",
                props: { controller },
                view: (remote) =>
                  remote
                    .scrubArea(h.th, { id: "header" })
                    .class("number-input-scrub")
                    .children(f.headerScrub),
              })
            )
          )
        ),
        NumberInput(h, {
          key: "number-input-1",
          props: {
            controller,
            defaultValue: f.defaultValue,
            min: f.min,
            max: f.max,
            locale: "en-US",
          },
          onEmit: (event) =>
            event._tag === "ValueChange"
              ? FixtureMessage.Changed({ value: String(event.args[0]) })
              : event._tag === "ValueCommit"
                ? FixtureMessage.Committed({ value: String(event.args[0]) })
                : undefined,
          view: (input) =>
            input
              .root(h.div)
              .attr("id", f.id)
              .children(
                input
                  .group(h.div)
                  .class("number-input-group")
                  .children(
                    input
                      .scrubArea(h.span, { id: "letter" })
                      .class("number-input-scrub")
                      .children(f.letterScrub),
                    input
                      .control(h.input)
                      .attr("aria-label", f.label)
                      .class("number-input-control")
                  ),
                h.div.children(
                  h.div.children(
                    h.div.children(
                      input
                        .scrubArea(h.span, { id: "nested" })
                        .class("number-input-scrub")
                        .children(f.nestedScrub)
                    )
                  )
                ),
                input.hiddenInput(h.input)
              ),
        }),
        h.button("After"),
        h.output
          .attrs({ role: "status", "aria-label": "Last action" })
          .children(model.action),
        h.output
          .attrs({ role: "status", "aria-label": "Committed" })
          .children(model.commits.join(" "))
      ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
