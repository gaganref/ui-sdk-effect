import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import {
  createResizableController,
  Resizable,
  type ResizableLayoutChangeDetails,
} from "@gaganref/ui-sdk-effect/resizable"
import { Schema } from "effect"
import {
  formatLayout,
  resizableFixture as f,
  resizableOptions,
} from "tests/fixtures/resizable.ts"
import { mountEffect } from "../../effect/mount"

const { sidebar, main, preview } = f.editor.panels
const { code, terminal } = f.main.panels

const FixtureModel = Schema.Struct({
  action: Schema.String,
  committed: Schema.Array(Schema.String),
  layout: Schema.Array(Schema.Number),
})

const FixtureMessage = UiSchema.TaggedEnum({
  Changed: {
    group: Schema.String,
    layout: Schema.Array(Schema.Number),
    reason: Schema.String,
  },
  Committed: {
    group: Schema.String,
    layout: Schema.Array(Schema.Number),
    reason: Schema.String,
  },
})

type Msg = typeof FixtureMessage.Type

// A group's change and commit, as the fixture's messages. A change the
// editor's callback canceled is never emitted.
const reportOf =
  (group: string) =>
  (event: {
    readonly _tag: string
    readonly args: readonly unknown[]
  }): Msg | undefined => {
    const [layout, details] = event.args as [number[], { reason: string }]
    switch (event._tag) {
      case "LayoutChange":
        return FixtureMessage.Changed({ group, layout, reason: details.reason })
      case "LayoutCommit":
        return FixtureMessage.Committed({
          group,
          layout,
          reason: details.reason,
        })
      default:
        return undefined
    }
  }

// Handles take an id of their own, as the other adapters make one for each
// part, since handles without one would share it.
function fixture() {
  const options = resizableOptions()
  const controller = createResizableController()
  // Runs before the change, so it can cancel it.
  const onLayoutChange = (
    _next: number[],
    details: ResizableLayoutChangeDetails
  ) => {
    if (options.cancel) {
      details.cancel()
    }
  }
  return Html.component({
    name: "Fixture",
    model: FixtureModel,
    message: FixtureMessage,
  }).make({
    init: () => ({ action: "", committed: [], layout: [25, 50, 25] }),
    update: ($, message) =>
      FixtureMessage.match(message, {
        Changed: ({ group, layout, reason }) =>
          $.evolve({
            action: formatLayout(group, [...layout], reason),
            ...(group === f.editor.id &&
              options.controlled &&
              !options.ignore && { layout }),
          }),
        Committed: ({ group, layout, reason }) =>
          $.evolve({
            committed: [
              ...$.model.committed,
              formatLayout(group, [...layout], reason),
            ],
          }),
      }),
    view: (h, model) =>
      h.div.class("fixture").children(
        h.button("Before"),
        Resizable(h, {
          props: {
            orientation: options.orientation,
            disabled: options.disabled,
            step: options.step,
            largeStep: options.largeStep,
            autoSaveId: options.autoSaveId,
            defaultLayout: options.defaultLayout,
            controller,
            ...(options.controlled && { layout: [...model.layout] }),
            onLayoutChange,
          },
          onEmit: reportOf(f.editor.id),
          view: (editor) =>
            editor
              .root(h.div)
              .class("resizable")
              .children(
                editor
                  .panel(h.div.key(sidebar.id), {
                    id: sidebar.id,
                    defaultSize: sidebar.defaultSize,
                    minSize: sidebar.minSize,
                    maxSize: sidebar.maxSize,
                    collapsible: sidebar.collapsible,
                  })
                  .class("resizable-panel")
                  .attrs({ role: "group", "aria-label": sidebar.label })
                  .children(h.button("Sidebar action")),
                editor
                  .handle(h.div.key("handle-sidebar"), {
                    id: h.id("handle", "sidebar"),
                    disabled: options.locked,
                  })
                  .class("resizable-handle")
                  .attr("aria-label", f.editor.handles[0]),
                editor
                  .panel(h.div.key(main.id), {
                    id: main.id,
                    minSize: main.minSize,
                  })
                  .class("resizable-panel")
                  .attrs({ role: "group", "aria-label": main.label })
                  .children(
                    Resizable(h, {
                      props: { orientation: "vertical" },
                      onEmit: reportOf(f.main.id),
                      view: (area) =>
                        area
                          .root(h.div)
                          .class("resizable-nested")
                          .children(
                            area
                              .panel(h.div.key(code.id), {
                                id: code.id,
                                defaultSize: code.defaultSize,
                                minSize: code.minSize,
                              })
                              .class("resizable-panel")
                              .attrs({
                                role: "group",
                                "aria-label": code.label,
                              }),
                            area
                              .handle(h.div.key("handle-terminal"), {
                                id: h.id("handle", "terminal"),
                              })
                              .class("resizable-handle")
                              .attr("aria-label", f.main.handle),
                            area
                              .panel(h.div.key(terminal.id), {
                                id: terminal.id,
                                minSize: terminal.minSize,
                                collapsible: terminal.collapsible,
                              })
                              .class("resizable-panel")
                              .attrs({
                                role: "group",
                                "aria-label": terminal.label,
                              })
                          ),
                    })
                  ),
                editor
                  .handle(h.div.key("handle-preview"), {
                    id: h.id("handle", "preview"),
                  })
                  .class("resizable-handle")
                  .attr("aria-label", f.editor.handles[1]),
                editor
                  .panel(h.div.key(preview.id), {
                    id: preview.id,
                    defaultSize: preview.defaultSize,
                    minSize: preview.minSize,
                  })
                  .class("resizable-panel")
                  .attrs({ role: "group", "aria-label": preview.label })
              ),
        }),
        h.div.class("row").children(
          h.button
            .on("click", () => {
              controller.collapse(sidebar.id)
              return undefined
            })
            .children(f.buttons.collapse),
          h.button
            .on("click", () => {
              controller.expand(sidebar.id)
              return undefined
            })
            .children(f.buttons.expand),
          h.button
            .on("click", () => {
              controller.resize(preview.id, f.previewSize)
              return undefined
            })
            .children(f.buttons.resize)
        ),
        h.button("After"),
        h.output
          .attrs({ role: "status", "aria-label": "Last action" })
          .children(model.action),
        h.output
          .attrs({ role: "status", "aria-label": "Committed" })
          .children(model.committed.join(" "))
      ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
