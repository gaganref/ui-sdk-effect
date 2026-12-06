import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { HoverCard } from "@gaganref/ui-sdk-effect/hover-card"
import { Popover } from "@gaganref/ui-sdk-effect/popover"
import { contents } from "@gaganref/ui-sdk-effect/primitive"
import { Tooltip } from "@gaganref/ui-sdk-effect/tooltip"
import { Schema } from "effect"
import {
  describeChange,
  hoverPopupsFixture as f,
} from "tests/fixtures/hover-popups.ts"
import { mountEffect } from "../../effect/mount"

const FixtureMessage = UiSchema.TaggedEnum({
  Changed: { change: Schema.String },
})

// The event a change's details carry.
type Details = { readonly event?: Event }

// What an open or a payload change reports, or nothing for a close.
function changeOf(
  component: string,
  event: { readonly _tag: string; readonly args: readonly unknown[] }
) {
  const [value, details] = event.args as [unknown, Details]
  if (event._tag === "OpenChange") {
    return value
      ? FixtureMessage.Changed({
          change: describeChange(component, "open", details.event),
        })
      : undefined
  }
  if (event._tag === "PayloadChange") {
    return FixtureMessage.Changed({
      change: describeChange(component, `payload ${value}`, details.event),
    })
  }
  return undefined
}

function fixture() {
  return Html.component({
    name: "Fixture",
    model: Schema.String,
    message: FixtureMessage,
  }).make({
    init: () => "",
    update: (_$, message) =>
      FixtureMessage.match(message, { Changed: ({ change }) => change }),
    view: (h, change) =>
      h.div.class("fixture").children(
        h.button("Before"),
        Tooltip(h, {
          props: { delay: 0 },
          onEmit: (event) => changeOf("tooltip", event),
          view: (tooltip) =>
            contents(h).children(
              // Triggers of one tooltip are told apart by their ids.
              ...f.days.map((day) =>
                tooltip
                  .trigger(h.button.key(day), {
                    id: `tooltip-trigger-${day.toLowerCase()}`,
                    payload: day.toLowerCase(),
                  })
                  .children(day)
              ),
              tooltip.present("content")
                ? tooltip
                    .content(h.div)
                    .class("tooltip")
                    .children(
                      `Tip for ${String(tooltip.stateOf("content").payload)}`
                    )
                : null
            ),
        }),
        HoverCard(h, {
          props: { delay: 0, closeDelay: 0 },
          onEmit: (event) => changeOf("hover card", event),
          view: (card) =>
            contents(h).children(
              ...f.people.map((person) =>
                card
                  .trigger(h.a.key(person), {
                    id: `hover-card-trigger-${person.toLowerCase()}`,
                    payload: person.toLowerCase(),
                  })
                  .attr("href", `#${person}`)
                  .children(person)
              ),
              card.present("content")
                ? card
                    .content(h.div)
                    .class("hover-card")
                    .children(
                      `Card for ${String(card.stateOf("content").payload)}`
                    )
                : null
            ),
        }),
        Popover(h, {
          props: { openOnHover: true, delay: 0, closeDelay: 0 },
          onEmit: (event) => changeOf("popover", event),
          view: (popover) => {
            const content = popover
              .content(h.div)
              .class("popup")
              .children(f.popover.content)
            return contents(h).children(
              popover.trigger(h.button).children(f.popover.trigger),
              popover.present("content")
                ? popover.present("viewport")
                  ? popover.viewport(h.div).children(content)
                  : content
                : null
            )
          },
        }),
        h.output
          .attrs({ role: "status", "aria-label": "Last change" })
          .children(change)
      ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
