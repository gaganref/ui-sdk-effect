import { Subscription, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Tree } from "@gaganref/ui-sdk-effect/tree"
import { Schema } from "effect"
import { treeLinksFixture } from "tests/fixtures/tree.ts"
import { mountEffect } from "../../effect/mount"
import { items } from "../tree/effect"

const FixtureMessage = UiSchema.TaggedEnum({
  Navigated: { current: Schema.String },
})

type Message = typeof FixtureMessage.Type

// A tree of links, rendered with the tree fixture's classes. The current page
// follows the address.
function fixture() {
  const start = location.hash.slice(1) || "usage"
  return Html.component({
    name: "TreeLinksFixture",
    model: Schema.Struct({ current: Schema.String }),
    message: FixtureMessage,
  }).make({
    init: () => ({ current: start }),
    update: ($, message) =>
      FixtureMessage.match(message, {
        Navigated: ({ current }) => $.evolve({ current }),
      }),
    subscriptions: () => [
      Subscription.direct<null, Message>(
        "hashchange",
        undefined,
        null,
        (_context, { emit }) => {
          const changed = () =>
            emit(FixtureMessage.Navigated({ current: location.hash.slice(1) }))
          window.addEventListener("hashchange", changed)
          return () => window.removeEventListener("hashchange", changed)
        }
      ),
    ],
    view: (h, model) =>
      h.div.class("fixture").children(
        h.button("Before"),
        Tree(h, {
          props: {
            items: treeLinksFixture.items,
            mode: "none",
            current: model.current,
          },
          view: (tree) =>
            tree
              .root(h.div)
              .class("tree")
              .attr("aria-label", treeLinksFixture.label)
              .children(...items(h, tree, treeLinksFixture.items, false)),
        }),
        h.button("After"),
        h.output
          .attrs({ role: "status", "aria-label": "Last action" })
          .children(model.current)
      ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
