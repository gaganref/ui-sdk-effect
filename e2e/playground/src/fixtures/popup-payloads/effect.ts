import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Dialog } from "@gaganref/ui-sdk-effect/dialog"
import { Drawer } from "@gaganref/ui-sdk-effect/drawer"
import { Menu } from "@gaganref/ui-sdk-effect/menu"
import { createPopoverController, Popover } from "@gaganref/ui-sdk-effect/popover"
import { contents } from "@gaganref/ui-sdk-effect/primitive"
import { Schema } from "effect"
import {
  contentFor,
  describeChange,
  payloadOf,
  popupPayloadsFixture as f,
} from "tests/fixtures/popup-payloads.ts"
import { mountEffect } from "../../effect/mount"

type Details = { event?: Event }

const FixtureModel = Schema.Struct({
  lastOpen: Schema.String,
  lastPayload: Schema.String,
})

const FixtureMessage = UiSchema.TaggedEnum({
  Opened: { text: Schema.String },
  Changed: { text: Schema.String },
})
type FixtureMessage = typeof FixtureMessage.Type

// What every popup reports, from the events its callbacks emit: an open and
// a payload change, with the trigger the event came from.
const report =
  (name: string) =>
  (event: { readonly _tag: string; readonly args: ReadonlyArray<unknown> }) => {
    const details = event.args[1] as Details | undefined
    if (event._tag === "OpenChange" && event.args[0]) {
      return FixtureMessage.Opened({
        text: describeChange(name, "open", details?.event),
      })
    }
    if (event._tag === "PayloadChange") {
      return FixtureMessage.Changed({
        text: describeChange(
          name,
          `payload ${String(event.args[0])}`,
          details?.event
        ),
      })
    }
    return undefined
  }

function fixture() {
  const people = createPopoverController<string>()

  return Html.component({
    name: "Fixture",
    model: FixtureModel,
    message: FixtureMessage,
  }).make({
    init: () => ({ lastOpen: "", lastPayload: "" }),
    update: ($, message) =>
      FixtureMessage.match(message, {
        Opened: ({ text }) => $.evolve({ lastOpen: text }),
        Changed: ({ text }) => $.evolve({ lastPayload: text }),
      }),
    view: (h, model) =>
      h.div.class("fixture").children(
        h.button("Before"),
        Menu(h, {
          onEmit: report("menu"),
          view: (menu) => {
            const group = { id: "payload-group" }
            return contents(h).children(
              ...f.menu.triggers.map((label) =>
                menu
                  .trigger(h.button.key(label), { payload: payloadOf(label) })
                  .children(label)
              ),
              menu.present("content")
                ? menu
                    .content(h.div)
                    .class("popup")
                    .children(
                      menu
                        .group(h.div, group)
                        .children(
                          menu
                            .groupLabel(h.div, { ...group, group: group.id })
                            .children(
                              contentFor(menu.stateOf("content").payload)
                            ),
                          menu
                            .item(h.div, { value: "open" })
                            .class("item")
                            .children(f.menu.item)
                        )
                    )
                : null
            )
          },
        }),
        Popover(h, {
          props: { controller: people },
          onEmit: report("popover"),
          view: (popover) =>
            contents(h).children(
              ...f.popover.triggers.map((label) =>
                popover
                  .trigger(h.button.key(label), { payload: payloadOf(label) })
                  .children(label)
              ),
              popover.present("content")
                ? popover
                    .content(h.div)
                    .class("popup")
                    .children(
                      contentFor(popover.stateOf("content").payload),
                      h.button
                        .on("click", () => {
                          void people.open({ payload: f.popover.show.payload })
                          return undefined
                        })
                        .children(f.popover.show.label)
                    )
                : null
            ),
        }),
        Dialog(h, {
          props: { modal: false },
          onEmit: report("dialog"),
          view: (d) => {
            const panel = () =>
              d
                .content(h.div)
                .class("dialog")
                .children(contentFor(d.stateOf("content").payload))
            return contents(h).children(
              ...f.dialog.triggers.map((label) =>
                d
                  .trigger(h.button.key(label), { payload: payloadOf(label) })
                  .children(label)
              ),
              d.present("content")
                ? d.present("viewport")
                  ? d.viewport(h.div).children(panel())
                  : panel()
                : null
            )
          },
        }),
        Drawer(h, {
          props: { modal: false },
          onEmit: report("drawer"),
          view: (d) => {
            const panel = () =>
              d
                .content(h.div)
                .class("drawer")
                .children(contentFor(d.stateOf("content").payload))
            return contents(h).children(
              ...f.drawer.triggers.map((label) =>
                d
                  .trigger(h.button.key(label), { payload: payloadOf(label) })
                  .children(label)
              ),
              d.present("content")
                ? d.present("viewport")
                  ? d.viewport(h.div).children(panel())
                  : panel()
                : null
            )
          },
        }),
        h.output
          .attrs({ role: "status", "aria-label": "Last open" })
          .children(model.lastOpen),
        h.output
          .attrs({ role: "status", "aria-label": "Last payload" })
          .children(model.lastPayload)
      ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
