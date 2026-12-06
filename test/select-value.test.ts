import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Effect, Schema } from "effect"
import { expect, it } from "vitest"
import { Field } from "../src/field"
import { contents } from "../src/primitive"
import {
  ConnectedSelect,
  createSelectController,
  Select,
  type SelectValueState,
} from "../src/select"
import { Tooltip } from "../src/tooltip"
import { mounted, tick } from "./helpers"

// What Solid's class, style and render callbacks read, as attributes, with
// placeholder state while the connected value has none.
const fromState = (state: SelectValueState | undefined) => {
  const shown = state ?? {
    value: null,
    label: "",
    labels: [],
    placeholder: true,
  }
  return {
    class: `value-${shown.label.toLowerCase()}`,
    style: `--labels:${shown.labels.length}`,
    "data-labels": String(shown.labels.length),
    "data-value": shown.value === null ? "empty" : "selected",
    "data-placeholder": String(shown.placeholder),
  }
}

it.each([false, true])(
  "an external value follows its controller after rendering with placeholder state, custom children: %s",
  (customChildren) => {
    const controller = createSelectController<string>()
    const Page = Html.component({
      name: "Page",
      model: Schema.Boolean,
      message: Schema.TaggedUnion({ Connected: {} }),
    }).make({
      init: () => false,
      update: () => true,
      view: (h, connected) =>
        h.div(
          h.button
            .class("connect")
            .on("click", () => ({ _tag: "Connected" as const }))
            .children("Connect"),
          ConnectedSelect(h, {
            key: "trigger",
            props: { controller },
            view: (remote) => {
              const state = remote.stateOf("value")
              return remote.trigger(h.button).children(
                remote
                  .value(h.span)
                  .attrs(fromState(state))
                  .children(
                    customChildren
                      ? `Choices: ${state?.labels.join(", ") || "none"}`
                      : state && !state.placeholder
                        ? state.label
                        : "Pick"
                  )
              )
            },
          }),
          connected
            ? Select(h, {
                key: "select",
                props: {
                  controller,
                  items: ["Apple", "Pear"],
                  defaultValue: "Apple",
                },
                view: () => contents(h),
              })
            : null
        ),
    })
    return mounted(Page, (app) =>
      Effect.gen(function* () {
        const value = () => app.querySelector<HTMLSpanElement>("button span")!
        expect(value().textContent).toBe(
          customChildren ? "Choices: none" : "Pick"
        )
        expect(value().className).toBe("value-")
        expect(value().style.getPropertyValue("--labels")).toBe("0")
        expect(value().dataset).toMatchObject({
          labels: "0",
          value: "empty",
          placeholder: "true",
        })

        app.querySelector<HTMLElement>(".connect")!.click()
        yield* tick
        expect(value().textContent).toBe(
          customChildren ? "Choices: Apple" : "Apple"
        )
        expect(value().className).toBe("value-apple")
        expect(value().style.getPropertyValue("--labels")).toBe("1")
        expect(value().dataset).toMatchObject({
          labels: "1",
          value: "selected",
          placeholder: "false",
        })

        controller.setValue("Pear")
        yield* tick
        expect(value().textContent).toBe(
          customChildren ? "Choices: Pear" : "Pear"
        )
        expect(value().className).toBe("value-pear")
      })
    )
  }
)

const still = (view: (h: Html.H<never>) => unknown) =>
  Html.component({
    name: "App",
    model: Schema.Null,
    message: Schema.Never,
  }).make({
    init: () => null,
    update: ($) => $.model,
    view: view as never,
  })

const Next = UiSchema.TaggedEnum({ Next: {} })

// An app whose view takes a step that `.next` moves on.
const stepping = (view: (h: Html.H<any>, step: number) => unknown) =>
  Html.component({
    name: "Stepping",
    model: Schema.Number,
    message: Next,
  }).make({
    init: () => 0,
    update: ($) => $.model + 1,
    view: (h, step) =>
      h.div.children(
        h.button
          .class("next")
          .on("click", () => Next.Next())
          .children("Next"),
        view(h, step) as never
      ),
  })

it.each([false, true])(
  "a named select's trigger in a field is named by the field's label once mounted, field outside: %s",
  (fieldOutside) =>
    mounted(
      still((h) =>
        Field(h, {
          view: (field) =>
            field.root(h.div).children(
              field.label(h.label).children("Fruit"),
              Select(h, {
                props: { items: ["apple", "banana"] },
                view: (select) =>
                  contents(h).children(
                    fieldOutside
                      ? field.control(
                          select.trigger(h.button, { named: true })
                        )
                      : select.trigger(field.control(h.button), {
                          named: true,
                        })
                  ),
              })
            ),
        })
      ),
      (app) =>
        Effect.gen(function* () {
          yield* tick
          expect(
            app.querySelector("button")!.getAttribute("aria-labelledby")
          ).toBe(app.querySelector("label")!.id)
        })
    )
)

