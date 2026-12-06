import { UiSchema, type View } from "effect/ui"
import { Html } from "effect/ui/html"
import { formatShortcut } from "@ui-sdk/core"
import { Menu, menuCheckable } from "@gaganref/ui-sdk-effect/menu"
import {
  createMenubarController,
  Menubar,
  type MenubarController,
} from "@gaganref/ui-sdk-effect/menubar"
import { contents } from "@gaganref/ui-sdk-effect/primitive"
import { Schema } from "effect"
import { menubarFixture as f, menubarOptions } from "tests/fixtures/menubar.ts"
import { mountEffect } from "../../effect/mount"

const MenuWithChecks = Menu.with(menuCheckable)

const FixtureMessage = UiSchema.TaggedEnum({
  Acted: { action: Schema.String },
})

type Msg = typeof FixtureMessage.Type
type H = Html.H<Msg>
type Parts = Parameters<
  NonNullable<Parameters<typeof MenuWithChecks>[1]["view"]>
>[0]
type Item = {
  value: string
  label: string
  shortcut?: string
  disabled?: boolean
}

const acted = (action: string) => FixtureMessage.Acted({ action })

// A menu's trigger and content, which render where the menu sits. The content
// is in its viewport when the menu has one.
function menuBody(
  h: H,
  menu: Parts,
  trigger: View.Input<Msg, unknown>,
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

// An item, with its shortcut's hint, which the other adapters' items render
// by themselves.
function item(h: H, menu: Parts, entry: Item) {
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
}

// Each menu joins the menubar through its `menubar` option, which the other
// adapters pass through context. A submenu is no item of the menubar.
function fixture(controller: MenubarController = createMenubarController()) {
  const options = menubarOptions()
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
        Menubar(h, {
          props: { ...options, controller },
          view: (bar) => {
            const menubar = () => bar.api
            const onAction = (event: {
              readonly _tag: string
              readonly args: readonly unknown[]
            }) =>
              event._tag === "Action"
                ? acted(event.args[0] as string)
                : undefined
            return bar
              .root(h.div)
              .class("menubar")
              .attr("aria-label", f.label)
              .children(
                MenuWithChecks(h, {
                  key: "file",
                  props: { menubar },
                  onEmit: onAction,
                  view: (menu) =>
                    menuBody(
                      h,
                      menu,
                      menu.trigger(h.button).children(f.file.trigger),
                      [
                        ...f.file.items.map((entry) => item(h, menu, entry)),
                        MenuWithChecks(h, {
                          key: "share",
                          props: { parent: menu.api },
                          view: (sub) =>
                            menuBody(
                              h,
                              sub,
                              sub
                                .trigger(h.div)
                                .class("item")
                                .children(f.file.share.trigger),
                              f.file.share.items.map((entry) =>
                                item(h, sub, entry)
                              )
                            ),
                        }),
                        menu
                          .separator(h.div.key("separator"))
                          .class("separator"),
                        item(h, menu, f.file.print),
                      ]
                    ),
                }),
                MenuWithChecks(h, {
                  key: "edit",
                  props: { menubar },
                  onEmit: onAction,
                  view: (menu) =>
                    menuBody(
                      h,
                      menu,
                      menu.trigger(h.button).children(f.edit.trigger),
                      f.edit.items.map((entry) => item(h, menu, entry))
                    ),
                }),
                MenuWithChecks(h, {
                  key: "view",
                  props: { menubar },
                  onEmit: (event) =>
                    event._tag === "CheckedChange"
                      ? acted(
                          `${event.args[1].value}: ${event.args[0] ? "on" : "off"}`
                        )
                      : undefined,
                  view: (menu) =>
                    menuBody(
                      h,
                      menu,
                      menu
                        .trigger(h.button, { shortcut: f.view.shortcut })
                        .children(f.view.trigger),
                      f.view.checkboxes.map((entry) =>
                        menu
                          .checkboxItem(h.div.key(entry.value), {
                            value: entry.value,
                            defaultChecked:
                              "defaultChecked" in entry
                                ? entry.defaultChecked
                                : undefined,
                          })
                          .class("item")
                          .children(entry.label)
                      )
                    ),
                }),
                MenuWithChecks(h, {
                  key: "profiles",
                  props: { menubar },
                  onEmit: (event) =>
                    event._tag === "ValueChange"
                      ? acted(`profile: ${event.args[0]}`)
                      : undefined,
                  view: (menu) => {
                    const name = "profiles"
                    return menuBody(
                      h,
                      menu,
                      menu.trigger(h.button).children(f.profiles.trigger),
                      [
                        menu
                          .radioGroup(h.div.key(name), {
                            id: name,
                            name,
                            defaultValue: f.profiles.defaultValue,
                          })
                          .children(
                            ...f.profiles.items.map((entry) =>
                              menu
                                .radioItem(h.div.key(entry.value), {
                                  value: entry.value,
                                  group: name,
                                })
                                .class("item")
                                .children(entry.label)
                            )
                          ),
                      ]
                    )
                  },
                }),
                MenuWithChecks(h, {
                  key: "help",
                  props: { menubar },
                  onEmit: onAction,
                  view: (menu) =>
                    menuBody(
                      h,
                      menu,
                      menu
                        .trigger(h.button, { disabled: true })
                        .children(f.help.trigger),
                      f.help.items.map((entry) => item(h, menu, entry))
                    ),
                })
              )
          },
        }),
        h.button("After"),
        h.output
          .attrs({ role: "status", "aria-label": "Last action" })
          .children(action)
      ),
  })
}

function mount(root: HTMLElement) {
  const controller = createMenubarController()
  ;(window as unknown as { __menubar: typeof controller }).__menubar =
    controller
  return mountEffect(fixture(controller), root)
}

export { fixture, mount }
