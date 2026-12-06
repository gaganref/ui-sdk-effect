import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Checkbox } from "@gaganref/ui-sdk-effect/checkbox"
import { Label } from "@gaganref/ui-sdk-effect/label"
import { NumberInput } from "@gaganref/ui-sdk-effect/number-input"
import { RadioGroup, type RadioGroupOptions } from "@gaganref/ui-sdk-effect/radio"
import { Slider } from "@gaganref/ui-sdk-effect/slider"
import { Schema } from "effect"
import { labelFixture } from "tests/fixtures/label.ts"
import { mountEffect } from "../../effect/mount"

const { email, plan, volume, terms, region, delivery, quantity } = labelFixture

const FixtureMessage = UiSchema.TaggedEnum({
  Shown: {},
})

function fixture() {
  return Html.component({
    name: "Fixture",
    model: Schema.Boolean,
    message: FixtureMessage,
  }).make({
    init: () => false,
    update: (_$, message) =>
      FixtureMessage.match(message, {
        Shown: () => true,
      }),
    view: (h, shown) => {
      const label = (text: string, control?: string) =>
        Label(h, {
          key: text,
          view: (label) => {
            const root = label.root(h.label)
            return (control ? root.attr("for", control) : root).children(text)
          },
        })
      // Each radio is its button, then the hidden native radio the form reads.
      const group = (
        { id, items }: typeof plan | typeof region,
        props: RadioGroupOptions,
        named?: string
      ) =>
        RadioGroup(h, {
          key: id,
          props,
          view: (radios) => {
            const root = radios.group(h.div).attr("id", id).class("radio-group")
            return (named ? root.attr("aria-label", named) : root).children(
              ...items.flatMap(({ value, label }) => [
                radios
                  .root(h.button.key(value), { value })
                  .class("radio")
                  .children(label),
                radios.input(h.input.key(`${value}-input`), { value }),
              ])
            )
          },
        })
      return h.div.class("fixture").children(
        h.button("Before"),
        label(email.label, email.id),
        h.input.attr("id", email.id),
        label(plan.label, plan.id),
        group(plan, { defaultValue: plan.defaultValue }),
        label(volume.label, volume.id),
        Slider(h, {
          props: { defaultValue: volume.defaultValue },
          view: (slider) => {
            // Thumbs are told apart by their index.
            const thumb = { index: 0, id: "0" }
            return slider
              .root(h.div)
              .attr("id", volume.id)
              .class("slider")
              .children(
                slider.control(h.div).children(
                  slider
                    .track(h.div)
                    .class("slider-track")
                    .children(
                      slider
                        .thumb(h.span, thumb)
                        .class("slider-thumb")
                        .children(slider.thumbInput(h.input, thumb))
                    )
                ),
                slider.input(h.input)
              )
          },
        }),
        // The checkbox's button and its hidden input sit inside the label.
        Checkbox(h, {
          view: (checkbox) =>
            Label(h, {
              view: (label) =>
                label
                  .root(h.label)
                  .children(
                    checkbox.root(h.button).class("checkbox"),
                    checkbox.input(h.input),
                    terms.label
                  ),
            }),
        }),
        label(region.label, region.id),
        group(region, { disabled: true }),
        label(delivery.label, delivery.id),
        group(delivery, {}, delivery.name),
        label(quantity.label, quantity.id),
        shown
          ? NumberInput(h, {
              props: { defaultValue: quantity.defaultValue },
              view: (input) =>
                input
                  .root(h.div)
                  .attr("id", quantity.id)
                  .children(input.control(h.input), input.hiddenInput(h.input)),
            })
          : h.button
              .on("click", () => FixtureMessage.Shown())
              .children(quantity.show),
        h.button("After")
      )
    },
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
