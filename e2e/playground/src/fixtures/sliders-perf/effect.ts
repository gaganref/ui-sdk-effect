import { Html } from "effect/ui/html"
import { Slider } from "@gaganref/ui-sdk-effect/slider"
import { Schema } from "effect"
import { mountWhenAsked, perfSize } from "tests/fixtures/perf.ts"
import { mountEffect } from "../../effect/mount"

// N single-thumb sliders, like a page of settings. Each submits a value, so
// each renders its form input, the last child of its root as in React.
function fixture() {
  const sliders = Array.from({ length: perfSize(200) }, (_, index) => index)
  // Thumbs are told apart by their index.
  const thumb = { index: 0, id: "0" }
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
          ...sliders.map((index) =>
            Slider(h, {
              key: String(index),
              props: { name: `slider-${index}`, defaultValue: index % 101 },
              view: (slider) =>
                slider
                  .root(h.div)
                  .class("slider-row")
                  .children(
                    slider
                      .control(h.div)
                      .class("slider-control")
                      .children(
                        slider
                          .track(h.div)
                          .class("slider-track")
                          .children(
                            slider.indicator(h.div).class("slider-indicator"),
                            slider
                              .thumb(h.div, thumb)
                              .class("slider-thumb")
                              .children(
                                slider
                                  .thumbInput(h.input, thumb)
                                  .attr("aria-label", `Slider ${index + 1}`)
                              )
                          )
                      ),
                    slider.input(h.input)
                  ),
            })
          ),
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
