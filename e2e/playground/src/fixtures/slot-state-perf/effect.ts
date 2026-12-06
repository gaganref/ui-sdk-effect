import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Menu } from "@gaganref/ui-sdk-effect/menu"
import { Schema } from "effect"
import { countSubscriptions, perfItems, perfSize } from "tests/fixtures/perf.ts"
import { mountEffect } from "../../effect/mount"

const FixtureMessage = UiSchema.TaggedEnum({
  Rendered: {},
})

// A menu's items as parts of the fixture's own, which the specs render again
// and again to count how often each part subscribes to its instance.
function fixture() {
  const items = perfItems(perfSize())
  const counted = new WeakSet<object>()
  return Html.component({
    name: "Fixture",
    model: Schema.Number,
    message: FixtureMessage,
  }).make({
    init: () => 0,
    update: ($, message) =>
      FixtureMessage.match(message, { Rendered: () => $.model + 1 }),
    view: (h, renders) =>
      h.div.class("fixture").children(
        h.button("Before"),
        h.button
          .on("click", () => FixtureMessage.Rendered())
          .children("Render again"),
        h.output.attr("aria-label", "Renders").children(String(renders)),
        Menu(h, {
          // A new prop each time, so every press renders the items again.
          props: { debug: renders < 0 },
          view: (menu) => {
            // Before any part is made, as the other adapters count from
            // their instance's first render.
            if (!counted.has(menu.instance)) {
              counted.add(menu.instance)
              countSubscriptions(menu.instance)
            }
            return h.div
              .attrs({ role: "menu", "aria-label": "Items" })
              .children(
                ...items.map((item) =>
                  menu
                    .item(h.div.key(item.value), { value: item.value })
                    .children(
                      `${menu.stateOf("item", { value: item.value }).highlighted ? "→ " : ""}${item.label}`
                    )
                )
              )
          },
        }),
        h.button("After")
      ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
