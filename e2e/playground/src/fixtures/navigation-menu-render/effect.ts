import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { NavigationMenu } from "@gaganref/ui-sdk-effect/navigation-menu"
import { Schema } from "effect"
import { mountEffect } from "../../effect/mount"

const FixtureMessage = UiSchema.TaggedEnum({
  Acted: { action: Schema.String },
  Navigated: {},
})

const links = [
  { label: "Introduction", to: "#intro", current: true },
  { label: "Install", to: "#install", current: false },
]

// Parts rendered as other elements and from their state. Links behave as a
// client-side router's: they navigate without a page load.
function fixture() {
  return Html.component({
    name: "Fixture",
    model: Schema.String,
    message: FixtureMessage,
  }).make({
    init: () => "",
    update: ($, message) =>
      FixtureMessage.match(message, {
        Acted: ({ action }) => action,
        Navigated: () => $.model,
      }),
    view: (h, action) =>
      h.div.class("fixture").children(
        h.button("Before"),
        NavigationMenu(h, {
          onEmit: (event) => {
            if (event._tag !== "ValueChange") {
              return undefined
            }
            const [value, { reason }] = event.args
            return FixtureMessage.Acted({
              action: `${value ?? "close"}: ${reason}`,
            })
          },
          view: (menu) => {
            const value = "guides"
            const open = menu.stateOf("trigger", { value }).open
            const content = menu.present("content", { value })
              ? menu
                  .content(h.section, { value })
                  .attr("aria-label", "Guides panel")
                  .class("nav-content")
                  .children(
                    ...links.map((link) =>
                      menu
                        .link(h.a.key(link.to), {
                          id: link.to,
                          current: link.current,
                        })
                        .attr("href", link.to)
                        // The router's own navigation, in place of a page load.
                        .on(
                          "click",
                          () => {
                            history.pushState(null, "", link.to)
                            return FixtureMessage.Navigated()
                          },
                          { preventDefault: true }
                        )
                        .children(link.label)
                    )
                  )
              : null
            // The other adapters move an open content into the viewport with
            // a portal. Here the view renders it there instead of in its item.
            const inViewport = menu.api.internal.inViewport(value)
            return menu
              .root(h.nav)
              .attr("aria-label", "Docs")
              .class("nav-menu")
              .children(
                menu
                  .list(h.ul)
                  .class("nav-list")
                  .children(
                    menu.item(h.li, { value }).children(
                      menu
                        .trigger(h.button, { value })
                        .class(
                          open ? "nav-trigger is-open" : "nav-trigger is-closed"
                        )
                        .children(
                          "Guides ",
                          h.span
                            .attr("aria-hidden", "true")
                            .children(open ? "▲" : "▼")
                        ),
                      inViewport ? null : content
                    )
                  ),
                menu
                  .viewport(h.div)
                  .class("nav-viewport")
                  .children(inViewport ? content : null)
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
