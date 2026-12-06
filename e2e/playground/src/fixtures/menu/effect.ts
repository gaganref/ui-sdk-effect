import { UiSchema, type View } from "effect/ui"
import { Html } from "effect/ui/html"
import { formatShortcut } from "@ui-sdk/core"
import { createMenuController, Menu, menuCheckable } from "@gaganref/ui-sdk-effect/menu"
import { contents } from "@gaganref/ui-sdk-effect/primitive"
import { Schema } from "effect"
import { menuFixture, type MenuFixtureItem } from "tests/fixtures/menu.ts"
import { menuOptions } from "tests/fixtures/page.ts"
import { mountEffect } from "../../effect/mount"

const MenuWithChecks = Menu.with(menuCheckable)

const FixtureMessage = UiSchema.TaggedEnum({
  Acted: { action: Schema.String },
})

type Parts = Parameters<
  NonNullable<Parameters<typeof MenuWithChecks>[1]["view"]>
>[0]
type H = Html.H<typeof FixtureMessage.Type>

// The menu's items, a submenu's inside its own `Menu`.
function items(
  h: H,
  menu: Parts,
  entries: MenuFixtureItem[]
): View.Children<typeof FixtureMessage.Type> {
  return entries.map((entry, index) => {
    switch (entry.type) {
      case "item":
        return menu
          .item(h.div.key(entry.value), {
            value: entry.value,
            shortcut: entry.shortcut,
            disabled: entry.disabled,
          })
          .class("item")
          .children(
            entry.label,
            entry.shortcut
              ? menu
                  .shortcut(h.span)
                  .children(formatShortcut(entry.shortcut, menu.state.apple))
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
            menu
              .groupLabel(h.div, { id, group: id })
              .class("label")
              .children(entry.label),
            ...items(h, menu, entry.items)
          )
      }
      case "checkbox":
        return menu
          .checkboxItem(h.div.key(entry.value), {
            value: entry.value,
            defaultChecked: entry.defaultChecked,
          })
          .class("item")
          .children(entry.label)
      case "radio-group": {
        const name = `radio-${index}`
        return menu
          .radioGroup(h.div.key(name), {
            id: name,
            name,
            defaultValue: entry.defaultValue,
          })
          .children(
            menu
              .groupLabel(h.div, { id: name, group: name })
              .class("label")
              .children(entry.label),
            ...entry.items.map((radio) =>
              menu
                .radioItem(h.div.key(radio.value), {
                  value: radio.value,
                  group: name,
                })
                .class("item")
                .children(radio.label)
            )
          )
      }
      case "submenu":
        return MenuWithChecks(h, {
          key: `submenu-${index}`,
          props: { parent: menu.api },
          view: (sub) =>
            contents(h).children(
              sub.trigger(h.div).class("item").children(entry.label),
              sub.present("content")
                ? sub
                    .content(h.div)
                    .class("popup")
                    .children(...items(h, sub, entry.items))
                : null
            ),
        })
    }
  })
}

// Everything read from the URL, and the controller, belong to one render.
function fixture() {
  const controller = createMenuController()
  const options = menuOptions()

  return Html.component({
    name: "Fixture",
    model: Schema.String,
    message: FixtureMessage,
  }).make({
    init: () => "",
    update: (_$, message) =>
      FixtureMessage.match(message, { Acted: ({ action }) => action }),
    view: (h, action) =>
      h.div.class("fixture").children(
        h.button("Before"),
        MenuWithChecks(h, {
          props: { ...options, controller },
          onEmit: (event) =>
            event._tag === "Action"
              ? FixtureMessage.Acted({ action: event.args[0] })
              : undefined,
          view: (menu) => {
            const content = menu
              .content(h.div)
              .class("popup")
              .children(...items(h, menu, menuFixture.items))
            return contents(h).children(
              menu.trigger(h.button).children(menuFixture.trigger),
              menu.present("content")
                ? menu.present("viewport")
                  ? menu.viewport(h.div).children(content)
                  : content
                : null
            )
          },
        }),
        h.button("After"),
        h.output
          .attrs({ role: "status", "aria-label": "Last action" })
          .children(action),
        h.button
          .on("click", () => {
            void controller.open({ focus: "first" })
            return undefined
          })
          .children("Open with controller")
      ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
