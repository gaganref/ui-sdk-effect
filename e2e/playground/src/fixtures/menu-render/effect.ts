import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Menu, menuCheckable } from "@gaganref/ui-sdk-effect/menu"
import { contents, type PartsOf } from "@gaganref/ui-sdk-effect/primitive"
import { Schema } from "effect"
import { mountEffect } from "../../effect/mount"

const MenuWithChecks = Menu.with(menuCheckable)

// Counts renders of each custom item, so specs can check what re-renders.
// Each is built lazily, again only when what it read of its part changed.
const renders = { watched: 0, plain: 0 }

type MenuParts = PartsOf<typeof MenuWithChecks>

const watchedView = <M>(h: Html.H<M>, menu: MenuParts) => {
  renders.watched++
  return menu
    .item(h.div.key("watched"), { value: "watched" })
    .class("item")
    .children(
      menu.stateOf("item", { value: "watched" }).highlighted ? "→ " : "",
      "Watched"
    )
}

const plainView = <M>(h: Html.H<M>, menu: MenuParts) => {
  renders.plain++
  return menu
    .item(h.div.key("plain"), { value: "plain" })
    .class("item")
    .children("Plain")
}

const FixtureMessage = UiSchema.TaggedEnum({
  Acted: { action: Schema.String },
})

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
        MenuWithChecks(h, {
          onEmit: (event) =>
            event._tag === "Action"
              ? FixtureMessage.Acted({ action: event.args[0] })
              : undefined,
          view: (menu) => {
            const pinned = { value: "pinned" }
            return contents(h).children(
              menu.trigger(h.button).children("File"),
              menu.present("content")
                ? menu
                    .content(h.div)
                    .class("popup")
                    .children(
                      menu
                        .item(h.a.key("docs"), { value: "docs" })
                        .class("item")
                        .attr("href", "#docs")
                        .children("Docs"),
                      menu.lazy(h, watchedView),
                      menu.lazy(h, plainView),
                      menu
                        .checkboxItem(h.div.key("pinned"), pinned)
                        .class(
                          `item ${menu.stateOf("checkbox-item", pinned).checked ? "is-checked" : "is-unchecked"}`
                        )
                        .children("Pinned")
                    )
                : null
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
  ;(window as unknown as { __renders: typeof renders }).__renders = renders
  return mountEffect(fixture(), root)
}

export { fixture, mount }
