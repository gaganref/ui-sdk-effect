import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Listbox } from "@gaganref/ui-sdk-effect/listbox"
import { contents } from "@gaganref/ui-sdk-effect/primitive"
import { Schema } from "effect"
import { listboxAction, listboxFixture as f } from "tests/fixtures/listbox.ts"
import { mountEffect } from "../../effect/mount"

const FixtureMessage = UiSchema.TaggedEnum({
  Changed: { value: Schema.Unknown },
})

// Counts each item's renders, as React's fixture does. A listbox's view
// renders every item together, so each counts every time the view runs.
const renders: Record<string, number> = {}
const counted = (name: string) => {
  renders[name] = (renders[name] ?? 0) + 1
  return name
}

// Parts rendered as other elements, from their state and with class names of it.
function fixture() {
  return Html.component({
    name: "Fixture",
    model: Schema.String,
    message: FixtureMessage,
  }).make({
    init: () => "",
    update: (_$, message) =>
      FixtureMessage.match(message, {
        Changed: ({ value }) => listboxAction(value),
      }),
    view: (h, action) =>
      h.div.class("fixture").children(
        h.button("Before"),
        Listbox(h, {
          props: { activation: "manual" },
          onEmit: (event) =>
            event._tag === "ValueChange"
              ? FixtureMessage.Changed({ value: event.args[0] })
              : undefined,
          view: (listbox) => {
            const star = { value: "star" }
            const selected = listbox.stateOf("item", star).selected
            return contents(h).children(
              listbox
                .root(h.ul)
                .attr("aria-label", f.label)
                .class("listbox")
                .children(
                  listbox
                    .item(h.a.key("docs"), { value: "docs" })
                    .attr("href", "#docs")
                    .class("item")
                    .children("Docs"),
                  listbox
                    .item(h.li.key("star"), star)
                    .class(`item ${selected ? "is-selected" : "is-unselected"}`)
                    .children(`${selected ? "★" : "☆"} Star`),
                  ...f.items
                    .slice(0, 3)
                    .map((item) =>
                      listbox
                        .item(h.li.key(item.value), { value: item.value })
                        .class("item")
                        .children(counted(item.label))
                    )
                ),
              listbox.formInput(h.textarea)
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
  ;(window as unknown as { __renders: typeof renders }).__renders = renders
  return mountEffect(fixture(), root)
}

export { fixture, mount }
