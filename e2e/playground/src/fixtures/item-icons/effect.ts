import { Component, Mount, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Autocomplete } from "@gaganref/ui-sdk-effect/autocomplete"
import { Combobox, comboboxItemIcons } from "@gaganref/ui-sdk-effect/combobox"
import { Command } from "@gaganref/ui-sdk-effect/command"
import { Menu, menuItemIcons } from "@gaganref/ui-sdk-effect/menu"
import { NavigationMenu } from "@gaganref/ui-sdk-effect/navigation-menu"
import { contents } from "@gaganref/ui-sdk-effect/primitive"
import { Select, selectItemIcons } from "@gaganref/ui-sdk-effect/select"
import { Tabs } from "@gaganref/ui-sdk-effect/tabs"
import { Toggle, ToggleGroup } from "@gaganref/ui-sdk-effect/toggle"
import { Effect, Schema, Stream } from "effect"
import {
  icons,
  iconsFixture as f,
  iconsOptions,
  type IconName,
} from "tests/fixtures/item-icons.ts"
import { mountEffect } from "../../effect/mount"

const ComboboxWithIcons = Combobox.with(comboboxItemIcons)

const MenuWithIcons = Menu.with(menuItemIcons)

const SelectWithIcons = Select.with(selectItemIcons)

type Entry = {
  value: string
  label?: string
  icon?: IconName
  emoji?: string
  mirror?: boolean
}

// Effect UI's SVG vocabulary has no `<title>`, which the other adapters put
// first in each icon, so this mount writes it. The server can't, so it comes
// once the page runs, after hydration has adopted the server's markup.
const SvgTitle = Mount.make(
  "SvgTitle",
  {
    args: { title: Schema.String },
    paint: (svg: SVGSVGElement, { title }) => titled(svg, title),
  },
  (svg: SVGSVGElement, _args, changes) =>
    Effect.yieldNow.pipe(
      Effect.andThen(
        Stream.runForEach(changes, ({ title }) =>
          Effect.sync(() => titled(svg, title))
        )
      ),
      Effect.as(Component.noop)
    )
)

function titled(svg: SVGSVGElement, title: string) {
  let node = svg.firstElementChild
  if (node?.localName !== "title") {
    node = document.createElementNS("http://www.w3.org/2000/svg", "title")
    svg.prepend(node)
  }
  node.textContent = title
}

const FixtureMessage = UiSchema.TaggedEnum({
  Acted: { action: Schema.String },
})

// An icon's id only tells icons apart, and the other adapters generate one
// per icon, so each takes its item's value here.
const iconOf = (entry: Entry, item = entry.value) => ({
  id: `${item}-icon`,
  item,
  mirror: entry.mirror,
})

// The labels the other adapters learn from the items among their children,
// so a selected value shows its label before its list ever mounts.
const finder =
  (entries: ReadonlyArray<Entry>, keyOf: (value: unknown) => string) =>
  (keys: ReadonlySet<string>) =>
    entries
      .filter((entry) => keys.has(keyOf(entry.value)))
      .map((entry) => ({ value: entry.value, label: entry.label ?? "" }))

