import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import {
  Calendar,
  type CalendarValue,
  createCalendarController,
} from "@gaganref/ui-sdk-effect/calendar"
import { Schema } from "effect"
import {
  calendarAction,
  calendarFixture as f,
  calendarOptions,
} from "tests/fixtures/calendar.ts"
import { mountEffect } from "../../effect/mount"

type H = Html.H<typeof FixtureMessage.Type>
type Parts = Parameters<NonNullable<Parameters<typeof Calendar>[1]["view"]>>[0]

const Value = Schema.NullOr(
  Schema.Union([Schema.String, Schema.Array(Schema.String)])
)

const FixtureModel = Schema.Struct({
  action: Schema.String,
  value: Value,
  month: Schema.String,
})

const FixtureMessage = UiSchema.TaggedEnum({
  ChangedValue: { value: Value, reason: Schema.String },
  ChangedMonth: { month: Schema.String, reason: Schema.String },
})

// A month's table: its weekdays, then its weeks of days, as every adapter's
// grid renders them by default.
function grid(h: H, calendar: Parts, offset: number) {
  const props = { offset, id: String(offset) }
  const state = calendar.stateOf("grid", props)
  return calendar
    .grid(h.table.key(String(offset)), props)
    .class("calendar-grid")
    .children(
      h.thead.children(
        calendar.weekdays(h.tr, { id: String(offset) }).children(
          ...state.weekdays.map((weekday, index) => {
            const part = { index, id: `${offset}-${index}` }
            return calendar
              .weekday(h.th.key(String(weekday)), part)
              .attr("scope", "col")
              .children(calendar.stateOf("weekday", part).label)
          })
        )
      ),
      h.tbody.children(
        ...state.weeks.map((week, index) =>
          calendar
            .week(h.tr.key(week[0]!.date), { id: `${offset}-${index}` })
            .children(
              ...week.map((cell) => {
                if (cell.hidden) {
                  return h.td.key(cell.date)
                }
                const day = { value: cell.date, offset }
                return calendar
                  .day(h.td.key(cell.date), day)
                  .children(calendar.stateOf("day", day).label)
              })
            )
        )
      )
    )
}

// A select's options, with the core writing which one is selected.
function selectOptions(
  h: H,
  options: ReadonlyArray<{ value: number; label: string; disabled?: boolean }>
) {
  return options.map((option) =>
    h.option
      .key(String(option.value))
      .attr("value", String(option.value))
      .disabled(!!option.disabled)
      .children(option.label)
  )
}

// Everything read from the URL, and the controller, is made once per page or
// server render.
function fixture() {
  const controller = createCalendarController()
  const { controlled, selects, lang, defaultValue, defaultMonth, ...options } =
    calendarOptions()
  return Html.component({
    name: "Fixture",
    model: FixtureModel,
    message: FixtureMessage,
  }).make({
    init: () => ({
      action: "",
      value: defaultValue,
      month: defaultMonth ?? f.today.slice(0, 7),
    }),
    update: ($, message) =>
      FixtureMessage.match(message, {
        ChangedValue: ({ value, reason }) =>
          $.evolve({
            value,
            action: calendarAction("value", value, reason),
          }),
        ChangedMonth: ({ month, reason }) =>
          $.evolve({
            month,
            action: calendarAction("month", month, reason),
          }),
      }),
    view: (h, model) =>
      h.div
        .class("fixture")
        .attr("lang", lang)
        .children(
          h.button("Before"),
          Calendar(h, {
            props: {
              today: f.today,
              controller,
              ...options,
              ...(controlled
                ? {
                    value: model.value as CalendarValue,
                    month: model.month,
                  }
                : { defaultValue, defaultMonth }),
            },
            onEmit: (event) => {
              switch (event._tag) {
                case "ValueChange":
                  return FixtureMessage.ChangedValue({
                    value: event.args[0],
                    reason: event.args[1].reason,
                  })
                case "MonthChange":
                  return FixtureMessage.ChangedMonth({
                    month: event.args[0],
                    reason: event.args[1].reason,
                  })
                default:
                  return undefined
              }
            },
            view: (calendar) =>
              calendar
                .root(h.div)
                .class("calendar")
                .children(
                  h.div
                    .class("calendar-header")
                    .children(
                      calendar
                        .previous(h.button)
                        .class("calendar-step")
                        .children("‹"),
                      calendar
                        .heading(h.h2)
                        .class("calendar-heading")
                        .children(calendar.stateOf("heading").label),
                      selects
                        ? calendar
                            .monthSelect(h.select)
                            .children(
                              ...selectOptions(
                                h,
                                calendar.stateOf("month-select").options
                              )
                            )
                        : null,
                      selects
                        ? calendar
                            .yearSelect(h.select)
                            .children(
                              ...selectOptions(
                                h,
                                calendar.stateOf("year-select").options
                              )
                            )
                        : null,
                      calendar
                        .next(h.button)
                        .class("calendar-step")
                        .children("›")
                    ),
                  h.div
                    .class("calendar-months")
                    .children(
                      ...Array.from(
                        { length: options.months ?? 1 },
                        (_, offset) => grid(h, calendar, offset)
                      )
                    )
                ),
          }),
          h.button
            .on("click", () => {
              controller.focus(f.controller.date)
              return undefined
            })
            .children(f.controller.label),
          h.button("After"),
          h.output
            .attrs({ role: "status", "aria-label": "Last action" })
            .children(model.action)
        ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
