import { UiSchema, type View } from "effect/ui"
import { Html } from "effect/ui/html"
import { Menu } from "@gaganref/ui-sdk-effect/menu"
import { NumberInput } from "@gaganref/ui-sdk-effect/number-input"
import { contents } from "@gaganref/ui-sdk-effect/primitive"
import { Toggle, ToggleGroup } from "@gaganref/ui-sdk-effect/toggle"
import { createToolbarController, Toolbar } from "@gaganref/ui-sdk-effect/toolbar"
import { Schema } from "effect"
import {
  toolbarFixture as f,
  toolbarLocked,
  toolbarOptions,
} from "tests/fixtures/toolbar.ts"
import { mountEffect } from "../../effect/mount"

const FixtureModel = Schema.Struct({
  action: Schema.String,
  locked: Schema.Boolean,
})

const FixtureMessage = UiSchema.TaggedEnum({
  Acted: { action: Schema.String },
  Unlocked: {},
})

type Msg = typeof FixtureMessage.Type
type H = Html.H<Msg>
type Parts = Parameters<NonNullable<Parameters<typeof Toolbar>[1]["view"]>>[0]
type Group = typeof f.style

// A toggle group that joins the toolbar. The other adapters pass the toolbar
// and group through context; here they're options, so the toolbar's arrow keys
// reach it, disabled while a toolbar group around it is.
function group(
  h: H,
  toolbar: Parts,
  { label, defaultValue, items }: Group,
  multiple: boolean,
  groupDisabled: boolean
) {
  const scope = () => toolbar.api.internal.scopeIn(groupDisabled)
  return ToggleGroup(h, {
    key: label,
    props: { multiple, defaultValue, toolbar: scope },
    onEmit: (event) =>
      event._tag === "ValueChange"
        ? FixtureMessage.Acted({
            action: `${label}: ${event.args[0].join(", ") || "none"}`,
          })
        : undefined,
    view: (toggles) =>
      toggles
        .group(h.div)
        .class("toggle-group")
        .attr("aria-label", label)
        .children(
          ...items.map((item: Group["items"][number]) =>
            Toggle(h, {
              key: item.value,
              props: {
                value: item.value,
                disabled: "disabled" in item && item.disabled,
                group: () => toggles.api,
                toolbar: scope,
              },
              view: (toggle) =>
                toggle.root(h.button).class("toggle").children(item.label),
            })
          )
        ),
  })
}

// Font and Font size take a toolbar part and their own component's part on
// one element. With ?rendered-toggle, Spellcheck is a toggle that joins the
// toolbar, as it does without it.
function fixture() {
  const controller = createToolbarController()
  const options = toolbarOptions()
  const lockable = toolbarLocked()
  return Html.component({
    name: "Fixture",
    model: FixtureModel,
    message: FixtureMessage,
  }).make({
    init: () => ({ action: "", locked: lockable }),
    update: ($, message) =>
      FixtureMessage.match(message, {
        Acted: ({ action }) => $.evolve({ action }),
        Unlocked: () => $.evolve({ locked: false }),
      }),
    view: (h, model) => {
      const locked = lockable && model.locked
      return h.div.class("fixture").children(
        h.button("Before"),
        Toolbar(h, {
          props: { ...options, controller },
          view: (toolbar) => {
            // Each item takes an id of its own, as the other adapters make
            // one for each part, since parts without one would share it.
            const id = (key: string) => h.id("toolbar-item", key)
            // Wraps an item in a disabled group while locked, for ?locked.
            const lock = (label: string, item: View.Input<Msg, unknown>) =>
              lockable
                ? toolbar
                    .group(h.div.key(label), {
                      id: id(label),
                      disabled: locked,
                    })
                    .attr("aria-label", label)
                    .children(item)
                : item
            return toolbar
              .root(h.div)
              .class("toolbar")
              .attr("aria-label", f.label)
              .children(
                lock("Locked style", group(h, toolbar, f.style, true, locked)),
                toolbar.separator(h.div.key("separator-1")),
                group(h, toolbar, f.alignment, false, false),
                toolbar.separator(h.div.key("separator-2")),
                Menu(h, {
                  key: "font",
                  onEmit: (event) =>
                    event._tag === "Action"
                      ? FixtureMessage.Acted({
                          action: `font: ${String(event.args[0])}`,
                        })
                      : undefined,
                  view: (menu) =>
                    contents(h).children(
                      menu
                        .trigger(toolbar.button(h.button, { id: id("font") }))
                        .children(f.font.trigger),
                      menu.present("content")
                        ? menu
                            .content(h.div)
                            .class("popup")
                            .children(
                              ...f.font.items.map((item) =>
                                menu
                                  .item(h.div.key(item), { value: item })
                                  .class("item")
                                  .children(item)
                              )
                            )
                        : null
                    ),
                }),
                NumberInput(h, {
                  key: "size",
                  props: { defaultValue: f.size.defaultValue },
                  onEmit: (event) =>
                    event._tag === "ValueChange"
                      ? FixtureMessage.Acted({
                          action: `size: ${String(event.args[0])}`,
                        })
                      : undefined,
                  view: (size) =>
                    size
                      .control(toolbar.input(h.input, { id: id("size") }))
                      .attr("aria-label", f.size.label),
                }),
                toolbar
                  .input(h.input.key("comment"), { id: id("comment") })
                  .attrs({
                    "aria-label": f.comment.label,
                    value: f.comment.defaultValue,
                  }),
                toolbar
                  .group(h.div.key("history"), {
                    id: id("history"),
                    disabled: locked,
                  })
                  .class("toolbar-group")
                  .attr("aria-label", f.history.label)
                  .children(
                    ...f.history.items.map((item) =>
                      toolbar
                        .button(h.button.key(item.label), {
                          id: id(item.label),
                          disabled: "disabled" in item && item.disabled,
                          groupDisabled: locked,
                        })
                        .on("click", () =>
                          FixtureMessage.Acted({
                            action: item.label.toLowerCase(),
                          })
                        )
                        .children(item.label)
                    )
                  ),
                lock(
                  "Locked proofing",
                  Toggle(h, {
                    key: "spellcheck",
                    props: {
                      toolbar: () => toolbar.api.internal.scopeIn(locked),
                    },
                    onEmit: (event) =>
                      event._tag === "PressedChange"
                        ? FixtureMessage.Acted({
                            action: `spellcheck: ${event.args[0] ? "on" : "off"}`,
                          })
                        : undefined,
                    view: (toggle) =>
                      toggle
                        .root(h.button)
                        .class("toggle")
                        .children(f.spellcheck.label),
                  })
                ),
                lock(
                  "Locked help",
                  toolbar
                    .link(h.a.key("help"), {
                      id: id("help"),
                      groupDisabled: locked,
                    })
                    .attr("href", f.help.href)
                    .children(f.help.label)
                )
              )
          },
        }),
        h.button("After"),
        h.output
          .attrs({ role: "status", "aria-label": "Last action" })
          .children(model.action),
        h.button
          .on("click", () => {
            controller.focus()
            return undefined
          })
          .children("Focus toolbar"),
        h.button.on("click", () => FixtureMessage.Unlocked()).children("Unlock")
      )
    },
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
