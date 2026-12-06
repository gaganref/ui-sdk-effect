import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Menu } from "@gaganref/ui-sdk-effect/menu"
import {
  ConnectedPopover,
  createPopoverController,
  Popover,
} from "@gaganref/ui-sdk-effect/popover"
import { contents } from "@gaganref/ui-sdk-effect/primitive"
import { Schema } from "effect"
import {
  popoverContentOptions,
  popoverFixture,
  popoverOptions,
  popoverParts,
} from "tests/fixtures/popover.ts"
import { mountEffect } from "../../effect/mount"

const FixtureModel = Schema.Struct({
  action: Schema.String,
  triggerShown: Schema.Boolean,
})

const FixtureMessage = UiSchema.TaggedEnum({
  Acted: { action: Schema.String },
  RemovedTrigger: {},
})

// Everything read from the URL, and the controller, belong to one render.
function fixture() {
  const controller = createPopoverController()
  const options = popoverOptions()
  const content = popoverContentOptions()
  const parts = popoverParts()

  return Html.component({
    name: "Fixture",
    model: FixtureModel,
    message: FixtureMessage,
  }).make({
    init: () => ({ action: "", triggerShown: true }),
    update: ($, message) =>
      FixtureMessage.match(message, {
        Acted: ({ action }) => $.evolve({ action }),
        RemovedTrigger: () => $.evolve({ triggerShown: false }),
      }),
    view: (h, model) =>
      h.div.class("fixture").children(
        h.button("Before"),
        Popover(h, {
          props: { ...options, controller },
          view: (popover) => {
            // The panel, inside the sheet's viewport while it presents as one.
            const panel = popover
              .content(h.div, { sideOffset: 8, ...content })
              .class("popup")
              .children(
                popover.arrow(h.div).class("arrow"),
                parts.title
                  ? popover
                      .title(h.h2)
                      .class("title")
                      .children(popoverFixture.title)
                  : null,
                popover
                  .description(h.p)
                  .class("description")
                  .children(popoverFixture.description),
                h.label
                  .class("field")
                  .children(
                    `${popoverFixture.field} `,
                    h.input.value(popoverFixture.defaultValue)
                  ),
                h.div.class("actions").children(
                  h.button
                    .on("click", () => FixtureMessage.Acted({ action: "save" }))
                    .children(
                      popoverFixture.action,
                      parts.shortcut
                        ? popover
                            .shortcut(h.span, {
                              shortcut: popoverFixture.shortcut.save,
                            })
                            .children(
                              popover.stateOf("shortcut", {
                                shortcut: popoverFixture.shortcut.save,
                              }).text
                            )
                        : null
                    ),
                  popover.close(h.button).children(popoverFixture.close),
                  parts.removable
                    ? h.button
                        .on("click", () => FixtureMessage.RemovedTrigger())
                        .children(popoverFixture.remove)
                    : null
                ),
                parts.menu
                  ? Menu(h, {
                      props: { container: options.container },
                      onEmit: (event) =>
                        event._tag === "Action"
                          ? FixtureMessage.Acted({ action: event.args[0] })
                          : undefined,
                      view: (menu) =>
                        contents(h).children(
                          menu
                            .trigger(h.button)
                            .children(popoverFixture.menu.trigger),
                          menu.present("content")
                            ? menu
                                .content(h.div)
                                .class("popup")
                                .children(
                                  ...popoverFixture.menu.items.map((item) =>
                                    menu
                                      .item(h.div.key(item.value), {
                                        value: item.value,
                                      })
                                      .class("item")
                                      .children(item.label)
                                  )
                                )
                            : null
                        ),
                    })
                  : null,
                parts.nested
                  ? Popover(h, {
                      view: (nested) =>
                        contents(h).children(
                          nested
                            .trigger(h.button)
                            .children(popoverFixture.nested.trigger),
                          nested.present("content")
                            ? nested
                                .content(h.div)
                                .class("popup")
                                .children(
                                  nested
                                    .title(h.h2)
                                    .class("title")
                                    .children(popoverFixture.nested.title),
                                  h.button
                                    .on("click", () =>
                                      FixtureMessage.Acted({
                                        action: "archive",
                                      })
                                    )
                                    .children(popoverFixture.nested.action)
                                )
                            : null
                        ),
                    })
                  : null
              )
            const trigger = parts.shortcut
              ? { shortcut: popoverFixture.shortcut.trigger }
              : {}
            return contents(h).children(
              model.triggerShown
                ? popover
                    .trigger(h.button, trigger)
                    .children(
                      popoverFixture.trigger,
                      parts.shortcut
                        ? popover
                            .shortcut(h.span, trigger)
                            .children(popover.stateOf("shortcut", trigger).text)
                        : null
                    )
                : null,
              popover.present("content", content)
                ? popover.present("viewport")
                  ? popover.viewport(h.div).children(panel)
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
          .children("Open with controller"),
        parts.shortcut
          ? ConnectedPopover(h, {
              props: { controller },
              view: (remote) => {
                const keys = { shortcut: popoverFixture.shortcut.remote.keys }
                return remote
                  .trigger(h.button, keys)
                  .children(
                    popoverFixture.shortcut.remote.trigger,
                    remote
                      .shortcut(h.span, keys)
                      .children(remote.stateOf("shortcut", keys)?.text)
                  )
              },
            })
          : null
      ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
