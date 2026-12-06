import { Html } from "effect/ui/html"
import type { PartsOf } from "@gaganref/ui-sdk-effect/primitive"
import { Waterfall } from "@gaganref/ui-sdk-effect/waterfall"
import { Schema } from "effect"
import { countRender, mountWhenAsked, perfSize } from "tests/fixtures/perf.ts"
import { flatWaterfall, longTrace } from "tests/fixtures/waterfall.ts"
import { mountEffect } from "../../effect/mount"

// A trace of N requests of two spans each, every row rendered and collapsed,
// for the count gates. A row and its bar count a render each time they're
// built, lazily, again only when what the row read of its parts changed.
type WaterfallParts = PartsOf<typeof Waterfall>
type Span = ReturnType<typeof flatWaterfall>[number]

const rowView = (h: Html.H<never>, waterfall: WaterfallParts, span: Span) => {
  const row = { value: span.value }
  countRender("row")
  countRender("bar")
  return waterfall
    .row(h.div.key(span.value), row)
    .children(
      waterfall
        .rowHeader(h.div, row)
        .children(
          span.children ? waterfall.indicator(h.span, row) : null,
          span.label
        ),
      waterfall.cell(h.div, row).children(span.status),
      waterfall.bar(h.div, row)
    )
}

function fixture() {
  const trace = longTrace(perfSize(200))
  const spans = flatWaterfall(trace)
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
        Waterfall(h, {
          props: { items: trace },
          view: (waterfall) =>
            waterfall
              .root(h.div)
              .attr("aria-label", "Long trace")
              .children(
                ...spans.map((span) => waterfall.lazy(h, rowView, span))
              ),
        }),
        h.button("After")
      ),
  })
}

function mount(root: HTMLElement) {
  mountWhenAsked(root, (target) => void mountEffect(fixture(), target))
}

export { fixture, mount }
