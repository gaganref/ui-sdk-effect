import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import {
  createPaginationController,
  Pagination,
} from "@gaganref/ui-sdk-effect/pagination"
import { Schema } from "effect"
import {
  paginationAction,
  paginationFixture as f,
  paginationOptions,
} from "tests/fixtures/pagination.ts"
import { mountEffect } from "../../effect/mount"

const FixtureModel = Schema.Struct({
  action: Schema.String,
  page: Schema.Number,
})

const FixtureMessage = UiSchema.TaggedEnum({
  Paged: { page: Schema.Number, reason: Schema.String },
})

function fixture() {
  const pages = createPaginationController()
  const { controlled, cancel, rekey, defaultPage, ...options } =
    paginationOptions()

  // Runs before the change, so it can cancel the page the URL names.
  function onPageChange(next: number, details: { cancel: () => void }) {
    if (next === cancel) {
      details.cancel()
    }
  }

  return Html.component({
    name: "Fixture",
    model: FixtureModel,
    message: FixtureMessage,
  }).make({
    init: () => ({ action: "", page: defaultPage ?? 1 }),
    update: ($, message) =>
      FixtureMessage.match(message, {
        Paged: ({ page, reason }) =>
          $.evolve({ page, action: paginationAction(page, reason) }),
      }),
    view: (h, model) =>
      h.div.class("fixture").children(
        h.button("Before"),
        Pagination(h, {
          props: {
            ...options,
            controller: pages,
            ...(controlled ? { page: model.page } : { defaultPage }),
            onPageChange,
          },
          onEmit: (event) =>
            event._tag === "PageChange"
              ? FixtureMessage.Paged({
                  page: event.args[0],
                  reason: event.args[1].reason,
                })
              : undefined,
          view: (pagination) => {
            // Parts are links with `getHref`, and buttons without.
            const tag = () => (options.getHref ? h.a : h.button)
            const step = (
              name: "first" | "previous" | "next" | "last",
              label: string,
              text: string
            ) =>
              pagination
                .item(h.li.key(name))
                .children(
                  pagination[name](tag())
                    .class("pagination-step")
                    .attr("aria-label", label)
                    .children(text)
                )
            return pagination
              .root(h.nav)
              .attr("aria-label", f.label)
              .class("pagination")
              .children(
                pagination
                  .list(rekey ? h.ul.key(String(model.page)) : h.ul)
                  .class("pagination-list")
                  .children(
                    step("first", f.first, "«"),
                    step("previous", f.previous, "‹"),
                    ...pagination.stateOf("list").items.map((item) =>
                      pagination.item(h.li.key(String(item))).children(
                        typeof item === "number"
                          ? pagination
                              .link(tag(), { page: item, id: String(item) })
                              .class("pagination-link")
                              .children(String(item))
                          : pagination
                              .ellipsis(h.span)
                              .class("pagination-ellipsis")
                              .children("…")
                      )
                    ),
                    step("next", f.next, "›"),
                    step("last", f.last, "»")
                  )
              )
          },
        }),
        h.button
          .on("click", () => {
            pages.setPage(f.controller.page)
            return undefined
          })
          .children(f.controller.label),
        h.button("After"),
        h.output
          .attrs({ role: "status", "aria-label": "Last action" })
          .children(model.action)
      ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
