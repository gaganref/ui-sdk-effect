import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { AlertDialog, createConfirm } from "@gaganref/ui-sdk-effect/alert-dialog"
import {
  ConnectedDialog,
  createDialogController,
  Dialog,
} from "@gaganref/ui-sdk-effect/dialog"
import { contents } from "@gaganref/ui-sdk-effect/primitive"
import { Schema } from "effect"
import {
  alertDialogFixture,
  alertDialogOptions,
  dialogContentOptions,
  dialogFixture,
  dialogOptions,
  dialogParts,
} from "tests/fixtures/dialog.ts"
import { mountEffect } from "../../effect/mount"
import { exposeDialogFixture, recordOpenChange } from "./shared"

const FixtureModel = Schema.Struct({
  action: Schema.String,
  triggerShown: Schema.Boolean,
})

const FixtureMessage = UiSchema.TaggedEnum({
  Acted: { action: Schema.String },
  RemovedTrigger: {},
})

// Everything read from the URL, and the controllers, are made once per page
// or server render. The specs reach the controllers through the window, so
// only a page exposes them.
function fixture() {
  const controller = createDialogController()
  const confirm = createConfirm()
  if (typeof window !== "undefined") {
    exposeDialogFixture(controller, confirm)
  }
  const parts = dialogParts()
  const options = dialogOptions()
  const content = dialogContentOptions()
  const alertOptions = alertDialogOptions()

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
        Dialog(h, {
          props: {
            controller,
            ...options,
            onOpenChange: (open, details) =>
              recordOpenChange("dialog", open, details),
          },
          onEmit: (event) =>
            event._tag === "OpenChange" &&
            !event.args[0] &&
            event.args[1].returnValue
              ? FixtureMessage.Acted({ action: event.args[1].returnValue })
              : undefined,
          view: (d) => {
            const panel = d
              .content(h.div, content)
              .class("dialog")
              .children(
                parts.title
                  ? d.title(h.h2).class("title").children(dialogFixture.title)
                  : null,
                d
                  .description(h.p)
                  .class("description")
                  .children(dialogFixture.description),
                h.label
                  .class("field")
                  .children(
                    dialogFixture.field,
                    h.input.attr("value", dialogFixture.defaultValue)
                  ),
                parts.long
                  ? h.p.class("long").children(dialogFixture.long)
                  : null,
                h.div
                  .class("actions")
                  .children(
                    h.button
                      .on("click", () =>
                        FixtureMessage.Acted({ action: "save" })
                      )
                      .children(dialogFixture.action),
                    d.close(h.button).children(dialogFixture.close),
                    parts.removable
                      ? h.button
                          .on("click", () => FixtureMessage.RemovedTrigger())
                          .children(dialogFixture.remove)
                      : null
                  ),
                parts.form
                  ? h.form
                      .attr("method", "dialog")
                      .children(
                        h.button
                          .attr("value", dialogFixture.form.value)
                          .children(dialogFixture.form.label)
                      )
                  : null,
                parts.nested
                  ? Dialog(h, {
                      props: {
                        defaultOpen: parts.nestedOpen,
                        onOpenChange: (open, details) =>
                          recordOpenChange("nested", open, details),
                      },
                      view: (nested) => {
                        const inner = nested
                          .content(h.div)
                          .class("dialog")
                          .children(
                            nested
                              .title(h.h2)
                              .class("title")
                              .children(dialogFixture.nested.title),
                            nested
                              .close(h.button)
                              .children(dialogFixture.nested.close)
                          )
                        return contents(h).children(
                          nested
                            .trigger(h.button)
                            .children(dialogFixture.nested.trigger),
                          parts.backdrop && nested.present("backdrop")
                            ? nested.backdrop(h.div).class("dialog-backdrop")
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
              model.triggerShown
                ? d.trigger(h.button).children(dialogFixture.trigger)
                : null,
              parts.backdrop && d.present("backdrop")
                ? d.backdrop(h.div).class("dialog-backdrop")
                : null,
              d.present("content", content)
                ? d.present("viewport")
                  ? d.viewport(h.div).children(panel)
                  : panel
                : null
            )
          },
        }),
        AlertDialog(h, {
          props: { controller: confirm.controller, ...alertOptions },
          view: (alert) =>
            contents(h).children(
              alert.trigger(h.button).children(alertDialogFixture.trigger),
              parts.backdrop && alert.present("backdrop")
                ? alert.backdrop(h.div).class("dialog-backdrop")
                : null,
              alert.present("content")
                ? alert
                    .content(h.div)
                    .class("dialog")
                    .children(
                      alert
                        .title(h.h2)
                        .class("title")
                        .children(alertDialogFixture.title),
                      alert
                        .description(h.p)
                        .class("description")
                        .children(alertDialogFixture.description),
                      h.div.class("actions").children(
                        alert
                          .close(h.button)
                          .children(alertDialogFixture.cancel),
                        alert
                          .close(h.button, { value: "confirm" })
                          .on("click", () =>
                            FixtureMessage.Acted({ action: "delete" })
                          )
                          .children(alertDialogFixture.action)
                      )
                    )
                : null
            ),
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
          ? ConnectedDialog(h, {
              props: { controller },
              view: (remote) => {
                const keys = { shortcut: dialogFixture.shortcut.keys }
                return remote
                  .trigger(h.button, keys)
                  .children(
                    `${dialogFixture.shortcut.trigger} `,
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
