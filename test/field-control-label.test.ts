import { Html } from "effect/ui/html"
import { Effect, Schema } from "effect"
import { describe, expect, test } from "vitest"
import { Field } from "../src/field"
import { Rating } from "../src/rating"
import { mounted } from "./helpers"

// A read-only rating as a field's control: its score's `aria-label` is the
// rating's, not the author's, so the field's label still names it. An
// `aria-label` the author gives keeps the field's label off.
const scored = (own?: string) =>
  Html.component({
    name: "Scored",
    model: Schema.Null,
    message: Schema.Never,
  }).make({
    init: () => null,
    update: ($) => $.model,
    view: (h) =>
      Field(h, {
        view: (field) =>
          field.root(h.div).children(
            field.label(h.label).children("Guest score"),
            Rating(h, {
              props: {
                value: 4.2,
                readOnly: true,
                getValueLabel: (value: number, max: number) =>
                  `Average rating: ${value} out of ${max}`,
              },
              view: (rating) => {
                const control = field.control(h.div)
                return rating.root(
                  own === undefined ? control : control.attr("aria-label", own)
                )
              },
            })
          ),
      }),
  })

const named = (app: HTMLElement) => {
  const label = app.querySelector('[data-slot="field-label"]')
  const control = app.querySelector('[data-slot="rating"]')
  return {
    label: label?.id,
    labelledBy: control?.getAttribute("aria-labelledby"),
    ariaLabel: control?.getAttribute("aria-label"),
  }
}

describe("a read-only rating as a field's control", () => {
  test("is named by the field's label over its score", () =>
    mounted(scored() as never, (app) =>
      Effect.sync(() => {
        const { label, labelledBy, ariaLabel } = named(app)
        expect(label).toBeTruthy()
        expect(labelledBy).toBe(label)
        expect(ariaLabel).toBe("Average rating: 4.2 out of 5")
      })
    ))

  test("is named by the author's own aria-label", () =>
    mounted(scored("Score from guests") as never, (app) =>
      Effect.sync(() => {
        const { labelledBy, ariaLabel } = named(app)
        expect(labelledBy).toBeNull()
        expect(ariaLabel).toBe("Score from guests")
      })
    ))
})
