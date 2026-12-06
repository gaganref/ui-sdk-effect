// @vitest-environment happy-dom
import { UiSchema } from "effect/ui"
import { BrowserHost, Html } from "effect/ui/html"
import { Effect, Schema } from "effect"
import { expect, test } from "vitest"
import { DatePicker } from "@gaganref/ui-sdk-effect/date-picker"
import { Menu } from "@gaganref/ui-sdk-effect/menu"
import { contents } from "@gaganref/ui-sdk-effect/primitive"
import { Select } from "@gaganref/ui-sdk-effect/select"

HTMLElement.prototype.showPopover ??= function () {}
HTMLElement.prototype.hidePopover ??= function () {}

const settle = Effect.promise(
  () => new Promise<void>((resolve) => setTimeout(resolve, 50))
)

const mounted = (
  component: unknown,
  check: (app: HTMLElement) => Effect.Effect<void>
) =>
  Effect.runPromise(
    Effect.scoped(
      Effect.gen(function* () {
        const app = document.body.appendChild(document.createElement("div"))
        yield* BrowserHost.mountEffect(component as never, {}, app)
        yield* settle
        yield* check(app)
        app.remove()
      })
    ) as Effect.Effect<void>
  )

const click = (app: HTMLElement, selector: string) => {
  const el = app.querySelector<HTMLElement>(selector)
  if (!el) throw new Error(`Nothing matches ${selector}`)
  el.click()
}

const Picked = UiSchema.TaggedEnum({
  Picked: { value: Schema.NullOr(Schema.String) },
})

test("a select's value lives in the parent's Model", () =>
  mounted(
    Html.component({
      name: "Fruit",
      model: Schema.NullOr(Schema.String),
      message: Picked,
    }).make({
      init: () => null,
      update: (_, message) => message.value,
      view: (h, fruit) =>
        Select(h, {
          props: { items: ["apple", "banana"], value: fruit },
          onEmit: (event) =>
            event._tag === "ValueChange"
              ? Picked.Picked({ value: event.args[0] as string | null })
              : undefined,
          view: (select) =>
            select
              .root(h.div)
              .children(
                select.trigger(h.button).class("trigger").children(fruit ?? "Pick"),
                select.present("content")
                  ? select.content(h.div).children(
                      select
                        .list(h.div)
                        .children(
                          ...["apple", "banana"].map((value) =>
                            select
                              .item(h.div.key(value), { value })
                              .class(value)
                              .children(value)
                          )
                        )
                    )
                  : null
              ),
        }),
    }),
    (app) =>
      Effect.gen(function* () {
        click(app, ".trigger")
        yield* settle
        click(app, ".banana")
        yield* settle
        expect(app.querySelector(".trigger")!.textContent).toBe("banana")
      })
  ))

const MenuMessage = UiSchema.TaggedEnum({
  SetOpen: { open: Schema.Boolean },
  Chose: { value: Schema.String },
})

test("a menu's open state and choice live in the parent's Model", () =>
  mounted(
    Html.component({
      name: "Actions",
      model: Schema.Struct({
        open: Schema.Boolean,
        chosen: Schema.NullOr(Schema.String),
      }),
      message: MenuMessage,
    }).make({
      init: () => ({ open: false, chosen: null }),
      update: ($, message) =>
        MenuMessage.match(message, {
          SetOpen: ({ open }) => ({ ...$.model, open }),
          Chose: ({ value }) => ({ ...$.model, chosen: value }),
        }),
      view: (h, model) =>
        h.div.children(
          h.output.children(model.chosen ?? "none"),
          Menu(h, {
            props: { open: model.open },
            onEmit: (event) =>
              event._tag === "OpenChange"
                ? MenuMessage.SetOpen({ open: event.args[0] as boolean })
                : undefined,
            view: (menu) =>
              contents(h).children(
                menu.trigger(h.button).class("trigger").children("Actions"),
                menu.present("content")
                  ? menu.content(h.div).children(
                      ...["copy", "paste"].map((value) =>
                        menu
                          .item(h.div.key(value))
                          .class(value)
                          .on("click", () => MenuMessage.Chose({ value }))
                          .children(value)
                      )
                    )
                  : null
              ),
          }),
        ),
    }),
    (app) =>
      Effect.gen(function* () {
        click(app, ".trigger")
        yield* settle
        expect(app.querySelector(".paste")).not.toBeNull()
        click(app, ".paste")
        yield* settle
        expect(app.querySelector("output")!.textContent).toBe("paste")
        expect(app.querySelector(".paste")).toBeNull()
      })
  ))

test("a date picker's value lives in the parent's Model", () =>
  mounted(
    Html.component({
      name: "Day",
      model: Schema.NullOr(Schema.String),
      message: Picked,
    }).make({
      init: () => null,
      update: (_, message) => message.value,
      view: (h, day) =>
        DatePicker(h, {
          props: { value: day, locale: "en-US", defaultMonth: "2026-10" },
          onEmit: (event) =>
            event._tag === "ValueChange"
              ? Picked.Picked({ value: event.args[0] as string | null })
              : undefined,
          view: (picker) => {
            const grid = picker.stateOf("grid", { offset: 0, id: "0" })
            return picker.root(h.div).children(
              h.output.children(day ?? "none"),
              picker.input(h.input),
              picker.trigger(h.button).class("open").children("Open"),
              picker.present("content")
                ? picker.content(h.div).children(
                    picker.grid(h.table.key("0"), { offset: 0, id: "0" }).children(
                      h.tbody.children(
                        ...grid.weeks.map((week, index) =>
                          picker
                            .week(h.tr.key(week[0]!.date), { id: `0-${index}` })
                            .children(
                              ...week.map((cell) =>
                                picker
                                  .day(h.td.key(cell.date), {
                                    value: cell.date,
                                    offset: 0,
                                  })
                                  .attr("data-date", cell.date)
                                  .children(String(Number(cell.date.slice(8))))
                              )
                            )
                        )
                      )
                    )
                  )
                : null
            )
          },
        }),
    }),
    (app) =>
      Effect.gen(function* () {
        click(app, ".open")
        yield* settle
        click(app, '[data-date="2026-10-14"]')
        yield* settle
        expect(app.querySelector("output")!.textContent).toBe("2026-10-14")
        expect(app.querySelector("input")!.value).toBe("10/14/2026")
      })
  ))
