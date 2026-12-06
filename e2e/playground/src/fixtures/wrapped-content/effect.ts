import { Html } from "effect/ui/html"
import { Autocomplete } from "@gaganref/ui-sdk-effect/autocomplete"
import { Combobox } from "@gaganref/ui-sdk-effect/combobox"
import { contents } from "@gaganref/ui-sdk-effect/primitive"
import { Select } from "@gaganref/ui-sdk-effect/select"
import { TriggerMenu } from "@gaganref/ui-sdk-effect/trigger-menu"
import { Schema } from "effect"
import { wrappedContentFixture as f } from "tests/fixtures/wrapped-content.ts"
import { mountEffect } from "../../effect/mount"

type Item = { value: string; label: string }

// Data roots whose content sits inside a fragment or a wrapping element. A
// root here renders no list of its own, so each content renders its items
// from the root's data, as the React and Vue roots' content does by itself.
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
          props: { items: f.items },
          view: (select) => {
            const value = select.stateOf("value")
            return contents(h).children(
              select.label(h.div).children(f.select),
              select
                .trigger(h.button)
                .children(
                  select
                    .value(h.span)
                    .children(
                      value.placeholder
                        ? (select.state.placeholder ?? null)
                        : value.label
                    )
                ),
              select.present("content")
                ? select
                    .content(h.div)
                    .class("popup")
                    .children(
                      ...(select.stateOf("content").items as Item[]).map(
                        (item) =>
                          select
                            .item(h.div.key(item.value), item)
                            .children(item.label)
                      )
                    )
                : null,
              select.formInput(h.textarea)
            )
          },
        }),
        Combobox(h, {
          props: { items: f.items },
          view: (combobox) =>
            contents(h).children(
              combobox.label(h.label).children(f.combobox),
              combobox.input(h.input),
              h.div.children(
                combobox.present("content")
                  ? combobox
                      .content(h.div)
                      .class("popup")
                      .children(
                        combobox
                          .list(h.div)
                          .children(
                            ...(combobox.stateOf("list").items as Item[]).map(
                              (item) =>
                                combobox
                                  .item(h.div.key(item.value), item)
                                  .children(item.label)
                            )
                          )
                      )
                  : null
              ),
              combobox.formInput(h.textarea)
            ),
        }),
        Autocomplete(h, {
          props: { items: f.items },
          view: (autocomplete) =>
            contents(h).children(
              autocomplete.label(h.label).children(f.autocomplete),
              autocomplete.input(h.input),
              h.div.children(
                autocomplete.present("content")
                  ? autocomplete
                      .content(h.div)
                      .class("popup")
                      .children(
                        autocomplete
                          .list(h.div)
                          .children(
                            ...(
                              autocomplete.stateOf("list").items as Item[]
                            ).map((item) =>
                              autocomplete
                                .item(h.div.key(item.value), item)
                                .children(item.label)
                            )
                          )
                      )
                  : null
              )
            ),
        }),
        TriggerMenu(h, {
          props: { triggers: [{ char: "@", items: f.items }] },
          view: (menu) =>
            contents(h).children(
              menu.input(h.textarea).attr("aria-label", f.triggerMenu),
              menu.present("content")
                ? menu
                    .content(h.div)
                    .class("popup")
                    .children(
                      menu
                        .list(h.div)
                        .children(
                          ...(menu.stateOf("list").items as Item[]).map(
                            (item) =>
                              menu
                                .item(h.div.key(item.value), item)
                                .children(item.label)
                          )
                        )
                    )
                : null
            ),
        })
      ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
