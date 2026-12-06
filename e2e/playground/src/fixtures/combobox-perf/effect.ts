import { Html } from "effect/ui/html"
import { Combobox } from "@gaganref/ui-sdk-effect/combobox"
import { contents, type PartsOf } from "@gaganref/ui-sdk-effect/primitive"
import { Schema } from "effect"
import { countRender, perfItems, perfSize } from "tests/fixtures/perf.ts"
import { mountEffect } from "../../effect/mount"

// A long combobox for the counts specs. Every other option reads `highlighted`,
// so specs can tell plain options' renders from watched ones. Each is built
// lazily, again only when what it read of its part changed.
type ComboboxParts = PartsOf<typeof Combobox>

const optionView = (
  h: Html.H<never>,
  combobox: ComboboxParts,
  value: string,
  label: string,
  index: number
) => {
  const props = { value, label }
  const option = combobox.item(h.div.key(value), props).class("item")
  if (index % 2) {
    countRender("watched")
    return option.children(
      combobox.stateOf("item", props).highlighted ? "→ " : "",
      label
    )
  }
  countRender("plain")
  return option.children(label)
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
        Combobox(h, {
          view: (combobox) =>
            contents(h).children(
              combobox
                .input(h.input)
                .attr("aria-label", "Search")
                .class("input"),
              combobox.present("content")
                ? combobox
                    .content(h.div)
                    .class("popup list-popup")
                    .children(
                      combobox
                        .list(h.div)
                        .children(
                          ...items.map((item, index) =>
                            combobox.lazy(
                              h,
                              optionView,
                              item.value,
                              item.label,
                              index
                            )
                          )
                        )
                    )
                : null,
              combobox.formInput(h.textarea)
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
