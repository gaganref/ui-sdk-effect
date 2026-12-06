import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import {
  NavigationMenu,
  type NavigationMenuApi,
} from "@gaganref/ui-sdk-effect/navigation-menu"
import { Schema } from "effect"
import {
  navigationMenuAction,
  navigationMenuFixture as f,
  navigationMenuLayout,
  navigationMenuOptions,
} from "tests/fixtures/navigation-menu.ts"
import { indicatorOptions } from "tests/fixtures/page.ts"
import { mountEffect } from "../../effect/mount"

const FixtureMessage = UiSchema.TaggedEnum({
  Acted: { action: Schema.String },
})

function fixture() {
  const options = navigationMenuOptions()
  const layout = navigationMenuLayout()
  const indicator = indicatorOptions()
  return Html.component({
    name: "Fixture",
    model: Schema.String,
    message: FixtureMessage,
  }).make({
    init: () => "",
    update: (_$, message) =>
      FixtureMessage.match(message, {
        Acted: ({ action }) => action,
      }),
    view: (h, action) => {
      // A panel's links. Links are told apart by their href, since a link's
      // only key is an id the other adapters generate per link.
      type Parts = Parameters<
        NonNullable<Parameters<typeof NavigationMenu>[1]["view"]>
      >[0]
      const links = (
        menu: Parts,
        list: ReadonlyArray<{ label: string; href: string }>
      ) =>
        h.ul.children(
          ...list.map((link) =>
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

      // A menu nested in the Resources panel, a vertical one inside its item.
      const nested = (parent: NavigationMenuApi, item: string) =>
        NavigationMenu(h, {
          props: { orientation: "vertical", parent: { api: parent, item } },
          view: (menu) => {
            const value = f.nested.value
            return menu.root(h.div).children(
              menu
                .list(h.ul)
                .class("nav-list vertical")
                .children(
                  menu
                    .item(h.li, { value })
                    .children(
                      menu
                        .trigger(h.button, { value })
                        .class("nav-trigger")
                        .children(f.nested.trigger),
                      menu.present("content", { value })
                        ? menu
                            .content(h.div, { value })
                            .class("nav-content narrow")
                            .children(links(menu, f.nested.links))
                        : null
                    )
                )
            )
          },
        })

      return h.div.class("fixture").children(
        h.button("Before"),
        NavigationMenu(h, {
          props: options,
          onEmit: (event) => {
            if (event._tag !== "ValueChange") {
              return undefined
            }
            const [value, { reason }] = event.args
            return FixtureMessage.Acted({
              action: navigationMenuAction(value, reason),
            })
          },
          view: (menu) => {
            const contentOf = (index: number) => {
              const item = f.items[index]
              const props = {
                value: item.value,
                keepMounted: layout.keepMounted,
                hiddenUntilFound: layout.hiddenUntilFound,
                ...layout.placement,
              }
              return menu.present("content", props)
                ? menu
                    .content(h.div.key(item.value), props)
                    .class(index === 0 ? "nav-content" : "nav-content narrow")
                    .children(
                      links(menu, item.links),
                      index === 1 && layout.nested
                        ? nested(menu.api, item.value)
                        : null
                    )
                : null
            }
            // The other adapters move an open content into the viewport with
            // a portal. Here the view renders it there instead of in its item.
            const inViewport = (value: string) =>
              layout.viewport && menu.api.internal.inViewport(value)
            return menu
              .root(h.nav)
              .attr("aria-label", f.label)
              .class("nav-menu")
              .children(
                menu
                  .list(h.ul)
                  .class(
                    options.orientation === "vertical"
                      ? "nav-list vertical"
                      : "nav-list"
                  )
                  .children(
                    ...f.items.map((item, index) =>
                      menu
                        .item(h.li.key(item.value), { value: item.value })
                        .children(
                          menu
                            .trigger(h.button, { value: item.value })
                            .class("nav-trigger")
                            .children(item.trigger),
                          inViewport(item.value) ? null : contentOf(index)
                        )
                    ),
                    menu
                      .item(h.li.key("link"))
                      .children(
                        menu
                          .link(h.a, { id: f.link.href, current: true })
                          .attr("href", f.link.href)
                          .class("nav-link")
                          .children(f.link.label)
                      )
                  ),
                menu.indicator(h.div, indicator).class("nav-indicator"),
                layout.viewport
                  ? menu
                      .viewport(h.div, layout.placement)
                      .class("nav-viewport")
                      .children(
                        ...f.items.map((item, index) =>
                          inViewport(item.value) ? contentOf(index) : null
                        )
                      )
                  : null
              )
          },
        }),
        h.button("After"),
        h.output
          .attrs({ role: "status", "aria-label": "Last action" })
          .children(action)
      )
    },
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
