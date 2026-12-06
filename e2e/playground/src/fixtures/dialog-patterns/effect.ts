import { Subscription, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { AlertDialog } from "@gaganref/ui-sdk-effect/alert-dialog"
import { createDialogController, Dialog } from "@gaganref/ui-sdk-effect/dialog"
import { Menu } from "@gaganref/ui-sdk-effect/menu"
import { Popover } from "@gaganref/ui-sdk-effect/popover"
import { contents } from "@gaganref/ui-sdk-effect/primitive"
import { shortcuts } from "@gaganref/ui-sdk-effect/shortcuts"
import { Schema } from "effect"
import { dialogPatternsFixture as f } from "tests/fixtures/dialog.ts"
import { mountEffect } from "../../effect/mount"
import { pendingAction, recordOpenChange } from "./shared"

const FixtureModel = Schema.Struct({
  action: Schema.String,
  dirty: Schema.Boolean,
  details: Schema.Boolean,
})

const FixtureMessage = UiSchema.TaggedEnum({
  Acted: { action: Schema.String },
  Edited: {},
  RenameClosed: {},
  SetDetails: { open: Schema.Boolean },
})
type FixtureMessage = typeof FixtureMessage.Type

// The page's shortcuts, registered while the fixture runs, as `useShortcut`
// does while mounted. Save belongs to the rename dialog's field, so it runs
// only while that dialog is open, and inside its field too.
const pageShortcuts = Subscription.direct<null, FixtureMessage>(
  "shortcuts",
  undefined,
  null,
  (_context, { emit }) => {
    const offs = [
      shortcuts.register(f.pageShortcut, () =>
        emit(FixtureMessage.Acted({ action: "page shortcut" }))
      ),
      shortcuts.register(f.slashShortcut, () =>
        emit(FixtureMessage.Acted({ action: "slash" }))
      ),
      shortcuts.register(
        f.rename.save,
        () => emit(FixtureMessage.Acted({ action: "saved" })),
        {
          layer: () => document.querySelector(".dialog .field input"),
          allowInInput: true,
        }
      ),
    ]
    return () => offs.forEach((off) => off())
  }
)

function fixture() {
  const rename = createDialogController()
  const popoverRoot = document.getElementById("popover-root")

  return Html.component({
    name: "Fixture",
    model: FixtureModel,
    message: FixtureMessage,
  }).make({
    init: () => ({ action: "", dirty: false, details: false }),
    update: ($, message) =>
      FixtureMessage.match(message, {
        Acted: ({ action }) => $.evolve({ action }),
        Edited: () => $.evolve({ dirty: true }),
        RenameClosed: () => $.evolve({ dirty: false }),
        SetDetails: ({ open }) => $.evolve({ details: open }),
      }),
    subscriptions: () => [pageShortcuts],
    view: (h, model) =>
      h.div.class("fixture").children(
        h.button("Before"),
        Menu(h, {
          key: "menu-1",
          view: (menu) =>
            contents(h).children(
              menu
                .trigger(h.button, { shortcut: f.menu.shortcut })
                .children(f.menu.trigger),
              menu.present("content")
                ? menu
                    .content(h.div)
                    .class("menu")
                    .children(
                      menu
                        .item(h.div.key("rename"), {
                          value: "rename",
                          onSelect: () => rename.open(),
                        })
                        .children(f.menu.rename),
                      menu
                        .item(h.div.key("close"), { value: "close" })
                        .children(f.menu.close)
                    )
                : null
            ),
        }),
        Dialog(h, {
          key: "dialog-1",
          props: {
            controller: rename,
            dismissible: !model.dirty,
            persistentElements: ["#chat"],
            onOpenChange: (open, details) =>
              recordOpenChange("rename", open, details),
          },
          onEmit: (event) => {
            if (event._tag === "DismissAttempt") {
              return FixtureMessage.Acted({
                action: `attempt:${event.args[0].reason}`,
              })
            }
            return event._tag === "OpenChange" && !event.args[0]
              ? FixtureMessage.RenameClosed()
              : undefined
          },
          view: (d) => {
            const trigger = { shortcut: f.rename.shortcut }
            const panel = d
              .content(h.div)
              .class("dialog")
              .children(
                d.title(h.h2).class("title").children(f.rename.title),
                h.label.class("field").children(
                  f.rename.field,
                  h.input
                    .attr("value", f.rename.defaultValue)
                    .on("input", () => FixtureMessage.Edited())
                ),
                d.close(h.button).children(f.rename.cancel)
              )
            return contents(h).children(
              d
                .trigger(h.button, trigger)
                .children(
                  `${f.rename.trigger} `,
                  d
                    .shortcut(h.span, trigger)
                    .class("shortcut")
                    .children(d.stateOf("shortcut", trigger).text)
                ),
              d.present("backdrop")
                ? d.backdrop(h.div).class("dialog-backdrop")
                : null,
              d.present("content")
                ? d.present("viewport")
                  ? d.viewport(h.div).children(panel)
                  : panel
                : null
            )
          },
        }),
        AlertDialog(h, {
          key: "alert-dialog-1",
          props: {
            onOpenChange: (open, details) =>
              recordOpenChange("delete", open, details),
          },
          view: (alert) =>
            contents(h).children(
              alert.trigger(h.button).children(f.remove.trigger),
              alert.present("backdrop")
                ? alert.backdrop(h.div).class("dialog-backdrop")
                : null,
              alert.present("content")
                ? alert
                    .content(h.div)
                    .class("dialog")
                    .children(
                      alert.title(h.h2).class("title").children(f.remove.title),
                      alert
                        .description(h.p)
                        .class("description")
                        .children(f.remove.description),
                      alert.close(h.button).children(f.remove.cancel),
                      alert
                        .close(h.button, {
                          value: "confirm",
                          action: pendingAction,
                        })
                        .children(f.remove.action)
                    )
                : null
            ),
        }),
        h.label.children(f.search, h.input),
        h.button
          .attr("id", "chat")
          .on("click", () => FixtureMessage.Acted({ action: "chat" }))
          .children(f.chat),
        Popover(h, {
          key: "popover-1",
          props: { container: popoverRoot },
          view: (popover) =>
            contents(h).children(
              popover
                .trigger(h.button, { shortcut: f.share.shortcut })
                .children(f.share.trigger),
              popover.present("content")
                ? popover
                    .content(h.div)
                    .class("popover")
                    .children(
                      popover.title(h.h2).children(f.share.title),
                      Menu(h, {
                        key: "menu-2",
                        view: (menu) =>
                          contents(h).children(
                            menu.trigger(h.button).children(f.share.menu),
                            menu.present("content")
                              ? menu
                                  .content(h.div)
                                  .class("menu")
                                  .children(
                                    menu
                                      .item(h.div.key("copy"), {
                                        value: "copy",
                                      })
                                      .children(f.share.item)
                                  )
                              : null
                          ),
                      }),
                      Dialog(h, {
                        key: "dialog-2",
                        view: (d) =>
                          contents(h).children(
                            d.trigger(h.button).children(f.share.dialog),
                            d.present("content")
                              ? d
                                  .content(h.div)
                                  .class("dialog")
                                  .children(
                                    d
                                      .title(h.h2)
                                      .class("title")
                                      .children(f.share.dialogTitle),
                                    d.close(h.button).children(f.share.done)
                                  )
                              : null
                          ),
                      })
                    )
                : null
            ),
        }),
        Menu(h, {
          key: "menu-3",
          onEmit: (event) =>
            event._tag === "Action" && event.args[0] === "details"
              ? FixtureMessage.SetDetails({ open: true })
              : undefined,
          view: (menu) =>
            contents(h).children(
              menu.trigger(h.button).children(f.details.menu),
              menu.present("content")
                ? menu
                    .content(h.div)
                    .class("menu")
                    .children(
                      menu
                        .item(h.div.key("details"), { value: "details" })
                        .children(f.details.item)
                    )
                : null
            ),
        }),
        Dialog(h, {
          key: "dialog-3",
          props: { open: model.details },
          onEmit: (event) =>
            event._tag === "OpenChange"
              ? FixtureMessage.SetDetails({ open: event.args[0] })
              : undefined,
          view: (d) =>
            d.present("content")
              ? d
                  .content(h.div)
                  .class("dialog")
                  .children(
                    d.title(h.h2).class("title").children(f.details.title),
                    d.close(h.button).children(f.details.done)
                  )
              : contents(h),
        }),
        h.button("After"),
        h.output
          .attrs({ role: "status", "aria-label": "Last action" })
          .children(model.action)
      ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
