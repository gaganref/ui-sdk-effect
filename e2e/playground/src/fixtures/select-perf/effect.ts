import { Html } from "effect/ui/html"
import { contents, type PartsOf } from "@gaganref/ui-sdk-effect/primitive"
import { Select } from "@gaganref/ui-sdk-effect/select"
import { Schema } from "effect"
import {
  countRender,
  mountWhenAsked,
  perfItems,
  perfSize,
} from "tests/fixtures/perf.ts"
import { mountEffect } from "../../effect/mount"

// A long select for the counts specs. Every other option reads `highlighted`,
// so specs can tell plain options' renders from watched ones. Each option is
// built lazily. `itemToLabel` gives the trigger its label while it's closed.
type SelectParts = PartsOf<typeof Select>

const optionView = (
  h: Html.H<never>,
  select: SelectParts,
  value: string,
  label: string,
  index: number
) => {
  const props = { value, label }
  const option = select.item(h.div.key(value), props).class("item")
  if (!(index % 2)) {
    countRender("plain")
    return option.children(label)
  }
  countRender("watched")
  return option.children(
    select.stateOf("item", props).highlighted ? "→ " : "",
    label
  )
}

function fixture() {
  const items = perfItems(perfSize())
  const labels = new Map(items.map((item) => [item.value, item.label]))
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
        Select(h, {
          props: {
            defaultValue: items[0].value,
            itemToLabel: (value: string) => labels.get(value) ?? value,
          },
          view: (select) => {
            const value = select.stateOf("value")
            const content = select.present("content")
              ? select
                  .content(h.div)
                  .class("popup list-popup")
                  .children(
                    ...items.map((item, index) =>
                      select.lazy(h, optionView, item.value, item.label, index)
                    )
                  )
              : null
            return contents(h).children(
              select
                .trigger(h.button)
                .attr("aria-label", "Pick")
                .class("trigger")
                .children(
                  select
                    .value(h.span)
                    .children(
                      value.placeholder
                        ? (select.state.placeholder ?? null)
                        : value.label
                    )
                ),
              content && select.present("viewport")
                ? select.viewport(h.div).children(content)
                : content,
              select.formInput(h.textarea)
            )
          },
        }),
        h.button("After")
      ),
  })
}

function mount(root: HTMLElement) {
  let mounted: Promise<void> | undefined
  mountWhenAsked(root, (target) => {
    mounted = mountEffect(fixture(), target)
  })
  return mounted
}

export { fixture, mount }
