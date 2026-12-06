import { UiSchema, type View } from "effect/ui"
import { Html } from "effect/ui/html"
import { formatShortcut } from "@ui-sdk/core"
import type { MenuData, MenuDataItem } from "@ui-sdk/core/menu"
import { Dialog } from "@gaganref/ui-sdk-effect/dialog"
import { Menu, menuCheckable } from "@gaganref/ui-sdk-effect/menu"
import { contents } from "@gaganref/ui-sdk-effect/primitive"
import { Schema } from "effect"
import { mountEffect } from "../../effect/mount"
import { casesData } from "./data"

const MenuWithChecks = Menu.with(menuCheckable)

const FixtureModel = Schema.Struct({
  action: Schema.String,
  align: Schema.String,
  journal: Schema.Boolean,
  shortcuts: Schema.Boolean,
})

const FixtureMessage = UiSchema.TaggedEnum({
  Acted: { action: Schema.String },
  AlignedRight: {},
  AddedJournal: {},
  TurnedOffShortcuts: {},
})
type Msg = typeof FixtureMessage.Type
type H = Html.H<Msg>
type Parts = Parameters<
  NonNullable<Parameters<typeof MenuWithChecks>[1]["view"]>
>[0]

// A menu's trigger and its content, in its viewport when it has one.
function body(
  h: H,
  menu: Parts,
  trigger: View.Content<Msg, any>,
  items: View.Children<Msg>
) {
  const content = menu
    .content(h.div)
    .class("popup")
    .children(...items)
  return contents(h).children(
    trigger,
    menu.present("content")
      ? menu.present("viewport")
        ? menu.viewport(h.div).children(content)
        : content
      : null
  )
}

// The data's entries as parts, as the other adapters render a data menu by
// themselves. The menu runs the shortcuts from its `items`.
function entries(h: H, menu: Parts, items: MenuData): View.Children<Msg> {
  return items.map((entry, index) => {
    const one: MenuDataItem =
      typeof entry === "string" ? { value: entry, label: entry } : entry
    switch (one.type) {
      case undefined:
      case "item":
        return menu
          .item(h.div.key(one.value), {
            value: one.value,
            shortcut: one.shortcut,
            disabled: one.disabled,
            closeOnSelect: one.closeOnSelect,
          })
          .class("item")
          .children(
            one.label,
            one.shortcut
              ? menu
                  .shortcut(h.span)
                  .children(formatShortcut(one.shortcut, menu.state.apple))
              : null
          )
      case "separator":
        return menu
          .separator(h.div.key(`separator-${index}`))
          .class("separator")
      case "group": {
        const id = `group-${index}`
        return menu
          .group(h.div.key(id), { id })
          .children(
            one.label
              ? menu
                  .groupLabel(h.div, { id, group: id })
                  .class("label")
                  .children(one.label)
              : null,
            ...entries(h, menu, one.items)
          )
      }
      case "checkbox":
        return menu
          .checkboxItem(h.div.key(one.value), {
            value: one.value,
            checked: one.checked,
            defaultChecked: one.defaultChecked,
            closeOnSelect: one.closeOnSelect,
          })
          .class("item")
          .children(one.label)
      case "radio-group":
        return menu
          .radioGroup(h.div.key(one.name), {
            id: one.name,
            name: one.name,
            value: one.value,
            defaultValue: one.defaultValue,
          })
          .children(
            one.label
              ? menu
                  .groupLabel(h.div, { id: one.name, group: one.name })
                  .class("label")
                  .children(one.label)
              : null,
            ...one.items.map((radio) =>
              menu
                .radioItem(h.div.key(radio.value), {
                  value: radio.value,
                  group: one.name,
                  disabled: radio.disabled,
                })
                .class("item")
                .children(radio.label)
            )
          )
      case "submenu":
        return MenuWithChecks(h, {
          key: `submenu-${index}`,
          props: { parent: menu.api },
          view: (sub) =>
            body(
              h,
              sub,
              sub
                .trigger(h.div, { disabled: one.disabled })
                .class("item")
                .children(one.label),
              entries(h, sub, one.items)
            ),
        })
      default:
        return null
    }
  })
}

// The same edge cases, rendered from `items`.
function fixture() {
  return Html.component({
    name: "Fixture",
    model: FixtureModel,
    message: FixtureMessage,
  }).make({
    init: () => ({
      action: "",
      align: "left",
      journal: false,
      shortcuts: true,
    }),
    update: ($, message) =>
      FixtureMessage.match(message, {
        Acted: ({ action }) => $.evolve({ action }),
        AlignedRight: () => $.evolve({ align: "right" }),
        AddedJournal: () => $.evolve({ journal: true }),
        TurnedOffShortcuts: () => $.evolve({ shortcuts: false }),
      }),
    view: (h, model) => {
      const items = casesData({ align: model.align, journal: model.journal })
      return h.div.class("fixture").children(
        h.button("Before"),
        MenuWithChecks(h, {
          props: { items, itemShortcuts: model.shortcuts },
          onEmit: (event) =>
            event._tag === "Action"
              ? FixtureMessage.Acted({ action: event.args[0] })
              : undefined,
          view: (menu) =>
            body(
              h,
              menu,
              menu.trigger(h.button).children("Edit"),
              entries(h, menu, items)
            ),
        }),
        h.button
          .on("click", () => FixtureMessage.AlignedRight())
          .children("Align right"),
        h.button
          .on("click", () => FixtureMessage.AddedJournal())
          .children("Add journal"),
        h.button
          .on("click", () => FixtureMessage.TurnedOffShortcuts())
          .children("Turn off shortcuts"),
        h.button("After"),
        h.input.attr("aria-label", "Notes"),
        Dialog(h, {
          view: (dialog) => {
            const content = dialog
              .content(h.div)
              .class("dialog")
              .children(
                dialog.title(h.h2).class("title").children("Settings"),
                dialog.close(h.button).children("Close")
              )
            return contents(h).children(
              dialog.trigger(h.button).children("Open dialog"),
              dialog.present("content")
                ? dialog.present("viewport")
                  ? dialog.viewport(h.div).children(content)
                  : content
                : null
            )
          },
        }),
        h.output
          .attrs({ role: "status", "aria-label": "Last action" })
          .children(model.action)
      )
    },
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
