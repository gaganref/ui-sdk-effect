import { Subscription, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { fileKey } from "@ui-sdk/core/renderer"
import { Field } from "@gaganref/ui-sdk-effect/field"
import {
  FileInput,
  type FileInputValueChangeDetails,
  type FileRejection,
} from "@gaganref/ui-sdk-effect/file-input"
import { Schema, SchemaTransformation } from "effect"
import {
  describeChange,
  fileInputFixture as f,
  fileInputOptions,
  serializeFiles,
} from "tests/fixtures/file-input.ts"
import { mountEffect } from "../../effect/mount"

// Files live in the page only.
const File_ = Schema.declare(
  (value): value is File =>
    typeof File !== "undefined" && value instanceof File,
  { identifier: "Fixture.File" }
)
const Files = Schema.Array(File_)

// The server's page state holds `null`, and the page starts with no files.
const AttachedFiles = Schema.Null.pipe(
  Schema.decodeTo(
    Files,
    SchemaTransformation.transform({
      decode: (): readonly File[] => [],
      encode: () => null,
    })
  )
)

const FixtureModel = Schema.Struct({
  action: Schema.String,
  count: Schema.Number,
  submitted: Schema.String,
  attachments: AttachedFiles,
})

const FixtureMessage = UiSchema.TaggedEnum({
  Changed: { action: Schema.String },
  Counted: { action: Schema.String },
  Attached: { files: Files },
  Submitted: { value: Schema.String },
})
type FixtureMessage = typeof FixtureMessage.Type

function fixture() {
  const options = fileInputOptions()
  // A canceled change emits no event, but its action still shows, so the
  // callbacks send their messages through a subscription of their own.
  const listeners = new Set<(message: FixtureMessage) => void>()
  const send = (message: FixtureMessage) =>
    listeners.forEach((listener) => listener(message))
  // A change counts as an action, and shows its rejections too. Rejections
  // without a change only show. Both callbacks run in the same task.
  let changed = false
  const callbacks = (kind: string) => ({
    onValueChange: (value: File[], details: FileInputValueChangeDetails) => {
      if (options.cancel) {
        details.cancel()
      }
      changed = true
      queueMicrotask(() => (changed = false))
      send(FixtureMessage.Counted({ action: describeChange(kind, details) }))
      const ignored =
        options.ignoreRemovals && details.reason === "remove-press"
      if (kind === "attachments" && !details.canceled && !ignored) {
        send(FixtureMessage.Attached({ files: value }))
      }
    },
    onReject: (rejected: FileRejection[], details: { reason: string }) => {
      if (!changed) {
        send(
          FixtureMessage.Changed({
            action: describeChange(kind, { ...details, rejected }),
          })
        )
      }
    },
  })

  return Html.component({
    name: "Fixture",
    model: FixtureModel,
    message: FixtureMessage,
  }).make({
    init: () => ({ action: "", count: 0, submitted: "", attachments: [] }),
    update: ($, message) =>
      FixtureMessage.match(message, {
        Changed: ({ action }) => $.evolve({ action }),
        Counted: ({ action }) => $.evolve({ action, count: $.model.count + 1 }),
        Attached: ({ files }) => $.evolve({ attachments: files }),
        Submitted: ({ value }) => $.evolve({ submitted: value }),
      }),
    subscriptions: () => [
      Subscription.direct<null, FixtureMessage>(
        "callbacks",
        undefined,
        null,
        (_context, { emit }) => {
          const listener = (message: FixtureMessage) => emit(message)
          listeners.add(listener)
          return () => listeners.delete(listener)
        }
      ),
    ],
    view: (h, model) =>
      h.div.class("fixture").children(
        h.button("Before"),
        h.form
          .class("form")
          .attrs({ id: f.formId, "aria-label": f.formLabel })
          .on("submit", (_payload) => {
            // The payload leaves files out, and the status names them.
            const form = document.getElementById(f.formId) as HTMLFormElement
            return FixtureMessage.Submitted({ value: serializeFiles(form) })
          })
          .children(
            // The field finds the trigger itself, since no part ties it to
            // the field.
            Field(h, {
              key: "field-1",
              view: (field) =>
                field.root(h.div).children(
                  field.label(h.label).children(f.field.label),
                  FileInput(h, {
                    key: "file-input-1",
                    props: {
                      name: options.name,
                      accept: f.attachments.accept,
                      multiple: options.multiple,
                      maxFiles: options.maxFiles,
                      maxSize: f.attachments.maxSize,
                      minSize: f.attachments.minSize,
                      required: options.required,
                      disabled: options.disabled,
                      ...(options.controlled && {
                        value: model.attachments as File[],
                      }),
                      ...callbacks("attachments"),
                    },
                    view: (input) =>
                      input
                        .root(h.div)
                        .class("file-input")
                        .children(
                          input
                            .dropzone(h.div, {
                              pasteTarget: `textarea[name="${f.note.name}"]`,
                            })
                            .class("zone")
                            .attrs({
                              role: "group",
                              "aria-label": f.zone.label,
                            })
                            .children(
                              h.p.children(
                                input.stateOf("dropzone").dragging
                                  ? f.zone.dragging
                                  : f.zone.text
                              ),
                              input.trigger(h.button).children(f.trigger.label)
                            ),
                          input
                            .list(h.div)
                            .attr("aria-label", f.list.label)
                            .class("file-list")
                            .children(
                              ...input.stateOf("list").value.map((file) => {
                                const item = { file, value: fileKey(file) }
                                return input
                                  .item(h.div.key(item.value), item)
                                  .class("file-item")
                                  .children(
                                    h.span.children(file.name),
                                    input
                                      .itemRemove(h.button, item)
                                      .children("×")
                                  )
                              })
                            ),
                          input.input(h.input)
                        ),
                  }),
                  field.description(h.p).children(f.field.description),
                  field.present("error", {
                    match: "valueMissing",
                    value: "missing",
                  })
                    ? field
                        .error(h.div, {
                          match: "valueMissing",
                          value: "missing",
                        })
                        .class("field-error")
                        .children(f.field.error)
                    : null
                ),
            }),
            h.label.children(
              f.note.label,
              h.textarea.attr("name", f.note.name)
            ),
            h.div
              .class("row")
              .children(
                h.button.attr("type", "submit").children("Send"),
                h.button.attr("type", "reset").children("Reset")
              )
          ),
        FileInput(h, {
          key: "file-input-2",
          props: {
            accept: f.avatar.accept,
            capture: f.avatar.capture,
            ...callbacks("avatar"),
          },
          view: (input) =>
            input
              .root(h.div)
              .children(
                input.trigger(h.button).children(f.avatar.label),
                input.input(h.input)
              ),
        }),
        FileInput(h, {
          key: "file-input-3",
          props: { directory: true, ...callbacks("folder") },
          view: (input) =>
            input
              .root(h.div)
              .children(
                input.trigger(h.button).children(f.folder.label),
                input.input(h.input)
              ),
        }),
        options.page
          ? FileInput(h, {
              key: "file-input-4",
              props: { multiple: true, ...callbacks("page") },
              view: (input) =>
                input
                  .root(h.div)
                  .children(
                    input
                      .dropzone(h.div, { target: "document" })
                      .class("page-zone")
                      .attrs({ role: "group", "aria-label": f.page.label })
                      .children(f.page.text),
                    input.input(h.input)
                  ),
            })
          : null,
        h.button("After"),
        h.output
          .attrs({ role: "status", "aria-label": "Last action" })
          .children(model.action),
        h.output
          .attrs({ role: "status", "aria-label": "Actions" })
          .children(String(model.count)),
        h.output
          .attrs({ role: "status", "aria-label": "Submitted" })
          .children(model.submitted)
      ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
