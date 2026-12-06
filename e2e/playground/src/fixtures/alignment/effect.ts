import { Command, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import {
  ConnectedMenu,
  createMenuController,
  Menu,
  menuCheckable,
  menuContextTrigger,
  type MenuDataItem,
} from "@gaganref/ui-sdk-effect/menu"
import { createPopoverController, Popover } from "@gaganref/ui-sdk-effect/popover"
import { contents } from "@gaganref/ui-sdk-effect/primitive"
import { createTabsController, Tabs } from "@gaganref/ui-sdk-effect/tabs"
import { Effect, Schema } from "effect"
import {
  alignmentFixture,
  alignmentOptions,
  renderCounter,
} from "tests/fixtures/alignment.ts"
import { mountEffect } from "../../effect/mount"

const MenuWithContextTriggerAndChecks = Menu.with(
  menuContextTrigger,
  menuCheckable
)

const dataItems: MenuDataItem[] = [
  { type: "checkbox", value: "grid", label: "Grid" },
  {
    type: "radio-group",
    name: "sort",
    items: [
      { value: "name", label: "Name" },
      { value: "date", label: "Date" },
    ],
  },
]

const FixtureModel = Schema.Struct({
  action: Schema.String,
  result: Schema.String,
  complete: Schema.String,
  change: Schema.String,
  tabChanges: Schema.Number,
})

const FixtureMessage = UiSchema.TaggedEnum({
  Acted: { action: Schema.String },
  Resulted: { result: Schema.String },
  Completed: { complete: Schema.String },
  Changed: { change: Schema.String },
  ChangedTab: {},
  AwaitedDetails: {},
  RowAction: { value: Schema.String, payload: Schema.String },
})
type FixtureMessage = typeof FixtureMessage.Type

function fixture() {
  const rowMenu = createMenuController<string>()
  const details = createPopoverController<string>()
  const sections = createTabsController()
  const count = renderCounter()
  const { keepMounted } = alignmentOptions()

  // Opens the details popover at once, as React's handlers do, and keeps
  // what it settles with. `AwaitDetails` reports how it closed.
  let opened: ReturnType<typeof details.open> | undefined
  const showDetails = (payload: string) => {
    opened = details.open({ payload })
  }
  const AwaitDetails = Command.make("AwaitDetails", {}, () =>
    Effect.promise(() => opened!).pipe(
      Effect.map((closed) =>
        FixtureMessage.Resulted({
          result: `${closed.reason}:${closed.returnValue ?? ""}`,
        })
      )
    )
  )

  return Html.component({
    name: "Fixture",
    model: FixtureModel,
    message: FixtureMessage,
  }).make({
    init: () => ({
      action: "",
      result: "",
      complete: "",
      change: "",
      tabChanges: 0,
    }),
    update: ($, message) =>
      FixtureMessage.match(message, {
        Acted: ({ action }) => $.evolve({ action }),
        Resulted: ({ result }) => $.evolve({ result }),
        Completed: ({ complete }) => $.evolve({ complete }),
        Changed: ({ change }) => $.evolve({ change }),
        ChangedTab: () => $.evolve({ tabChanges: $.model.tabChanges + 1 }),
        AwaitedDetails: () => $.run(AwaitDetails.make({})),
        // "Open details" opened the row's details in its item's `onSelect`,
        // which runs before the menu reports the action.
        RowAction: ({ value, payload }) => {
          const acted = $.evolve({ action: `${value}:${payload}` })
          return value === "details" ? acted.run(AwaitDetails.make({})) : acted
        },
      }),
    view: (h, model) =>
      h.div.class("fixture").children(
        h.button("Before"),

        h.ul.class("rows").children(
          ...alignmentFixture.rows.map((row) =>
            h.li.key(row).children(
              `Row ${row}`,
              ConnectedMenu(h, {
                key: row,
                props: { controller: rowMenu },
                view: (remote) =>
                  remote
                    .trigger(h.button, { payload: row })
                    .attr("aria-label", `Actions for ${row}`)
                    .children("…"),
              })
            )
          )
        ),
        MenuWithContextTriggerAndChecks(h, {
          key: "menu-1",
          props: { controller: rowMenu },
          onEmit: (event) => {
            if (event._tag === "Action") {
              return FixtureMessage.RowAction({
                value: event.args[0],
                payload: String(rowMenu.getPayload()),
              })
            }
            if (event._tag === "OpenChangeComplete") {
              return FixtureMessage.Completed({
                complete: event.args[0] ? "open" : "closed",
              })
            }
            return undefined
          },
          view: (menu) =>
            menu.present("content", { keepMounted })
              ? menu
                  .content(h.div, { keepMounted })
                  .class("popup")
                  .children(
                    h.div
                      .class("payload")
                      .children(`Row ${menu.stateOf("content").payload}`),
                    ...alignmentFixture.rowActions.map((item) =>
                      menu
                        .item(h.div.key(item.value), {
                          value: item.value,
                          onSelect: () => {
                            if (item.value === "details") {
                              showDetails(String(rowMenu.getPayload()))
                            }
                          },
                        })
                        .class("item")
                        .children(item.label)
                    )
                  )
              : contents(h),
        }),

        Popover(h, {
          key: "popover-1",
          props: { controller: details, modal: "trap-focus" },
          view: (popover) =>
            popover.present("content")
              ? popover
                  .content(h.div)
                  .class("popup")
                  .children(
                    h.form
                      .attr("method", "dialog")
                      .children(
                        popover.title(h.h2).class("title").children("Details"),
                        h.p
                          .class("payload")
                          .children(
                            `Details for ${popover.stateOf("content").payload}`
                          ),
                        h.button.attr("value", "save").children("Save"),
                        h.button.attr("value", "cancel").children("Cancel")
                      )
                  )
              : contents(h),
        }),
        h.button
          .on("click", () => {
            showDetails("button")
            return FixtureMessage.AwaitedDetails()
          })
          .children("Show details"),

        MenuWithContextTriggerAndChecks(h, {
          key: "menu-2",
          onEmit: (event) =>
            event._tag === "Action"
              ? FixtureMessage.Acted({ action: event.args[0] })
              : undefined,
          view: (menu) =>
            contents(h).children(
              menu.contextTrigger(h.div).class("canvas").children("Canvas"),
              menu.present("content")
                ? menu
                    .content(h.div)
                    .class("popup")
                    .children(
                      ...alignmentFixture.canvasActions.map((item) =>
                        menu
                          .item(h.div.key(item.value), {
                            value: item.value,
                            onSelect: () => {
                              if (item.value === "details") {
                                showDetails(String(rowMenu.getPayload()))
                              }
                            },
                          })
                          .class("item")
                          .children(item.label)
                      )
                    )
                : null
            ),
        }),

        MenuWithContextTriggerAndChecks(h, {
          key: "menu-3",
          props: { items: dataItems },
          onEmit: (event) => {
            if (event._tag === "CheckedChange") {
              return FixtureMessage.Changed({
                change: `checked:${event.args[1].value}:${event.args[0]}`,
              })
            }
            if (event._tag === "ValueChange") {
              return FixtureMessage.Changed({
                change: `value:${event.args[1].group}:${event.args[0]}`,
              })
            }
            return undefined
          },
          view: (menu) =>
            contents(h).children(
              menu.trigger(h.button).children("Data"),
              // The data's items, rendered with the fixture's classes.
              menu.present("content")
                ? menu
                    .content(h.div)
                    .class("popup")
                    .children(
                      ...dataItems.map((entry) => {
                        if (entry.type === "checkbox") {
                          const indicator = {
                            id: `indicator-${entry.value}`,
                            item: "checkbox-item" as const,
                            itemKey: entry.value,
                          }
                          return menu
                            .checkboxItem(h.div.key(entry.value), {
                              value: entry.value,
                            })
                            .class("item")
                            .children(
                              menu.present("item-indicator", indicator)
                                ? menu
                                    .itemIndicator(h.span, indicator)
                                    .class("indicator")
                                    .children("✓")
                                : null,
                              entry.label
                            )
                        }
                        if (entry.type === "radio-group") {
                          const name = entry.name
                          return menu
                            .radioGroup(h.div.key(name), { id: name, name })
                            .children(
                              ...entry.items.map((radio) => {
                                const indicator = {
                                  id: `indicator-${name}-${radio.value}`,
                                  item: "radio-item" as const,
                                  itemKey: radio.value,
                                  group: name,
                                }
                                return menu
                                  .radioItem(h.div.key(radio.value), {
                                    value: radio.value,
                                    group: name,
                                  })
                                  .class("item")
                                  .children(
                                    menu.present("item-indicator", indicator)
                                      ? menu
                                          .itemIndicator(h.span, indicator)
                                          .class("indicator")
                                          .children("•")
                                      : null,
                                    radio.label
                                  )
                              })
                            )
                        }
                        return null
                      })
                    )
                : null
            ),
        }),

        MenuWithContextTriggerAndChecks(h, {
          key: "menu-4",
          view: (menu) =>
            contents(h).children(
              menu.trigger(h.button).children("View"),
              menu.present("content")
                ? menu
                    .content(h.div)
                    .class("popup")
                    .children(
                      ...["ruler", "guides"].map((value) => {
                        const indicator = {
                          id: `indicator-${value}`,
                          item: "checkbox-item" as const,
                          itemKey: value,
                        }
                        return menu
                          .checkboxItem(h.div.key(value), { value })
                          .class(count(value))
                          .children(
                            menu.present("item-indicator", indicator)
                              ? menu
                                  .itemIndicator(h.span, indicator)
                                  .class("indicator")
                                  .children("✓")
                              : null,
                            value === "ruler" ? "Ruler" : "Guides"
                          )
                      })
                    )
                : null
            ),
        }),

        Tabs(h, {
          key: "tabs-1",
          props: { controller: sections, hiddenUntilFound: true },
          onEmit: (event) =>
            event._tag === "ValueChange"
              ? FixtureMessage.ChangedTab()
              : undefined,
          view: (tabs) =>
            tabs
              .root(h.div)
              .class("tabs")
              .children(
                tabs
                  .list(h.div)
                  .class("tablist scrolling")
                  .attr("aria-label", "Sections")
                  .children(
                    ...alignmentFixture.sections.map((section) =>
                      tabs
                        .tab(h.button.key(section), {
                          value: section.toLowerCase(),
                        })
                        .class("tab")
                        .children(section)
                    )
                  ),
                ...alignmentFixture.sections
                  .filter((section) =>
                    tabs.present("panel", { value: section.toLowerCase() })
                  )
                  .map((section) =>
                    tabs
                      .panel(h.div.key(section), {
                        value: section.toLowerCase(),
                      })
                      .class("panel")
                      .children(`The ${section} section`)
                  )
              ),
        }),
        h.button
          .on("click", () => {
            sections.select("hotel")
            return undefined
          })
          .children("Show the last section"),

        h.button("After"),
        h.output
          .attrs({ role: "status", "aria-label": "Last action" })
          .children(model.action),
        h.output.attr("aria-label", "Last result").children(model.result),
        h.output.attr("aria-label", "Last complete").children(model.complete),
        h.output.attr("aria-label", "Last change").children(model.change),
        h.output
          .attr("aria-label", "Tab changes")
          .children(String(model.tabChanges))
      ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
