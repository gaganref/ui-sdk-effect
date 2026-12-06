import { Html } from "effect/ui/html"
import { Effect, Schema } from "effect"
import { afterEach, expect, test, vi } from "vitest"
import { Calendar } from "../src/calendar"
import { DatePicker } from "../src/date-picker"
import { mounted, tick } from "./helpers"

afterEach(() => {
  vi.restoreAllMocks()
})

const Example = Html.component({
  name: "Example",
  model: Schema.Null,
  message: Schema.Never,
}).make({
  init: () => null,
  update: ($) => $.model,
  view: (h) =>
    Calendar(h, {
      props: { locale: "en-US", defaultMonth: "2026-11" },
      view: (calendar) => {
        const props = { offset: 0, id: "0" }
        const state = calendar.stateOf("grid", props)
        return calendar.root(h.div).children(
          calendar.next(h.button).children("Next"),
          calendar.grid(h.table.key("0"), props).children(
            h.tbody.children(
              ...state.weeks.map((week, index) =>
                calendar
                  .week(h.tr.key(week[0]!.date), { id: `0-${index}` })
                  .children(
                    ...week.map((cell) => {
                      const day = { value: cell.date, offset: 0 }
                      return calendar
                        .day(h.td.key(cell.date), day)
                        .children(calendar.stateOf("day", day).label)
                    })
                  )
              )
            )
          )
        )
      },
    }),
})

test("a week the next month shows too keeps its own part", async () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
  await mounted(Example, (app) =>
    Effect.gen(function* () {
      app.querySelector<HTMLElement>("[data-slot=calendar-next]")!.click()
      yield* tick
    })
  )
  expect(warn.mock.calls.flat().join("\n")).not.toContain("share the key")
})

test("a range date picker's inputs and hidden inputs are separate parts with no id", async () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
  const Range = Html.component({
    name: "Range",
    model: Schema.Null,
    message: Schema.Never,
  }).make({
    init: () => null,
    update: ($) => $.model,
    view: (h) =>
      DatePicker(h, {
        props: {
          mode: "range",
          locale: "en-US",
          name: "stay",
          defaultValue: ["2026-10-12", "2026-10-16"],
        },
        view: (picker) =>
          picker
            .root(h.div)
            .children(
              picker.input(h.input),
              picker.input(h.input, { end: true }),
              picker.hiddenInput(h.input),
              picker.hiddenInput(h.input, { end: true }),
              h.table.children(
                h.thead.children(
                  h.tr.children(
                    ...[0, 1, 2, 3, 4, 5, 6].map((index) =>
                      picker
                        .weekday(h.th.key(String(index)), { index })
                        .children(picker.stateOf("weekday", { index }).label)
                    )
                  )
                )
              )
            ),
      }),
  })
  await mounted(Range, (app) =>
    Effect.sync(() => {
      const inputs = [...app.querySelectorAll("input")]
      expect(inputs.map((input) => input.value)).toEqual([
        "10/12/2026",
        "10/16/2026",
        "2026-10-12",
        "2026-10-16",
      ])
      expect(
        [...app.querySelectorAll("th")].map((th) => th.textContent)
      ).toEqual(["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"])
    })
  )
  expect(warn.mock.calls.flat().join("\n")).not.toContain("share the key")
})
