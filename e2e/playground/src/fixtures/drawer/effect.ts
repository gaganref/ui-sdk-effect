import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import {
  ConnectedDrawer,
  createDrawerController,
  Drawer,
} from "@gaganref/ui-sdk-effect/drawer"
import { contents } from "@gaganref/ui-sdk-effect/primitive"
import { Schema } from "effect"
import {
  drawerFixture,
  drawerOptions,
  drawerParts,
  exposeDrawerFixture,
  recordDrawer,
} from "tests/fixtures/drawer.ts"
import { mountEffect } from "../../effect/mount"

const FixtureMessage = UiSchema.TaggedEnum({
  Acted: { action: Schema.String },
  Grew: {},
})

function fixture() {
  const controller = createDrawerController()
  // The specs drive the drawer through `window.drawer`, which only the page has.
  if (typeof window !== "undefined") {
    exposeDrawerFixture(controller)
  }
  const options = drawerOptions()
  const parts = drawerParts()
  return Html.component({
    name: "Fixture",
    model: Schema.Struct({ action: Schema.String, more: Schema.Boolean }),
    message: FixtureMessage,
  }).make({
    init: () => ({ action: "", more: false }),
    update: ($, message) =>
      FixtureMessage.match(message, {
        Acted: ({ action }) => $.evolve({ action }),
        Grew: () => $.evolve({ more: true }),
      }),
    view: (h, model) =>
      h.div.class("fixture").children(
        h.button("Before"),
        Drawer(h, {
          props: {
            controller,
            ...options,
            onOpenChange: (open, details) =>
              recordDrawer(`drawer:${open}:${details.reason}`),
            onSnapPointChange: (snapPoint, details) =>
              recordDrawer(`${snapPoint}:${details.reason}`),
            onDismissAttempt: (details) =>
              recordDrawer(`attempt:${details.reason}`),
          },
          view: (drawer) => {
            const panel = drawer
              .content(h.div)
              .class("drawer")
              .children(
                drawer
                  .handle(h.button)
                  .class("handle")
                  .attr("aria-label", drawerFixture.handle),
                drawer.title(h.h2).class("title").children(drawerFixture.title),
                drawer
                  .description(h.p)
                  .class("description")
                  .children(drawerFixture.description),
                parts.field
                  ? h.label
                      .class("field")
                      .children(drawerFixture.field, h.input)
                  : null,
                parts.scroll
                  ? h.ul
                      .class("scroll")
                      .attrs({
                        "aria-label": drawerFixture.scroll.label,
                        tabindex: "0",
                      })
                      .children(
                        ...drawerFixture.scroll.items.map((item) =>
                          h.li.key(item).children(item)
                        )
                      )
                  : null,
                ...(parts.grow
                  ? [
                      h.button
                        .on("click", () => FixtureMessage.Grew())
                        .children(drawerFixture.grow.button),
                      model.more
                        ? h.p.class("more").children(drawerFixture.grow.text)
                        : null,
                    ]
                  : []),
                h.div
                  .class("actions")
                  .children(
                    h.button
                      .on("click", () =>
                        FixtureMessage.Acted({ action: "submit" })
                      )
                      .children(drawerFixture.action),
                    drawer.close(h.button).children(drawerFixture.close)
                  ),
                parts.nested
                  ? Drawer(h, {
                      props: {
                        onOpenChange: (open, details) =>
                          recordDrawer(`nested:${open}:${details.reason}`),
                      },
                      view: (nested) => {
                        const inner = nested
                          .content(h.div)
                          .class("drawer")
                          .children(
                            nested
                              .title(h.h2)
                              .class("title")
                              .children(drawerFixture.nested.title),
                            nested
                              .close(h.button)
                              .children(drawerFixture.nested.close)
                          )
                        return contents(h).children(
                          nested
                            .trigger(h.button)
                            .children(drawerFixture.nested.trigger),
                          parts.backdrop && nested.present("backdrop")
                            ? nested.backdrop(h.div).class("drawer-backdrop")
                            : null,
                          nested.present("content")
                            ? nested.present("viewport")
                              ? nested.viewport(h.div).children(inner)
                              : inner
                            : null
                        )
                      },
                    })
                  : null
              )
            return contents(h).children(
              drawer.trigger(h.button).children(drawerFixture.trigger),
              parts.backdrop && drawer.present("backdrop")
                ? drawer.backdrop(h.div).class("drawer-backdrop")
                : null,
              drawer.present("content")
                ? drawer.present("viewport")
                  ? drawer.viewport(h.div).children(panel)
                  : panel
                : null
            )
          },
        }),
        h.button("After"),
        h.output
          .attrs({ role: "status", "aria-label": "Last action" })
          .children(model.action),
        h.button
          .on("click", () => {
            void controller.open()
            return undefined
          })
          .children(drawerFixture.controller),
        h.button
          .on("click", () => FixtureMessage.Acted({ action: "page" }))
          .children(drawerFixture.page),
        parts.shortcut
          ? ConnectedDrawer(h, {
              key: "shortcut",
              props: { controller },
              view: (remote) => {
                const keys = { shortcut: drawerFixture.shortcut.keys }
                return remote
                  .trigger(h.button, keys)
                  .children(
                    `${drawerFixture.shortcut.trigger} `,
                    remote
                      .shortcut(h.span, keys)
                      .children(remote.stateOf("shortcut", keys)?.text)
                  )
              },
            })
          : null,
        parts.outlet
          ? ConnectedDrawer(h, {
              key: "outlet",
              props: { controller },
              view: (remote) =>
                remote
                  .outlet(h.div, {
                    keyframes: drawerFixture.outlet.keyframes,
                  })
                  .class("outlet")
                  .attrs({
                    role: "region",
                    "aria-label": drawerFixture.outlet.label,
                  }),
            })
          : null
      ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
