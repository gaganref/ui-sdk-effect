import { Mount, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Pagination } from "@gaganref/ui-sdk-effect/pagination"
import { Effect, Schema, Stream } from "effect"
import { mountEffect } from "../../effect/mount"

// A client-side router that takes over link clicks unless a handler before it
// prevented them. Effect UI runs its own handlers before the part's, so the
// router listens on an ancestor, as routers that intercept links do.
const Router = Mount.makeStream("Router", {}, (node: HTMLElement) =>
  Stream.callback<never>(() =>
    Effect.acquireRelease(
      Effect.sync(() => {
        const navigate = (event: MouseEvent) => {
          const link = (event.target as Element | null)?.closest("a[href]")
          if (!link || !node.contains(link) || event.defaultPrevented) {
            return
          }
          event.preventDefault()
          history.pushState(null, "", link.getAttribute("href"))
        }
        node.addEventListener("click", navigate)
        return navigate
      }),
      (navigate) =>
        Effect.sync(() => node.removeEventListener("click", navigate))
    ).pipe(Effect.andThen(Effect.never))
  )
)

const FixtureMessage = UiSchema.TaggedEnum({
  Paged: { page: Schema.Number },
})

// A change to page 4 is canceled, which stops the router too.
function onPageChange(page: number, details: { cancel: () => void }) {
  if (page === 4) {
    details.cancel()
  }
}

// Parts rendered as other elements, and from their state.
function fixture() {
  return Html.component({
    name: "Fixture",
    model: Schema.String,
    message: FixtureMessage,
  }).make({
    init: () => "",
    update: (_$, message) =>
      FixtureMessage.match(message, { Paged: ({ page }) => `page: ${page}` }),
    view: (h, action) =>
      h.div
        .class("fixture")
        .onMount(Router())
        .children(
          h.button("Before"),
          Pagination(h, {
            props: {
              pageCount: 5,
              getHref: (page: number) => `#results-${page}`,
              onPageChange,
            },
            onEmit: (event) =>
              event._tag === "PageChange"
                ? FixtureMessage.Paged({ page: event.args[0] })
                : undefined,
            view: (pagination) =>
              pagination
                .root(h.nav)
                .attr("aria-label", "Results pages")
                .children(
                  pagination
                    .list(h.ul)
                    .class("pagination-list")
                    .children(
                      pagination
                        .item(h.li.key("previous"))
                        .children(
                          pagination
                            .previous(h.a)
                            .class("pagination-step")
                            .children("Previous")
                        ),
                      ...pagination.stateOf("list").items.map((item) => {
                        const link = { page: item as number, id: String(item) }
                        const state = pagination.stateOf("link", link)
                        return pagination.item(h.li.key(String(item))).children(
                          pagination
                            .link(h.a, link)
                            .class(
                              `pagination-link ${state.current ? "is-active" : "is-inactive"}`
                            )
                            .children(
                              String(state.page),
                              state.current
                                ? h.span
                                    .attr("aria-hidden", "true")
                                    .children("•")
                                : null
                            )
                        )
                      }),
                      pagination.item(h.li.key("next")).children(
                        pagination
                          .next(h.a)
                          .class("pagination-step")
                          .attr(
                            "data-target",
                            String(pagination.stateOf("next").page)
                          )
                          .children("Next")
                      )
                    )
                ),
          }),
          h.button("After"),
          h.output
            .attrs({ role: "status", "aria-label": "Last action" })
            .children(action)
        ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
