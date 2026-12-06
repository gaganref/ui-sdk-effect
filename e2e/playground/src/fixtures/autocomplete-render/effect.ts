import { Html } from "effect/ui/html"
import { Autocomplete } from "@gaganref/ui-sdk-effect/autocomplete"
import { contents } from "@gaganref/ui-sdk-effect/primitive"
import { Schema } from "effect"
import { autocompleteFixture as f } from "tests/fixtures/autocomplete.ts"
import { mountEffect } from "../../effect/mount"

// Parts rendered as other elements, from their state and with class names of it.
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
        Autocomplete(h, {
          props: { name: f.name },
          view: (ac) => {
            const open = ac.stateOf("input").open
            // While the popup presents as a sheet, the field renders in its header.
            const header = ac.present("header")
            const input = ac
              .input(h.input)
              .class(`input ${open ? "is-open" : "is-closed"}`)
            const content = ac.present("content")
              ? ac
                  .content(h.div)
                  .class("popup list-popup")
                  .children(
                    header
                      ? ac.header(h.div.key("header")).children(input)
                      : null,
                    ac.list(h.div).children(
                      ac
                        .item(h.a.key("docs"), { value: "docs", label: "Docs" })
                        .attr("href", "#docs")
                        .class("item")
                        .children("Docs"),
                      ...f.items.slice(0, 3).map((item) => {
                        const props = { value: item.value, label: item.label }
                        return ac
                          .item(h.div.key(item.value), props)
                          .class("item")
                          .children(
                            item.label,
                            ac.stateOf("item", props).highlighted ? " ←" : ""
                          )
                      })
                    )
                  )
              : null
            return contents(h).children(
              ac.label(h.label).class("label").children(f.label),
              header ? null : input,
              ac.trigger(h.button).attr("aria-label", f.trigger).children("▾"),
              content && ac.present("viewport")
                ? ac.viewport(h.div).children(content)
                : content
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
