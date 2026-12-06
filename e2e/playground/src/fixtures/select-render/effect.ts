import { Html } from "effect/ui/html"
import { contents } from "@gaganref/ui-sdk-effect/primitive"
import { Select } from "@gaganref/ui-sdk-effect/select"
import { Schema } from "effect"
import { selectFixture as f } from "tests/fixtures/select.ts"
import { mountEffect } from "../../effect/mount"

// Parts rendered as other elements, and from their state. Items name their
// label, which the other adapters read from their content.
function fixture() {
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
          props: { name: f.name, placeholder: f.placeholder },
          view: (select) => {
            const open = select.stateOf("trigger").open
            const value = select.stateOf("value")
            const content = select.present("content")
              ? select
                  .content(h.div)
                  .class("popup list-popup")
                  .children(
                    select
                      .item(h.a.key("docs"), { value: "docs", label: "Docs" })
                      .class("item")
                      .attr("href", "#docs")
                      .children("Docs"),
                    ...f.items.slice(0, 3).map((item) =>
                      select
                        .item(h.div.key(item.value), {
                          value: item.value,
                          label: item.label,
                        })
                        .class("item")
                        .children(item.label)
                    )
                  )
              : null
            return contents(h).children(
              select.label(h.div).class("label").children(f.label),
              select
                .trigger(h.button)
                .class(`trigger ${open ? "is-open" : "is-closed"}`)
                .children(
                  select
                    .value(h.span)
                    .children(
                      value.placeholder
                        ? (select.state.placeholder ?? null)
                        : value.label
                    ),
                  h.span.attr("aria-hidden", "true").children(open ? "▲" : "▼")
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
  return mountEffect(fixture(), root)
}

export { fixture, mount }
