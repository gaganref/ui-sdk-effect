import { Html } from "effect/ui/html"
import { Schema } from "effect"
import { expect, test } from "vitest"
import { Collapsible } from "../src/collapsible"
import { Field } from "../src/field"
import { Input } from "../src/input"
import { renderToString } from "./helpers"

type H = Html.H<never>
type FieldParts = Parameters<
  NonNullable<Parameters<typeof Field>[1]["view"]>
>[0]

const page = (invalid: boolean, view: (h: H, field: FieldParts) => unknown) =>
  renderToString(
    Html.component({
      name: "Page",
      model: Schema.Null,
      message: Schema.Never,
    }).make({
      init: () => null,
      update: ($) => $.model,
      view: (h) =>
        Field(h, {
          props: { name: "email", invalid },
          view: (field) => view(h, field) as never,
        }),
    })
  )

const input = (h: H, field: FieldParts) =>
  Input(h, { view: (input) => input.root(field.control(h.input)) })

// A field with every part but `missing`, its input written the usual way.
const without = (
  missing: "label" | "description" | "error",
  invalid: boolean
) =>
  page(invalid, (h, field) =>
    field
      .root(h.div)
      .children(
        missing === "label" ? null : field.label(h.label).children("Email"),
        input(h, field),
        missing === "description"
          ? null
          : field.description(h.p).children("We never share it."),
        missing === "error"
          ? null
          : field.error(h.div).children("This email bounced.")
      )
  )

// The ids the input's `name` attribute points at that no element has.
const dangling = (html: string, name: string) => {
  const ids = new Set(
    [...html.matchAll(/\sid="([^"]+)"/g)].map(([, id]) => id)
  )
  const tag = html.match(/<input[^>]*>/)![0]
  const refs = tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1]
  return (refs?.split(" ") ?? []).filter((id) => !ids.has(id))
}

// Fails: until a field binds in a page, @ui-sdk/core 0.1.0-beta.24 names the
// label, description and error by the ids they would get, rendered or not
// (`references` in components/field/field-attrs.js). A server never binds.
test.fails.each([
  ["description", "aria-describedby", false],
  ["label", "aria-labelledby", false],
  ["error", "aria-describedby", true],
] as const)(
  "a field with no %s renders no %s to it",
  async (missing, name, invalid) => {
    expect(dangling(await without(missing, invalid), name)).toEqual([])
  }
)

// This description renders after the control's attributes are made, so a fix
// that leaves out parts not yet rendered would drop it.
test("a description in a later component is still named", async () => {
  const html = await page(false, (h, field) =>
    field.root(h.div).children(
      input(h, field),
      Collapsible(h, {
        view: (collapsible) =>
          collapsible
            .root(h.div)
            .children(field.description(h.p).children("We never share it.")),
      })
    )
  )
  const description = html.match(/<p[^>]*\sid="([^"]+)"/)![1]
  expect(html).toMatch(
    new RegExp(`<input[^>]*aria-describedby="${description}"`)
  )
})
