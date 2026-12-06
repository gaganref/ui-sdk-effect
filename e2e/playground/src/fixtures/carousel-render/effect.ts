import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Carousel } from "@gaganref/ui-sdk-effect/carousel"
import { Schema } from "effect"
import { mountEffect } from "../../effect/mount"

const slides = ["One", "Two", "Three"]

const FixtureMessage = UiSchema.TaggedEnum({
  Acted: { action: Schema.String },
})

// Parts rendered as other elements, and from their state.
function fixture() {
  return Html.component({
    name: "Fixture",
    model: Schema.String,
    message: FixtureMessage,
  }).make({
    init: () => "",
    update: (_$, message) =>
      FixtureMessage.match(message, { Acted: ({ action }) => action }),
    view: (h, action) =>
      h.div.class("fixture").children(
        h.button("Before"),
        Carousel(h, {
          onEmit: (event) =>
            event._tag === "PageChange"
              ? FixtureMessage.Acted({ action: String(event.args[0]) })
              : undefined,
          view: (carousel) =>
            carousel
              .root(h.div)
              .class("carousel")
              .attr("aria-label", "Photos")
              .children(
                carousel
                  .viewport(h.div)
                  .class("carousel-viewport")
                  .children(
                    carousel.content(h.div).children(
                      ...slides.map((slide, index) => {
                        // Slides are told apart by their ids, so each is given one.
                        const item = { id: h.id("slide", index) }
                        return carousel
                          .item(h.div.key(slide), item)
                          .class(
                            `carousel-slide ${carousel.stateOf("item", item).active ? "is-active" : "is-inactive"}`
                          )
                          .children(slide)
                      })
                    )
                  ),
                carousel
                  .next(h.button)
                  .children(
                    carousel.stateOf("next").disabled
                      ? "No more photos"
                      : "Next photo"
                  ),
                carousel
                  .indicatorGroup(h.div)
                  .attr("aria-label", "Choose a photo")
                  .children(
                    ...slides.map((slide, index) =>
                      carousel
                        .indicator(h.a.key(slide), {
                          id: h.id("indicator", index),
                        })
                        .attrs({
                          href: `#photo-${index + 1}`,
                          "aria-label": `Photo ${index + 1}`,
                        })
                        .children(String(index + 1))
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
