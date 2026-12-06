import { Mount, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { bindScrollPicker } from "@ui-sdk/core"
import { Listbox } from "@gaganref/ui-sdk-effect/listbox"
import { contents } from "@gaganref/ui-sdk-effect/primitive"
import { Effect, Queue, Schema, Stream } from "effect"
import { pickerFixtures } from "tests/fixtures/listbox-picker.ts"
import { mountEffect } from "../../effect/mount"

// Binds the scroll picker to the listbox and reports each picked index. The
// listbox's hidden input sits beside its root, whose element already takes the
// part's mount, so a holder around both finds it, as Vue's fixture does.
const ScrollPicker = Mount.makeStream("ScrollPicker", {}, (node: HTMLElement) =>
  Stream.callback<number>((queue) =>
    Effect.acquireRelease(
      Effect.sync(() =>
        bindScrollPicker(node.querySelector<HTMLElement>('[role="listbox"]')!, {
          onSelect: (index) => Queue.offerUnsafe(queue, index),
        })
      ),
      (unbind) => Effect.sync(unbind)
    )
  )
)

const Picked = Schema.Struct({
  value: Schema.NullOr(Schema.String),
  changes: Schema.Array(Schema.String),
})

const FixtureMessage = UiSchema.TaggedEnum({
  Chose: { picker: Schema.Number, value: Schema.NullOr(Schema.String) },
})

// Two listboxes that pick by scrolling, each followed by a status naming
// every value it took.
function fixture() {
  return Html.component({
    name: "Fixture",
    model: Schema.Array(Picked),
    message: FixtureMessage,
  }).make({
    init: () =>
      pickerFixtures.map((picker) => ({
        value: picker.defaultValue,
        changes: [],
      })),
    update: ($, message) =>
      FixtureMessage.match(message, {
        Chose: ({ picker, value }) =>
          $.model.map((picked, index) =>
            index === picker
              ? { value, changes: [...picked.changes, String(value)] }
              : picked
          ),
      }),
    view: (h, model) =>
      h.div.class("fixture").children(
        h.button("Before"),
        ...pickerFixtures.map((picker, index) =>
          h.div
            .key(picker.label)
            .onMount(
              ScrollPicker().pipe(
                Mount.map((item) =>
                  FixtureMessage.Chose({
                    picker: index,
                    value: picker.items[item].value,
                  })
                )
              )
            )
            .children(
              Listbox(h, {
                key: picker.label,
                props: {
                  orientation: picker.orientation,
                  keepInView: false,
                  value: model[index].value,
                },
                onEmit: (event) =>
                  event._tag === "ValueChange"
                    ? FixtureMessage.Chose({
                        picker: index,
                        value: event.args[0] as string | null,
                      })
                    : undefined,
                view: (listbox) =>
                  contents(h).children(
                    listbox
                      .root(h.div)
                      .class("picker")
                      .attr("aria-label", picker.label)
                      .children(
                        ...picker.items.map((item) =>
                          listbox
                            .item(h.div.key(item.value), {
                              value: item.value,
                              disabled: item.disabled,
                            })
                            .class("picker-item")
                            .children(item.value)
                        )
                      ),
                    listbox.formInput(h.textarea)
                  ),
              }),
              h.output
                .attrs({
                  role: "status",
                  "aria-label": `${picker.label} changes`,
                })
                .children(model[index].changes.join(","))
            )
        ),
        h.button("After")
      ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
