import { Html } from "effect/ui/html"
import { Menu, menuCheckable } from "@gaganref/ui-sdk-effect/menu"
import { contents, type PartsOf } from "@gaganref/ui-sdk-effect/primitive"
import { Schema } from "effect"
import { countRender, perfItems, perfSize } from "tests/fixtures/perf.ts"
import { mountEffect } from "../../effect/mount"

const MenuWithChecks = Menu.with(menuCheckable)

// A long menu for the counts specs. Every other item reads `highlighted`, and
// a last checkbox item changes state only it shows. Each item is built
// lazily, again only when what it read of its part changed.
type MenuParts = PartsOf<typeof MenuWithChecks>

const indicator = {
  id: "wrap",
  item: "checkbox-item" as const,
  itemKey: "wrap",
}

const itemView = (
  h: Html.H<never>,
  menu: MenuParts,
  value: string,
  label: string,
  index: number
) => {
  const part = { value }
  if (index % 2) {
    countRender("watched")
    return menu
      .item(h.div.key(value), part)
      .class("item")
      .children(menu.stateOf("item", part).highlighted ? "→ " : "", label)
  }
  countRender("plain")
  return menu.item(h.div.key(value), part).class("item").children(label)
}

const checkboxView = (h: Html.H<never>, menu: MenuParts) => {
  countRender("checkbox")
  return menu
    .checkboxItem(h.div.key("wrap"), { value: "wrap" })
    .class("item")
    .children(
      menu.present("item-indicator", indicator)
        ? menu.itemIndicator(h.span, indicator).children("✓")
        : null,
      "Wrap lines"
    )
}

function fixture() {
  const items = perfItems(perfSize())
  return Html.component({
    name: "Fixture",
    model: Schema.Null,
    message: Schema.Never,
  }).make({
    init: () => null,
    update: ($) => $.model,
    view: (h) =>
      h.div.class("fixture").children(
        h.button("Before"),
        MenuWithChecks(h, {
          view: (menu) =>
            contents(h).children(
              menu.trigger(h.button).children("File"),
              menu.present("content")
                ? menu
                    .content(h.div)
                    .class("popup")
                    .style({ maxHeight: "320px", overflow: "auto" })
                    .children(
                      ...items.map((item, index) =>
                        menu.lazy(h, itemView, item.value, item.label, index)
                      ),
                      menu.lazy(h, checkboxView)
                    )
                : null
            ),
        }),
        h.button("After")
      ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
