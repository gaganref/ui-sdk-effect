import { Html } from "effect/ui/html"
import { Tree } from "@gaganref/ui-sdk-effect/tree"
import { Schema } from "effect"
import { mountWhenAsked, perfSize } from "tests/fixtures/perf.ts"
import { mountEffect } from "../../effect/mount"

// A tree of N folders of two files each, like a long file explorer, for the
// count gates. Every folder starts collapsed.
function fixture() {
  const folders = Array.from({ length: perfSize(200) }, (_, index) => index + 1)
  return Html.component({
    name: "Fixture",
    model: Schema.Null,
    message: Schema.Never,
  }).make({
    init: () => null,
    update: ($) => $.model,
    view: (h) =>
      h.div
        .class("fixture")
        .style({ flexDirection: "column", alignItems: "start" })
        .children(
          h.button("Before"),
          Tree(h, {
            view: (tree) => {
              // An item names its parent, which the other adapters read from
              // the item around it.
              const file = (parent: string, value: string, label: string) =>
                tree
                  .item(h.div.key(value), { value, parent })
                  .class("tree-item")
                  .children(
                    tree
                      .label(h.span, { value })
                      .class("tree-label")
                      .children(label)
                  )
              return tree
                .root(h.div)
                .class("tree")
                .attr("aria-label", "Folders")
                .children(
                  ...folders.map((n) => {
                    const value = `folder-${n}`
                    return tree
                      .item(h.div.key(value), { value, branch: true })
                      .class("tree-item")
                      .children(
                        tree
                          .label(h.span, { value })
                          .class("tree-label")
                          .children(`Folder ${n}`),
                        tree.present("group", { value })
                          ? tree
                              .group(h.div, { value })
                              .class("tree-group")
                              .children(
                                file(value, `${value}/a`, `File ${n}a`),
                                file(value, `${value}/b`, `File ${n}b`)
                              )
                          : null
                      )
                  })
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
