import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { createWaterfallController, Waterfall } from "@gaganref/ui-sdk-effect/waterfall"
import { Schema } from "effect"
import {
  describeWaterfall,
  flatWaterfall,
  waterfallFixture,
  waterfallOptions,
} from "tests/fixtures/waterfall.ts"
import { mountEffect } from "../../effect/mount"

const spans = flatWaterfall(waterfallFixture.items)

const FixtureModel = Schema.Struct({
  action: Schema.String,
  range: Schema.optional(Schema.Tuple([Schema.Number, Schema.Number])),
})

const FixtureMessage = UiSchema.TaggedEnum({
  Acted: { action: Schema.String },
  Zoomed: {},
})

function fixture() {
  const controller = createWaterfallController()
  const { cancel, range, ...options } = waterfallOptions()

  // Cancels expanding the row the URL names. A canceled change emits nothing.
  const onExpandedChange = (
    expanded: string[],
    details: { cancel: () => void }
  ) => {
    if (cancel && expanded.includes(cancel) && !controller.isExpanded(cancel)) {
      details.cancel()
    }
  }

  return Html.component({
    name: "Fixture",
    model: FixtureModel,
    message: FixtureMessage,
  }).make({
    init: () => ({ action: "", ...(range && { range }) }),
    update: ($, message) =>
      FixtureMessage.match(message, {
        Acted: ({ action }) => $.evolve({ action }),
        Zoomed: () => $.evolve({ range: [500, 1000] as const }),
      }),
    view: (h, model) =>
      h.div.class("fixture").children(
        h.button("Before"),
        Waterfall(h, {
          props: {
            items: waterfallFixture.items,
            controller,
            range: model.range as [number, number] | undefined,
            ...options,
            onExpandedChange,
          },
          onEmit: (event) =>
            event._tag === "ValueChange"
              ? FixtureMessage.Acted({
                  action: describeWaterfall("selected", event.args[0]),
                })
              : event._tag === "ExpandedChange"
                ? FixtureMessage.Acted({
                    action: describeWaterfall("expanded", event.args[0]),
                  })
                : undefined,
          view: (waterfall) =>
            waterfall
              .root(h.div)
              .attr("aria-label", waterfallFixture.label)
              .children(
                waterfall.headerRow(h.div).children(
                  waterfall.columnHeader(h.div).children("Name"),
                  waterfall.columnHeader(h.div).children("Status"),
                  waterfall
                    .columnHeader(h.div)
                    .attr("aria-label", "Timeline")
                    .children(
                      waterfall.axis(h.div).children(
                        ...waterfall.stateOf("axis").ticks.map((tick) =>
                          waterfall
                            .tick(h.span.key(String(tick.time)), {
                              time: tick.time,
                            })
                            .children(
                              waterfall.stateOf("tick", {
                                time: tick.time,
                              }).label
                            )
                        )
                      ),
                      waterfall
                        .mark(h.span, { time: waterfallFixture.mark.time })
                        .children(waterfallFixture.mark.label)
                    )
                ),
                ...spans.map((span) => {
                  const row = { value: span.value }
                  return waterfall
                    .row(h.div.key(span.value), row)
                    .children(
                      waterfall
                        .rowHeader(h.div, row)
                        .children(
                          span.children
                            ? waterfall.indicator(h.span, row)
                            : null,
                          span.label
                        ),
                      waterfall.cell(h.div, row).children(span.status),
                      waterfall.bar(h.div, row)
                    )
                })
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
            controller.reveal("flags")
            return undefined
          })
          .children("Reveal flags"),
        h.button.on("click", () => FixtureMessage.Zoomed()).children("Zoom")
      ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
