import { Html } from "effect/ui/html"
import { Combobox } from "@gaganref/ui-sdk-effect/combobox"
import { contents } from "@gaganref/ui-sdk-effect/primitive"
import { Schema } from "effect"
import { comboboxFixture as f } from "tests/fixtures/combobox.ts"
import { mountEffect } from "../../effect/mount"

// Parts rendered as other elements, and from their state.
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
        Combobox(h, {
          props: { name: f.name },
          view: (combobox) =>
            contents(h).children(
              combobox.label(h.label).class("label").children(f.label),
              combobox
                .input(h.input)
                .class(
                  `input ${combobox.stateOf("input").open ? "is-open" : "is-closed"}`
                ),
              combobox
                .trigger(h.button)
                .attr("aria-label", f.trigger)
                .children("▾"),
              combobox.present("content")
                ? combobox
                    .content(h.div)
                    .class("popup list-popup")
                    .children(
                      combobox.list(h.div).children(
                        combobox
                          .item(h.a.key("docs"), {
                            value: "docs",
                            label: "Docs",
                          })
                          .attr("href", "#docs")
                          .class("item")
                          .children("Docs"),
                        ...f.items.slice(0, 3).map((item) => {
                          const props = { value: item.value, label: item.label }
                          return combobox
                            .item(h.div.key(item.value), props)
                            .class("item")
                            .children(
                              item.label,
                              combobox.stateOf("item", props).highlighted
                                ? " ←"
                                : ""
                            )
                        })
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