function fixture() {
  const { unnamed, select, combobox } = iconsOptions()
  return Html.component({
    name: "Fixture",
    model: Schema.String,
    message: FixtureMessage,
  }).make({
    init: () => "",
    update: (_$, message) =>
      FixtureMessage.match(message, {
        Acted: ({ action }) => action,
      }),
    view: (h, action) => {
      const svg = (name: IconName) =>
        h.svg
          .attrs({
            viewBox: "0 0 16 16",
            width: "16",
            height: "16",
            fill: "none",
            stroke: "currentColor",
          })
          .onMount(SvgTitle({ title: icons[name].title }))
          .children(h.path.attr("d", icons[name].path))
      // What an entry's icon part holds: its SVG or its emoji.
      const glyph = (entry: Entry) =>
        entry.icon ? svg(entry.icon) : (entry.emoji ?? null)
      const hasIcon = (entry: Entry) => !!(entry.icon || entry.emoji)

      // An item's text, with the part of it a search matched marked.
      const marked = (
        segments: ReadonlyArray<{ text: string; match: boolean }>
      ) =>
        segments.map(({ text, match }, index) =>
          match ? h.mark.key(String(index)).children(text) : text
        )

      const menu = MenuWithIcons(h, {
        onEmit: (event) =>
          event._tag === "Action"
            ? FixtureMessage.Acted({ action: `menu:${event.args[0]}` })
            : undefined,
        view: (menu) => {
          const content = menu
            .content(h.div)
            .class("popup")
            .children(
              ...f.menu.items.map((item) =>
                menu
                  .item(h.div.key(item.value), { value: item.value })
                  .children(
                    hasIcon(item)
                      ? menu
                          .itemIcon(h.span, iconOf(item))
                          .children(glyph(item))
                      : null,
                    item.label
                  )
              ),
              menu
                .item(h.div.key(f.menu.iconOnly.value), {
                  value: f.menu.iconOnly.value,
                })
                .attr("aria-label", f.menu.iconOnly.label)
                .children(
                  menu
                    .itemIcon(h.span, iconOf(f.menu.iconOnly))
                    .children(glyph(f.menu.iconOnly))
                ),
              unnamed
                ? menu
                    .item(h.div.key(f.unnamed.value), {
                      value: f.unnamed.value,
                    })
                    .children(
                      menu
                        .itemIcon(h.span, iconOf(f.unnamed))
                        .children(svg(f.unnamed.icon))
                    )
                : null
            )
          return contents(h).children(
            menu.trigger(h.button).class("trigger").children(f.menu.trigger),
            menu.present("content")
              ? menu.present("viewport")
                ? menu.viewport(h.div).children(content)
                : content
              : null
          )
        },
      })

      const selectPart = SelectWithIcons(h, {
        props: {
          placeholder: f.select.placeholder,
          defaultValue: select,
        },
        onEmit: (event) =>
          event._tag === "ValueChange"
            ? FixtureMessage.Acted({ action: `select:${event.args[0]}` })
            : undefined,
        view: (select) => {
          select.api.internal.learnLabels(
            finder(f.select.items, select.api.internal.keyOf)
          )
          const value = select.stateOf("value")
          const content = select
            .content(h.div)
            .class("popup list-popup")
            .children(
              ...f.select.items.map((item) =>
                select
                  .item(h.div.key(item.value), { value: item.value })
                  .class("item")
                  .children(
                    hasIcon(item)
                      ? select
                          .itemIcon(h.span, iconOf(item))
                          .children(glyph(item))
                      : null,
                    item.label
                  )
              )
            )
          return contents(h).children(
            select.label(h.div).class("label").children(f.select.label),
            select
              .trigger(h.button)
              .class("trigger")
              .children(
                select.present("value-icon")
                  ? select.valueIcon(h.span).class("value-icon")
                  : null,
                select
                  .value(h.span)
                  .class("value")
                  .children(
                    value.placeholder
                      ? (select.state.placeholder ?? null)
                      : value.label
                  )
              ),
            select.present("content")
              ? select.present("viewport")
                ? select.viewport(h.div).children(content)
                : content
              : null,
            select.formInput(h.textarea)
          )
        },
      })

      const comboboxPart = ComboboxWithIcons(h, {
        props: { defaultValue: combobox },
        onEmit: (event) =>
          event._tag === "ValueChange"
            ? FixtureMessage.Acted({ action: `combobox:${event.args[0]}` })
            : undefined,
        view: (box) => {
          const keyOf = box.api.internal.keyOf
          box.api.internal.learnLabels(finder(f.combobox.items, keyOf))
          // While the popup presents as a sheet, the input renders in its header.
          const sheet = box.present("header")
          const input = box.input(h.input).class("input")
          const content = box.present("content")
            ? box
                .content(h.div)
                .class("popup list-popup")
                .children(
                  sheet
                    ? box.header(h.div.key("header")).children(input)
                    : null,
                  box.list(h.div).children(
                    ...f.combobox.items.map((item) => {
                      const key = keyOf(item.value)
                      const text = { id: key, text: item.label }
                      return box
                        .item(h.div.key(key), { value: item.value })
                        .class("item")
                        .children(
                          hasIcon(item)
                            ? box
                                .itemIcon(h.span, iconOf(item))
                                .children(glyph(item))
                            : null,
                          box
                            .itemText(h.span, text)
                            .children(
                              ...marked(box.stateOf("item-text", text).segments)
                            )
                        )
                    })
                  )
                )
            : null
          return contents(h).children(
            box.label(h.label).class("label").children(f.combobox.label),
            box.present("value-icon")
              ? box.valueIcon(h.span).class("value-icon")
              : null,
            sheet ? null : input,
            content && box.present("viewport")
              ? box.viewport(h.div).children(content)
              : content,
            box.formInput(h.textarea)
          )
        },
      })

      const autocomplete = Autocomplete(h, {
        view: (ac) => {
          const sheet = ac.present("header")
          const input = ac.input(h.input).class("input")
          const content = ac.present("content")
            ? ac
                .content(h.div)
                .class("popup list-popup")
                .children(
                  sheet ? ac.header(h.div.key("header")).children(input) : null,
                  ac
                    .empty(h.div)
                    .class("empty")
                    .children(ac.stateOf("empty").empty ? "No results" : null),
                  ac.list(h.div).children(
                    ...f.autocomplete.items.map((item) => {
                      const text = { id: item.label, text: item.label }
                      return ac
                        .item(h.div.key(item.value), { value: item.label })
                        .class("item")
                        .children(
                          ac
                            .itemIcon(h.span, iconOf(item, item.label))
                            .children(glyph(item)),
                          ac
                            .itemText(h.span, text)
                            .children(
                              ...marked(ac.stateOf("item-text", text).segments)
                            )
                        )
                    })
                  )
                )
            : null
          return contents(h).children(
            ac.label(h.label).class("label").children(f.autocomplete.label),
            sheet ? null : input,
            content && ac.present("viewport")
              ? ac.viewport(h.div).children(content)
              : content
          )
        },
      })

      const command = Command(h, {
        onEmit: (event) =>
          event._tag === "Action"
            ? FixtureMessage.Acted({ action: `command:${event.args[0]}` })
            : undefined,
        view: (command) =>
          command
            .root(h.div)
            .class("command")
            .children(
              command
                .input(h.input)
                .class("input")
                .attr("aria-label", f.command.label),
              command
                .empty(h.div)
                .class("empty")
                .children(command.stateOf("empty").empty ? "No results" : null),
              command
                .list(h.div)
                .class("command-list")
                .children(
                  ...f.command.items.map((item) => {
                    const text = { id: item.value, text: item.label }
                    return command
                      .item(h.div.key(item.value), { value: item.value })
                      .class("item")
                      .children(
                        hasIcon(item)
                          ? command
                              .itemIcon(h.span, iconOf(item))
                              .children(glyph(item))
                          : null,
                        command
                          .itemText(h.span, text)
                          .children(
                            ...marked(
                              command.stateOf("item-text", text).segments
                            )
                          )
                      )
                  })
                )
            ),
      })

      const tabs = Tabs(h, {
        view: (tabs) => {
          const tab = (entry: Entry, named?: string) => {
            const root = tabs
              .tab(h.button.key(entry.value), { value: entry.value })
              .class("tab")
            return (named ? root.attr("aria-label", named) : root).children(
              tabs.tabIcon(h.span, iconOf(entry)).children(glyph(entry)),
              named ? null : (entry.label ?? null)
            )
          }
          return tabs
            .root(h.div)
            .class("tabs")
            .children(
              tabs
                .list(h.div)
                .class("tablist")
                .attr("aria-label", f.tabs.label)
                .children(
                  ...f.tabs.tabs.map((entry) => tab(entry)),
                  tab(f.tabs.iconOnly, f.tabs.iconOnly.label)
                )
            )
        },
      })

      const toggles = ToggleGroup(h, {
        view: (group) => {
          const toggle = (entry: Entry, named?: string) =>
            Toggle(h, {
              key: entry.value,
              props: { group: () => group.api, value: entry.value },
              view: (toggle) => {
                const root = toggle.root(h.button).class("toggle")
                return (named ? root.attr("aria-label", named) : root).children(
                  toggle.icon(h.span, iconOf(entry)).children(glyph(entry)),
                  named ? null : (entry.label ?? null)
                )
              },
            })
          return group
            .group(h.div)
            .class("toggle-group")
            .attr("aria-label", f.toggles.label)
            .children(
              toggle(f.toggles.bold),
              toggle(f.toggles.iconOnly, f.toggles.iconOnly.label)
            )
        },
      })

      const navigation = NavigationMenu(h, {
        view: (nav) =>
          nav
            .root(h.nav)
            .attr("aria-label", f.navigation.label)
            .class("nav-menu")
            .children(
              nav
                .list(h.ul)
                .class("nav-list")
                .children(
                  ...f.navigation.links.map((link) =>
                    nav
                      .item(h.li.key(link.value), { value: link.value })
                      .children(
                        // A link's only key is an id the other adapters
                        // generate per link, so its value tells them apart.
                        nav
                          .link(h.a, { id: link.value })
                          .attr("href", `#${link.value}`)
                          .class("nav-link")
                          .children(
                            nav
                              .linkIcon(h.span, iconOf(link))
                              .children(glyph(link)),
                            link.label
                          )
                      )
                  )
                )
            ),
      })

      return h.div
        .class("fixture icons-fixture")
        .children(
          h.button("Before"),
          menu,
          selectPart,
          comboboxPart,
          autocomplete,
          command,
          tabs,
          toggles,
          navigation,
          h.button("After"),
          h.output
            .attrs({ role: "status", "aria-label": "Last action" })
            .children(action)
        )
    },
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
