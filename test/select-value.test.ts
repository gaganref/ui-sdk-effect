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

type Naming = {
  name: string
  fieldLabel: boolean
  selectLabel: boolean
  author?: Record<string, string>
  named: "field" | "select" | "author" | null
}

const namings: Naming[] = [
  { name: "both labels", fieldLabel: true, selectLabel: true, named: "field" },
  {
    name: "a field label",
    fieldLabel: true,
    selectLabel: false,
    named: "field",
  },
  {
    name: "a select label",
    fieldLabel: false,
    selectLabel: true,
    named: "select",
  },
  { name: "no label", fieldLabel: false, selectLabel: false, named: null },
  {
    name: "no label and the author's aria-label",
    fieldLabel: false,
    selectLabel: false,
    author: { "aria-label": "Fruit" },
    named: null,
  },
  {
    name: "a field label and the author's aria-labelledby",
    fieldLabel: true,
    selectLabel: true,
    author: { "aria-labelledby": "mine" },
    named: "author",
  },
]

it.each(namings)(
  "a select's trigger in a field with $name is named once mounted",
  ({ fieldLabel, selectLabel, author = {}, named }) =>
    mounted(
      Html.component({
        name: "App",
        model: Schema.Null,
        message: Schema.Never,
      }).make({
        init: () => null,
        update: ($) => $.model,
        view: (h) =>
          h.div.children(
            h.span.attr("id", "mine").children("Mine"),
            Field(h, {
              view: (field) =>
                field.root(h.div).children(
                  fieldLabel
                    ? field.label(h.label).class("field").children("Fruit")
                    : null,
                  Select(h, {
                    props: { items: ["apple", "banana"] },
                    view: (select) =>
                      select.root(h.div).children(
                        selectLabel
                          ? select
                              .label(h.span)
                              .class("select")
                              .children("Pick")
                          : null,
                        select
                          .trigger(field.control(h.button.attrs(author)))
                          .children("Choose")
                      ),
                  })
                ),
            })
          ),
      }),
      (app) =>
        Effect.gen(function* () {
          yield* tick
          const trigger = app.querySelector("button")!
          const ids = {
            field: app.querySelector(".field")?.id,
            select: app.querySelector(".select")?.id,
            author: "mine",
          }
          expect(trigger.getAttribute("aria-labelledby")).toBe(
            named ? ids[named] : null
          )
          if (author["aria-label"]) {
            expect(trigger.getAttribute("aria-label")).toBe(
              author["aria-label"]
            )
          }
        })
    )
)

it("a select's trigger named by its own label stays so inside a label tooltip's trigger", () =>
  mounted(
    Html.component({
      name: "App",
      model: Schema.Null,
      message: Schema.Never,
    }).make({
      init: () => null,
      update: ($) => $.model,
      view: (h) =>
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
        }),
    }),
    (app) =>
      Effect.gen(function* () {
        yield* tick
        expect(
          app.querySelector("button")!.getAttribute("aria-labelledby")
        ).toBe(app.querySelector(".select")!.id)
      })
  ))
