import { UiSchema, type View } from "effect/ui"
import { Html } from "effect/ui/html"
import { createTreeController, Tree } from "@gaganref/ui-sdk-effect/tree"
import { Schema } from "effect"
import { treeOptions } from "tests/fixtures/page.ts"
import {
  describeTree,
  treeFixture,
  type TreeFixtureItem,
} from "tests/fixtures/tree.ts"
import { mountEffect } from "../../effect/mount"

type Parts = Parameters<NonNullable<Parameters<typeof Tree>[1]["view"]>>[0]
type H = Html.H<any>

const FixtureMessage = UiSchema.TaggedEnum({
  Acted: { action: Schema.String },
})

// The items, nested. An item names its parent and whether it's a branch,
// which the other adapters read from the item around it and its group.
function items(
  h: H,
  tree: Parts,
  list: TreeFixtureItem[],
  checkable: boolean,
  parent: string | null = null
): View.Children<any> {
  return list.map(({ value, label, children, disabled, href }) =>
    tree
      .item(h.div.key(value), {
        value,
        parent,
        branch: children ? true : undefined,
        disabled,
      })
      .class("tree-item")
      .children(
        children
          ? tree
              .indicator(h.span, { value })
              .class("tree-indicator")
              .children("▸")
          : null,
        checkable
          ? tree.checkbox(h.span, { value }).class("tree-checkbox")
          : null,
        (href
          ? tree.label(h.a, { value }).attr("href", href)
          : tree.label(h.span, { value })
        )
          .class("tree-label")
          .children(label),
        children && tree.present("group", { value })
          ? tree
              .group(h.div, { value })
              .class("tree-group")
              .children(...items(h, tree, children, checkable, value))
          : null
      )
  )
}

// Everything read from the URL, and the controller, is made per render. The
// data variant also hands the tree its items.
function fixture(data = false) {
  const controller = createTreeController()
  const { cancel, ...options } = treeOptions()
  return Html.component({
    name: "TreeFixture",
    model: Schema.Struct({ action: Schema.String }),
    message: FixtureMessage,
  }).make({
    init: () => ({ action: "" }),
    update: ($, message) =>
      FixtureMessage.match(message, {
        Acted: ({ action }) => $.evolve({ action }),
      }),
    view: (h, model) =>
      h.div.class("fixture").children(
        h.button("Before"),
        Tree(h, {
          props: {
            ...options,
            ...(data ? { items: treeFixture.items } : {}),
            controller,
            onExpandedChange: (expanded, details) => {
              if (
                cancel &&
                expanded.includes(cancel) &&
                !controller.isExpanded(cancel)
              ) {
                details.cancel()
              }
            },
          },
          onEmit: (event) => {
            switch (event._tag) {
              case "ValueChange":
                return FixtureMessage.Acted({
                  action: describeTree("selected", event.args[0]),
                })
              case "ExpandedChange":
                return FixtureMessage.Acted({
                  action: describeTree("expanded", event.args[0]),
                })
              case "CheckedChange":
                return FixtureMessage.Acted({
                  action: describeTree("checked", event.args[0]),
                })
              case "Action":
                return FixtureMessage.Acted({
                  action: describeTree("action", event.args[0]),
                })
              default:
                return undefined
            }
          },
          view: (tree) =>
            tree
              .root(h.div)
              .class("tree")
              .attr("aria-label", treeFixture.label)
              .children(
                ...items(h, tree, treeFixture.items, options.checkable)
              ),
        }),
        h.button("After"),
        h.output
          .attrs({ role: "status", "aria-label": "Last action" })
          .children(model.action),
        h.button
          .on("click", () => {
            controller.expandAll()
            return undefined
          })
          .children("Expand all"),
        h.button
          .on("click", () => {
            controller.collapseAll()
            return undefined
          })
          .children("Collapse all"),
        h.button
          .on("click", () => {
            controller.reveal("dialog.tsx")
            return undefined
          })
          .children("Reveal dialog")
      ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, items, mount }
