import { Subscription, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Menu } from "@gaganref/ui-sdk-effect/menu"
import { contents } from "@gaganref/ui-sdk-effect/primitive"
import { Effect, Queue, Schema, Stream } from "effect"
import { onItemsChange } from "tests/fixtures/items.ts"
import { changedMenuGroups, menuGroups } from "tests/fixtures/menu-groups.ts"
import { mountEffect } from "../../effect/mount"

const Groups = Schema.Array(
  Schema.Struct({
    label: Schema.String,
    items: Schema.Array(
      Schema.Struct({ value: Schema.String, label: Schema.String })
    ),
  })
)

const FixtureMessage = UiSchema.TaggedEnum({
  Changed: { groups: Groups },
})

// The groups a spec swaps in, through the event it dispatches on the document.
const changes = Stream.callback<typeof FixtureMessage.Type>((queue) =>
  Effect.acquireRelease(
    Effect.sync(() =>
      onItemsChange(changedMenuGroups, (groups) =>
        Queue.offerUnsafe(queue, FixtureMessage.Changed({ groups }))
      )
    ),
    (stop) => Effect.sync(stop)
  )
)

// Groups of items the specs reorder while the menu is open.
function fixture() {
  return Html.component({
    name: "Fixture",
    model: Groups,
    message: FixtureMessage,
  }).make({
    init: () => menuGroups,
    update: (_$, message) =>
      FixtureMessage.match(message, { Changed: ({ groups }) => groups }),
    subscriptions: () => [Subscription.make("items", changes)],
    view: (h, groups) =>
      h.div.class("fixture").children(
        h.button("Before"),
        Menu(h, {
          view: (menu) =>
            contents(h).children(
              menu.trigger(h.button).children("Actions"),
              menu.present("content")
                ? menu
                    .content(h.div)
                    .class("popup")
                    .children(
                      ...groups.map((group) => {
                        const id = `group-${group.label}`
                        return menu.group(h.div.key(id), { id }).children(
                          menu
                            .groupLabel(h.div, { id, group: id })
                            .class("label")
                            .children(group.label),
                          ...group.items.map((item) =>
                            menu
                              .item(h.div.key(item.value), {
                                value: item.value,
                              })
                              .class("item")
                              .children(item.label)
                          )
                        )
                      })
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
