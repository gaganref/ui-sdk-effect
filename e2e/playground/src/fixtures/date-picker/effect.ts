import { UiSchema, type View } from "effect/ui"
import { Html } from "effect/ui/html"
import { DatePicker, type DatePickerValue } from "@gaganref/ui-sdk-effect/date-picker"
import { Schema } from "effect"
import {
  datePickerAction,
  datePickerFixture as f,
  datePickerOptions,
} from "tests/fixtures/date-picker.ts"
import { mountEffect } from "../../effect/mount"

type Parts = Parameters<
  NonNullable<Parameters<typeof DatePicker>[1]["view"]>
>[0]

// What the trigger shows unless it has children, as the other adapters draw it.
function calendarIcon<Msg>(h: Html.H<Msg>) {
  return h.svg
    .attrs({
      width: "16",
      height: "16",
      viewBox: "0 0 16 16",
      fill: "none",
      stroke: "currentColor",
      "aria-hidden": "true",
    })
    .children(
      h.rect.attrs({ x: "2", y: "3", width: "12", height: "11", rx: "1.5" }),
      h.path.attrs({ d: "M2 6.5h12M5.5 1.5v3M10.5 1.5v3" })
    )
}

// One month's grid, a table, with its weekdays and weeks, as CalendarGrid
// renders it without children.
function calendarGrid<Msg>(
  h: Html.H<Msg>,
  picker: Parts,
  offset: number,
  className?: string
) {
  // Parts of a slot that renders more than once are told apart by their id.
  const id = String(offset)
  const grid = picker.stateOf("grid", { offset, id })
  return picker
    .grid(h.table.key(id), { offset, id })
    .class(className)
    .children(
      h.thead.children(
        picker.weekdays(h.tr, { id }).children(
          ...grid.weekdays.map((_weekday, index) => {
            const weekday = { index, id: `${offset}-${index}` }
            return picker
              .weekday(h.th.key(String(index)), weekday)
              .attr("scope", "col")
              .children(picker.stateOf("weekday", weekday).label)
          })
        )
      ),
      h.tbody.children(
        ...grid.weeks.map((week, index) =>
          picker
            .week(h.tr.key(week[0]!.date), { id: `${offset}-${index}` })
            .children(
              ...week.map((cell) =>
                cell.hidden
                  ? h.td.key(cell.date)
                  : picker
                      .day(h.td.key(cell.date), { value: cell.date, offset })
                      .children(
                        picker.stateOf("day", { value: cell.date, offset })
                          .label
                      )
              )
            )
        )
      )
    )
}

// The popup, inside the sheet's viewport while it presents as one.
function popup<Msg>(
  h: Html.H<Msg>,
  picker: Parts,
  content: View.Content<Msg, any>
) {
  return picker.present("content")
    ? picker.present("viewport")
      ? picker.viewport(h.div).children(content)
      : content
    : null
}

// The popup's body when it has no children: Previous, the heading and Next,
// and a grid for each month shown.
function calendar<Msg>(h: Html.H<Msg>, picker: Parts): View.Children<Msg> {
  return [
    h.div.children(
      picker.previous(h.button).children("‹"),
      picker.heading(h.h2).children(picker.stateOf("heading").label),
      picker.next(h.button).children("›")
    ),
    ...Array.from({ length: picker.state.months }, (_, offset) =>
      calendarGrid(h, picker, offset)
    ),
  ]
}

// The hidden inputs the ISO dates submit with, one for each end of a range.
function hiddenInputs<Msg>(
  h: Html.H<Msg>,
  picker: Parts,
  names: { start?: string | undefined; end?: string | undefined }
) {
  return [
    names.start
      ? picker.hiddenInput(h.input.key("hidden-start"), { id: "start" })
      : null,
    names.end
      ? picker.hiddenInput(h.input.key("hidden-end"), { end: true, id: "end" })
      : null,
  ]
}

