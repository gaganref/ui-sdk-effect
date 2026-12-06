import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { createTimelineController, Timeline } from "@gaganref/ui-sdk-effect/timeline"
import { Schema } from "effect"
import {
  advance,
  timelineFixture as f,
  timelineOptions,
} from "tests/fixtures/timeline.ts"
import { mountEffect } from "../../effect/mount"

const TimelineEvent = Schema.Struct({
  value: Schema.String,
  title: Schema.String,
  dateTime: Schema.String,
  time: Schema.String,
  description: Schema.String,
  status: Schema.Literals(["complete", "current", "upcoming"]),
  link: Schema.optional(
    Schema.Struct({ label: Schema.String, href: Schema.String })
  ),
})

const FixtureMessage = UiSchema.TaggedEnum({
  Added: {},
  Reversed: {},
  Advanced: {},
})

function fixture() {
  const controller = createTimelineController()
  const options = timelineOptions()
  return Html.component({
    name: "Fixture",
    model: Schema.Array(TimelineEvent),
    message: FixtureMessage,
  }).make({
    init: () => f.events,
    update: ($, message) =>
      FixtureMessage.match(message, {
        Added: () => [f.added, ...$.model],
        Reversed: () => [...$.model].reverse(),
        Advanced: () => advance($.model),
      }),
    view: (h, events) =>
      h.div.class("fixture").children(
        h.button("Before"),
        Timeline(h, {
          props: { ...options, controller },
          view: (timeline) =>
            timeline
              .root(h.div)
              .class("timeline")
              .attr("aria-label", f.label)
              .children(
                ...events.map((event) => {
                  // Parts inside an item take its value and status, which
                  // the other adapters read from the item around them.
                  const item = { value: event.value, status: event.status }
                  return timeline
                    .item(h.div.key(event.value), item)
                    .children(
                      timeline.marker(h.div, item),
                      timeline.connector(h.div, item),
                      timeline.title(h.div, item).children(event.title),
                      timeline
                        .time(h.time, item)
                        .attr("datetime", event.dateTime)
                        .children(event.time),
                      timeline
                        .description(h.div, item)
                        .children(event.description),
                      event.link
                        ? h.a
                            .attr("href", event.link.href)
                            .children(event.link.label)
                        : null
                    )
                })
              ),
        }),
        h.button("After"),
        h.button
          .on("click", () => FixtureMessage.Added())
          .children("Add Event"),
        h.button
          .on("click", () => FixtureMessage.Reversed())
          .children("Reverse"),
        h.button
          .on("click", () => {
            controller.focus("shipped")
            return undefined
          })
          .children("Focus Current"),
        h.button
          .on("click", () => FixtureMessage.Advanced())
          .children("Advance")
      ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
