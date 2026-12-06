import { Subscription, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { NavigationMenu } from "@gaganref/ui-sdk-effect/navigation-menu"
import { Schema } from "effect"
import {
  exposeNavigationMenuValue,
  navigationMenuFixture as f,
  navigationMenuLayout,
} from "tests/fixtures/navigation-menu.ts"
import { mountEffect } from "../../effect/mount"

const FixtureModel = Schema.Struct({
  value: Schema.NullOr(Schema.String),
  completed: Schema.Array(Schema.Boolean),
})

const FixtureMessage = UiSchema.TaggedEnum({
  Changed: { value: Schema.NullOr(Schema.String) },
  Completed: { open: Schema.Boolean },
})
type FixtureMessage = typeof FixtureMessage.Type

// The open item is the app's own state, which a spec sets from outside the
// menu through the page hook, like the app's own state would.
function fixture() {
  const layout = navigationMenuLayout()
  return Html.component({
    name: "Fixture",
    model: FixtureModel,
    message: FixtureMessage,
  }).make({
    init: () => ({ value: null, completed: [] }),
    update: ($, message) =>
      FixtureMessage.match(message, {
        Changed: ({ value }) => $.evolve({ value }),
        Completed: ({ open }) =>
          $.evolve({ completed: [...$.model.completed, open] }),
      }),
    subscriptions: () => [
      Subscription.direct<null, FixtureMessage>(
        "page-hook",
        undefined,
        null,
        (_context, { emit }) => {
          exposeNavigationMenuValue((value) =>
            emit(FixtureMessage.Changed({ value }))
          )
          return () => {}
        }
      ),
    ],
    view: (h, model) =>
      h.div.class("fixture").children(
        h.button("Before"),
        NavigationMenu(h, {
          props: { delay: 0, closeDelay: 0, value: model.value },
          onEmit: (event) =>
            event._tag === "ValueChange"
              ? FixtureMessage.Changed({ value: event.args[0] })
              : event._tag === "OpenChangeComplete"
                ? FixtureMessage.Completed({ open: event.args[0] })
                : undefined,
          view: (menu) => {
            const contentOf = (item: (typeof f.items)[number]) => {
              const props = { value: item.value }
              return menu.present("content", props)
                ? menu
                    .content(h.div.key(item.value), props)
                    .class("nav-content")
                    .children(
                      h.ul.children(
                        ...item.links.map((link) =>
                          h.li
                            .key(link.href)
                            .children(
                              menu
                                .link(h.a, { id: link.href })
                                .attr("href", link.href)
                                .children(link.label)
                            )
                        )
                      )
                    )
                : null
            }
            // The other adapters move an open content into the viewport with
            // a portal. Here the view renders it there instead of in its item.
            const inViewport = (value: string) =>
              layout.viewport && menu.api.internal.inViewport(value)
            return menu
              .root(h.nav)
              .attr("aria-label", "Main")
              .class("nav-menu")
              .children(
                menu
                  .list(h.ul)
                  .class("nav-list")
                  .children(
                    ...f.items.map((item) =>
                      menu
                        .item(h.li.key(item.value), { value: item.value })
                        .children(
                          menu
                            .trigger(h.button, { value: item.value })
                            .class("nav-trigger")
                            .children(item.trigger),
                          inViewport(item.value) ? null : contentOf(item)
                        )
                    )
                  ),
                layout.viewport
                  ? menu
                      .viewport(h.div)
                      .class("nav-viewport")
                      .children(
                        ...f.items.map((item) =>
                          inViewport(item.value) ? contentOf(item) : null
                        )
                      )
                  : null
              )
          },
        }),
        h.button("After"),
        h.output
          .attrs({ role: "status", "aria-label": "Completed" })
          .children(model.completed.join(","))
      ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
