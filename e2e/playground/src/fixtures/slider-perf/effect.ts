import { Html } from "effect/ui/html"
import type { PartsOf } from "@gaganref/ui-sdk-effect/primitive"
import { Slider } from "@gaganref/ui-sdk-effect/slider"
import { Schema } from "effect"
import { countRender, perfSize, perfThumbs } from "tests/fixtures/perf.ts"
import { mountEffect } from "../../effect/mount"

// N thumbs for the counts specs. Every other thumb, the last included, reads
// its value. Each thumb is built lazily, again only when what it read of its
// part changed, so specs can tell plain thumbs from watched ones.
type SliderParts = PartsOf<typeof Slider>

const thumbView = (h: Html.H<never>, slider: SliderParts, index: number) => {
  const thumb = { index, id: String(index) }
  const input = slider
    .thumbInput(h.input, thumb)
    .attr("aria-label", `Thumb ${index + 1}`)
  if (index % 2) {
    countRender("watched")
    return slider
      .thumb(h.div.key(String(index)), thumb)
      .class("slider-thumb")
      .attr("data-value", String(slider.stateOf("thumb", thumb).thumbValue))
      .children(input)
  }
  countRender("plain")
  return slider
    .thumb(h.div.key(String(index)), thumb)
    .class("slider-thumb")
    .children(input)
}

const indicatorView = (h: Html.H<never>, slider: SliderParts) => {
  countRender("indicator")
  return slider.indicator(h.div).class("slider-indicator")
}

function fixture() {
  const values = perfThumbs(perfSize())
  return Html.component({
    name: "Fixture",
    model: Schema.Null,
    message: Schema.Never,
  }).make({
    init: () => null,
    update: ($) => $.model,
    view: (h) =>
      h.div.class("fixture").children(
        h.button("Before"),
        Slider(h, {
          props: { defaultValue: values, max: 1000 },
          view: (slider) =>
            slider.root(h.div).children(
              slider
                .control(h.div)
                .class("slider-control is-wide")
                .children(
                  slider
                    .track(h.div)
                    .class("slider-track")
                    .children(
                      slider.lazy(h, indicatorView),
                      ...values.map((_, index) =>
                        slider.lazy(h, thumbView, index)
                      )
                    )
                ),
              slider.input(h.input)
            ),
        }),
        h.button("After")
      ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
