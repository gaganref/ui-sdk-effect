import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Button } from "@gaganref/ui-sdk-effect/button"
import { Separator } from "@gaganref/ui-sdk-effect/separator"
import { Toggle, ToggleGroup } from "@gaganref/ui-sdk-effect/toggle"
import { Schema } from "effect"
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
        // The part makes the span a button, and Enter and Space click it.
        Button(h, {
          key: "span",
          view: (button) =>
            button
              .root(h.span)
              .class("button")
              .on("click", () => FixtureMessage.Acted({ action: "span" }))
              .children("Span button"),
        }),
        Button(h, {
          key: "old",
          props: { disabled: true },
          view: (button) =>
            button
              .root(h.a)
              .class("button")
              .attr("href", "#old")
              .children("Old docs"),
        }),
        Toggle(h, {
          key: "star",
          onEmit: (event) =>
            event._tag === "PressedChange"
              ? FixtureMessage.Acted({
                  action: event.args[0] ? "star" : "unstar",
                })
              : undefined,
          view: (toggle) => {
            const { pressed } = toggle.stateOf("root")
            return toggle
              .root(h.button)
              .class(`toggle ${pressed ? "is-pressed" : "is-unpressed"}`)
              .children(
                h.span
                  .attr("aria-hidden", "true")
                  .children(pressed ? "★" : "☆"),
                " Star"
              )
          },
        }),
        ToggleGroup(h, {
          props: { defaultValue: ["grid"] },
          onEmit: (event) =>
            event._tag === "ValueChange"
              ? FixtureMessage.Acted({ action: event.args[0].join(", ") })
              : undefined,
          view: (toggles) =>
            toggles
              .group(h.div)
              .class("toggle-group")
              .attr("aria-label", "View")
              .children(
                ...[
                  { value: "grid", label: "Grid" },
                  { value: "list", label: "List" },
                ].map((item) =>
                  Toggle(h, {
                    key: item.value,
                    props: { group: () => toggles.api, value: item.value },
                    view: (toggle) =>
                      toggle.root(h.span).class("toggle").children(item.label),
                  })
                )
              ),
        }),
        Separator(h, {
          view: (separator) => separator.root(h.hr).class("rule"),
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
