import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Toolbar } from "@gaganref/ui-sdk-effect/toolbar"
import { Schema } from "effect"
import { mountEffect } from "../../effect/mount"

const FixtureMessage = UiSchema.TaggedEnum({
  Acted: { action: Schema.String },
})

// How many times each item's content rendered. The toolbar's view builds
// every item together, so each counts every time that view runs.
const renders: Record<string, number> = {}

const counted = (name: string) => {
  renders[name] = (renders[name] ?? 0) + 1
  return name
}

// Parts rendered as other elements, and from their state.
function fixture() {
  ;(window as unknown as { __renders: typeof renders }).__renders = renders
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
        Toolbar(h, {
          view: (toolbar) => {
            // Each item takes an id of its own, as the other adapters make one
            // for each part, since parts without one would share it.
            const id = (key: string) => h.id("toolbar-item", key)
            const old = { id: id("old"), disabled: true }
            return toolbar
              .root(h.div)
              .class("toolbar")
              .attr("aria-label", "Tools")
              .children(
                toolbar
                  .button(h.span.key("span"), { id: id("span") })
                  .on("click", () => FixtureMessage.Acted({ action: "span" }))
                  .children(counted("Span tool")),
                toolbar
                  .button(h.button.key("cut"), { id: id("cut") })
                  .on("click", () => FixtureMessage.Acted({ action: "cut" }))
                  .children(counted("Cut")),
                toolbar
                  .button(h.button.key("copy"), { id: id("copy") })
                  .on("click", () => FixtureMessage.Acted({ action: "copy" }))
                  .children(counted("Copy")),
                toolbar.separator(h.hr.key("rule")).class("rule"),
                toolbar
                  .button(h.a.key("old"), old)
                  .attr("href", "#old")
                  .class(
                    toolbar.stateOf("button", old).disabled
                      ? "is-disabled"
                      : "is-enabled"
                  )
                  .children("Old docs")
              )
          },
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