const FixtureModel = Schema.Struct({
  action: Schema.String,
  submitted: Schema.String,
})

const FixtureMessage = UiSchema.TaggedEnum({
  Acted: { action: Schema.String },
  Submitted: { submitted: Schema.String },
})

function fixture() {
  const { lang, ...options } = datePickerOptions()
  const range = options.mode === "range"
  const preset = range ? f.rangePreset : f.preset
  const names = range
    ? { start: "start", end: "end" }
    : { start: f.name, end: undefined }
  return Html.component({
    name: "Fixture",
    model: FixtureModel,
    message: FixtureMessage,
  }).make({
    init: () => ({ action: "", submitted: "" }),
    update: ($, message) =>
      FixtureMessage.match(message, {
        Acted: ({ action }) => $.evolve({ action }),
        Submitted: ({ submitted }) => $.evolve({ submitted }),
      }),
    view: (h, model) =>
      h.div
        .class("fixture")
        .attr("lang", lang)
        .children(
          h.button("Before"),
          h.form
            .on("submit", ({ entries }) =>
              FixtureMessage.Submitted({ submitted: JSON.stringify(entries) })
            )
            .children(
              h.label
                .attr("for", "date-start")
                .children(range ? "Stay" : "Due date"),
              DatePicker(h, {
                props: {
                  today: f.today,
                  name: range ? undefined : f.name,
                  startName: names.start,
                  endName: names.end,
                  ...options,
                },
                onEmit: (event) => {
                  switch (event._tag) {
                    case "ValueChange":
                      return FixtureMessage.Acted({
                        action: datePickerAction(
                          "value",
                          event.args[0],
                          event.args[1].reason
                        ),
                      })
                    case "OpenChange":
                      return FixtureMessage.Acted({
                        action: datePickerAction(
                          "open",
                          event.args[0],
                          event.args[1].reason
                        ),
                      })
                    default:
                      return undefined
                  }
                },
                view: (picker) =>
                  picker
                    .root(h.div)
                    .class("date-picker")
                    .children(
                      picker
                        .input(h.input.key("start"), { id: "start" })
                        .attrs({
                          id: "date-start",
                          "aria-label": range ? "Start date" : undefined,
                        }),
                      range
                        ? picker
                            .input(h.input.key("end"), { end: true, id: "end" })
                            .attr("aria-label", "End date")
                        : null,
                      picker.trigger(h.button).children(calendarIcon(h)),
                      picker.clear(h.button).children("Clear"),
                      picker
                        .hint(h.span)
                        .class("date-picker-hint")
                        .children(picker.stateOf("hint").placeholder),
                      popup(
                        h,
                        picker,
                        picker
                          .content(h.div)
                          .class("date-picker-content")
                          .children(
                            h.div
                              .class("calendar-header")
                              .children(
                                picker
                                  .previous(h.button)
                                  .class("calendar-step")
                                  .children("‹"),
                                picker
                                  .heading(h.h2)
                                  .class("calendar-heading")
                                  .children(picker.stateOf("heading").label),
                                picker
                                  .next(h.button)
                                  .class("calendar-step")
                                  .children("›")
                              ),
                            calendarGrid(h, picker, 0, "calendar-grid"),
                            picker
                              .preset(h.button, {
                                value: preset.value as DatePickerValue,
                                id: JSON.stringify(preset.value),
                              })
                              .children(preset.label)
                          )
                      ),
                      ...hiddenInputs(h, picker, names)
                    ),
              }),
              h.button.attr("type", "submit").children("Submit"),
              h.button.attr("type", "reset").children("Reset")
            ),
          h.button("After"),
          h.output
            .attrs({ role: "status", "aria-label": "Last action" })
            .children(model.action),
          h.output
            .attrs({ role: "status", "aria-label": "Submitted" })
            .children(model.submitted)
        ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { calendar, calendarIcon, fixture, hiddenInputs, mount, popup }
