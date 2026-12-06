import { Subscription, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Checkbox } from "@gaganref/ui-sdk-effect/checkbox"
import { Field, fieldOutside } from "@gaganref/ui-sdk-effect/field"
import { contents } from "@gaganref/ui-sdk-effect/primitive"
import { Effect, Schema, Stream } from "effect"
import {
  fieldChoiceCardFixture as f,
  fieldChoiceCardOptions,
} from "tests/fixtures/field.ts"
import { mountEffect } from "../../effect/mount"

const FixtureMessage = UiSchema.TaggedEnum({
  Ready: {},
})

type H = Html.H<typeof FixtureMessage.Type>
type Card = { name: string; title: string; description: string }

// A label outside any Field, which labels the checkbox it wraps the native way.
const outsideLabel = (h: H, key: string) =>
  fieldOutside(h.label.key(key), "label")

// A card: a label around a Field, whose root finds the checkbox inside it
// as its control and points it at the description.
function card(h: H, { name, title, description }: Card, ready: boolean) {
  return outsideLabel(h, name)
    .class("choice-card")
    .children(
      Field(h, {
        key: name,
        view: (field) =>
          field.root(h.div).children(
            ready
              ? Checkbox(h, {
                  props: { name },
                  view: (checkbox) =>
                    contents(h).children(
                      checkbox
                        .root(h.button)
                        .class("checkbox")
                        .children(
                          checkbox.present("indicator")
                            ? checkbox
                                .indicator(h.span)
                                .class("checkbox-indicator")
                            : null
                        ),
                      checkbox.input(h.input)
                    ),
                })
              : null,
            h.span(title),
            field.description(h.p).children(description)
          ),
      })
    )
}

function fixture() {
  const { alone, later } = fieldChoiceCardOptions()
  return Html.component({
    name: "Fixture",
    model: Schema.Boolean,
    message: FixtureMessage,
  }).make({
    init: () => false,
    update: (_$, message) =>
      FixtureMessage.match(message, { Ready: () => true }),
    // With `?later`, the last card's checkbox renders a moment after its label.
    subscriptions: ({ model: ready }) => [
      later &&
        !ready &&
        Subscription.make(
          "later",
          Stream.fromEffect(Effect.sleep(f.later.delay)).pipe(
            Stream.as(FixtureMessage.Ready())
          )
        ),
    ],
    view: (h, ready) =>
      h.div
        .class("fixture")
        .children(
          h.button("Before"),
          ...f.cards.map((entry) => card(h, entry, true)),
          later ? card(h, f.later, ready) : null,
          alone ? outsideLabel(h, "alone").children(f.alone) : null,
          h.button("After")
        ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
