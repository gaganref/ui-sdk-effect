import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { HoverCard } from "@gaganref/ui-sdk-effect/hover-card"
import { contents } from "@gaganref/ui-sdk-effect/primitive"
import { Schema } from "effect"
import {
  hoverCardContentOptions,
  hoverCardFixture,
  hoverCardOptions,
} from "tests/fixtures/hover-card.ts"
import { mountEffect } from "../../effect/mount"

const FixtureMessage = UiSchema.TaggedEnum({
  Acted: { action: Schema.String },
})

// Everything read from the URL is read once per page or server render.
function fixture() {
  const options = hoverCardOptions()
  const content = hoverCardContentOptions()
  const f = hoverCardFixture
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
        HoverCard(h, {
          props: options,
          onEmit: (event) =>
            event._tag === "OpenChange"
              ? FixtureMessage.Acted({
                  action: `${event.args[0] ? "open" : "close"}: ${event.args[1].reason}`,
                })
              : undefined,
          view: (card) =>
            contents(h).children(
              card.trigger(h.a).attr("href", f.href).children(f.trigger),
              card.present("content", content)
                ? card
                    .content(h.div, content)
                    .class("hover-card")
                    .children(
                      card.arrow(h.div).class("arrow"),
                      h.p.children(h.strong(f.name)),
                      h.p(f.bio),
                      h.a.attr("href", f.linkHref).children(f.link)
                    )
                : null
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
