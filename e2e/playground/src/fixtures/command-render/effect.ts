import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Command } from "@gaganref/ui-sdk-effect/command"
import { Schema } from "effect"
import { commandFixture as f } from "tests/fixtures/command.ts"
import { mountEffect } from "../../effect/mount"

const FixtureMessage = UiSchema.TaggedEnum({
  Acted: { action: Schema.String },
})

// Parts rendered as other elements, and from their state.
function fixture() {
  return Html.component({
    name: "Fixture",
    model: Schema.String,
    message: FixtureMessage,
  }).make({
    init: () => "",
    update: (_$, message) =>
      FixtureMessage.match(message, { Acted: ({ action }) => action }),
    view: (h, action) =>
      h.div.class("fixture").children(
        h.button("Before"),
        Command(h, {
          onEmit: (event) =>
            event._tag === "Action"
              ? FixtureMessage.Acted({ action: `action:${event.args[0]}` })
              : undefined,
          view: (command) =>
            command
              .root(h.div)
              .class(
                `command ${command.stateOf("root").page ? "is-paged" : "is-first"}`
              )
              .children(
                command
                  .input(h.input)
                  .class("input")
                  .attr("aria-label", f.input),
                command
                  .list(h.div)
                  .class("command-list")
                  .children(
                    command
                      .item(h.a.key("docs"), { id: "docs", value: "docs" })
                      .class("item")
                      .attr("href", "#docs")
                      .children("Docs"),
                    ...f.groups[0].items.slice(0, 2).map((item) => {
                      const props = {
                        id: item.value,
                        value: item.value,
                        label: item.label,
                      }
                      const { highlighted } = command.stateOf("item", props)
                      return command
                        .item(h.div.key(item.value), props)
                        .class(`item ${highlighted ? "is-highlighted" : ""}`)
                        .children(item.label, highlighted ? " ←" : "")
                    })
                  )
              ),
        }),
        h.button("After"),
        h.output
          .attrs({ role: "status", "aria-label": "Last action" })
          .children(action)
      ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