it("a select's trigger keeps its own label in a field with no label once mounted", () =>
  mounted(
    still((h) =>
      Field(h, {
        view: (field) =>
          field.root(h.div).children(
            Select(h, {
              view: (select) =>
                select
                  .root(h.div)
                  .children(
                    select.label(h.span).children("Fruit"),
                    select.trigger(field.control(h.button)).children("Pick")
                  ),
            })
          ),
      })
    ),
    (app) =>
      Effect.gen(function* () {
        yield* tick
        expect(
          app.querySelector("button")!.getAttribute("aria-labelledby")
        ).toBe(app.querySelector("span")!.id)
      })
  ))

it("a select's trigger lets go of a field label removed after mount", () =>
  mounted(
    stepping((h, step) =>
      Field(h, {
        view: (field) =>
          field.root(h.div).children(
            step === 0
              ? field.label(h.label).class("field-label").children("Field")
              : null,
            Select(h, {
              view: (select) =>
                select
                  .root(h.div)
                  .children(
                    select.label(h.span).children("Select"),
                    field
                      .control(select.trigger(h.button))
                      .class("trigger")
                      .children("Pick")
                  ),
            })
          ),
      })
    ),
    (app) =>
      Effect.gen(function* () {
        const trigger = app.querySelector(".trigger")!
        const removed = app.querySelector(".field-label")!.id
        app.querySelector<HTMLElement>(".next")!.click()
        yield* tick
        expect(app.querySelector(".trigger")).toBe(trigger)
        expect(app.querySelector(".field-label")).toBeNull()
        expect(
          trigger.getAttribute("aria-labelledby")?.split(" ") ?? []
        ).not.toContain(removed)
      })
  ))

it("a select's trigger in a field keeps the author's aria-label", () =>
  mounted(
    still((h) =>
      Field(h, {
        view: (field) =>
          field.root(h.div).children(
            field.label(h.label).children("Field"),
            Select(h, {
              view: (select) =>
                select
                  .root(h.div)
                  .children(
                    select
                      .trigger(
                        field.control(
                          h.button.attr("aria-label", "Author's name")
                        )
                      )
                      .children("Pick")
                  ),
            })
          ),
      })
    ),
    (app) =>
      Effect.gen(function* () {
        yield* tick
        const trigger = app.querySelector("button")!
        const named = (trigger.getAttribute("aria-labelledby") ?? "")
          .split(" ")
          .map((id) => document.getElementById(id)?.textContent ?? "")
          .join(" ")
          .trim()
        expect(named || trigger.getAttribute("aria-label")).toBe(
          "Author's name"
        )
      })
  ))

it("a select's trigger keeps an author reference to two fields' labels", () =>
  mounted(
    still((h) =>
      Field(h, {
        view: (group) =>
          group.root(h.div).children(
            group.label(h.label).class("group").children("Shipping address"),
            group.control(h.input),
            Field(h, {
              view: (region) =>
                region.root(h.div).children(
                  region.label(h.label).class("local").children("State"),
                  Select(h, {
                    view: (select) =>
                      select
                        .trigger(
                          region.control(
                            h.button.attr(
                              "aria-labelledby",
                              `${group.api.id}-label ${region.api.id}-label`
                            )
                          )
                        )
                        .children("Choose a state"),
                  })
                ),
            })
          ),
      })
    ),
    (app) =>
      Effect.gen(function* () {
        yield* tick
        const group = app.querySelector(".group")!.id
        const local = app.querySelector(".local")!.id
        expect(
          app.querySelector("button")!.getAttribute("aria-labelledby")
        ).toBe(`${group} ${local}`)
      })
  ))

it("a select's trigger named by its own label stays so inside a label tooltip's trigger", () =>
  mounted(
    still((h) =>
      Select(h, {
        props: { items: ["apple", "banana"] },
        view: (select) =>
          select.root(h.div).children(
            select.label(h.span).class("select").children("Pick"),
            Tooltip(h, {
              props: { type: "label" },
              view: (tip) =>
                contents(h).children(
                  select.trigger(tip.trigger(h.button)).children("Choose")
                ),
            })
          ),
      })
    ),
    (app) =>
      Effect.gen(function* () {
        yield* tick
        expect(
          app.querySelector("button")!.getAttribute("aria-labelledby")
        ).toBe(app.querySelector(".select")!.id)
      })
  ))

it("a named select's trigger as a field's control is the label's target once mounted", () =>
  mounted(
    still((h) =>
      Field(h, {
        view: (field) =>
          field.root(h.div).children(
            field.label(h.label).children("Fruit"),
            Select(h, {
              props: { items: ["apple", "banana"] },
              view: (select) =>
                contents(h).children(
                  field.control(select.trigger(h.button, { named: true }))
                ),
            })
          ),
      })
    ),
    (app) =>
      Effect.gen(function* () {
        yield* tick
        const label = app.querySelector("label")!
        const button = app.querySelector("button")!
        expect(button.id).toBeTruthy()
        expect(label.htmlFor).toBe(button.id)
        expect(button.getAttribute("aria-labelledby")).toBe(label.id)
      })
  ))
