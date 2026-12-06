import { Subscription, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import {
  Carousel,
  ConnectedCarousel,
  createCarouselController,
} from "@gaganref/ui-sdk-effect/carousel"
import { Schema } from "effect"
import { carouselFixture, carouselOptions } from "tests/fixtures/carousel.ts"
import { mountEffect } from "../../effect/mount"

const FixtureModel = Schema.Struct({
  action: Schema.String,
  reason: Schema.String,
  rested: Schema.String,
  page: Schema.Number,
  disabled: Schema.Boolean,
})

const FixtureMessage = UiSchema.TaggedEnum({
  Changed: { page: Schema.Number, reason: Schema.String },
  Rested: { page: Schema.Number },
  Paged: { page: Schema.Number },
  Disabled: { disabled: Schema.Boolean },
})
type FixtureMessage = typeof FixtureMessage.Type

function fixture() {
  const controller = createCarouselController()
  const { perView, cancel, playToggle, controlled, disabledMedia, options } =
    carouselOptions()
  return Html.component({
    name: "Fixture",
    model: FixtureModel,
    message: FixtureMessage,
  }).make({
    init: () => ({
      action: "",
      reason: "",
      rested: "",
      page: 1,
      disabled: false,
    }),
    update: ($, message) =>
      FixtureMessage.match(message, {
        Changed: ({ page, reason }) =>
          $.evolve({
            action: String(page),
            reason,
            ...(controlled && { page }),
          }),
        Rested: ({ page }) => $.evolve({ rested: String(page) }),
        Paged: ({ page }) => $.evolve({ page }),
        Disabled: ({ disabled }) => $.evolve({ disabled }),
      }),
    // ?disabled-media turns the carousel off while its query matches, once
    // the page runs, since the server has no media to match. It checks in a
    // microtask, so hydration first matches the server's markup.
    subscriptions: () => [
      Subscription.direct<null, FixtureMessage>(
        "disabled-media",
        undefined,
        null,
        (_context, { emit }) => {
          if (!disabledMedia) {
            return () => {}
          }
          const change = () =>
            emit(FixtureMessage.Disabled({ disabled: disabledMedia.matches }))
          queueMicrotask(change)
          disabledMedia.addEventListener("change", change)
          return () => disabledMedia.removeEventListener("change", change)
        }
      ),
    ],
    view: (h, model) =>
      h.div.class("fixture").children(
        h.button("Before"),
        Carousel(h, {
          props: {
            controller,
            ...options,
            ...(controlled && { page: model.page }),
            disabled: model.disabled,
            onPageChange: (page, details) => {
              if (page === cancel) {
                details.cancel()
              }
            },
          },
          onEmit: (event) =>
            event._tag === "PageChange"
              ? FixtureMessage.Changed({
                  page: event.args[0],
                  reason: event.args[1].reason,
                })
              : event._tag === "PageChangeComplete"
                ? FixtureMessage.Rested({ page: event.args[0] })
                : undefined,
          view: (carousel) =>
            carousel
              .root(h.div)
              .class("carousel")
              .attr("aria-label", carouselFixture.label)
              .style({ "--per-view": String(perView) })
              .children(
                playToggle
                  ? carousel
                      .playToggle(h.button)
                      .class("carousel-toggle")
                      .children(
                        carousel.stateOf("play-toggle").playing
                          ? carouselFixture.stop
                          : carouselFixture.start
                      )
                  : null,
                carousel
                  .viewport(h.div)
                  .class("carousel-viewport")
                  .children(
                    carousel
                      .content(h.div)
                      .class("carousel-content")
                      .children(
                        ...carouselFixture.slides.map((slide, index) =>
                          carousel
                            // Slides are told apart by their ids, so each is given one.
                            .item(h.div.key(slide.title), {
                              id: h.id("slide", index),
                            })
                            .class("carousel-slide")
                            .children(
                              h.p.children(slide.title),
                              h.a
                                .attr("href", `?product=${index + 1}`)
                                .children(slide.link),
                              index === 2
                                ? h.label.children(
                                    " ",
                                    `${carouselFixture.field} `,
                                    h.input
                                  )
                                : null
                            )
                        )
                      )
                  ),
                h.div
                  .class("carousel-controls")
                  .children(
                    carousel
                      .previous(h.button)
                      .class("carousel-step")
                      .children(carouselFixture.previous),
                    carousel
                      .next(h.button)
                      .class("carousel-step")
                      .children(carouselFixture.next)
                  ),
                carousel
                  .indicatorGroup(h.div)
                  .class("carousel-controls")
                  .attr("aria-label", carouselFixture.indicators)
                  .children(
                    ...carouselFixture.slides.map((slide, index) =>
                      carousel
                        .indicator(h.button.key(slide.title), {
                          id: h.id("indicator", index),
                        })
                        .class("carousel-indicator")
                        .attr(
                          "aria-label",
                          carouselFixture.indicator(index + 1)
                        )
                        .children(String(index + 1))
                    )
                  )
              ),
        }),
        h.button("After"),
        h.output
          .attrs({ role: "status", "aria-label": "Last action" })
          .children(model.action),
        h.output.attr("aria-label", "Last reason").children(model.reason),
        h.output.attr("aria-label", "Rested on").children(model.rested),
        h.button
          .on("click", () => {
            void controller.setPage(4)
            return undefined
          })
          .children("Show page 4"),
        controlled
          ? h.button
              .on("click", () => FixtureMessage.Paged({ page: 3 }))
              .children("Show page 3 by prop")
          : null,
        ConnectedCarousel(h, {
          props: { controller },
          view: (remote) => remote.next(h.button).children("Next from outside"),
        })
      ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
