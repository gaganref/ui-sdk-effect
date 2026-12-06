import { Subscription, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { selectAllKey } from "@ui-sdk/core/renderer"
import { createAsyncOptions } from "@gaganref/ui-sdk-effect/async-options"
import {
  Combobox,
  comboboxChips,
  comboboxCreate,
  comboboxSelectAll,
  formInputs,
  type ListData,
} from "@gaganref/ui-sdk-effect/combobox"
import { contents } from "@gaganref/ui-sdk-effect/primitive"
import { Schema } from "effect"
import {
  cancelsValue,
  changedItems,
  comboboxFixture as f,
  comboboxOptions,
  createDelay,
  searchCountries,
  searchCountryPages,
} from "tests/fixtures/combobox.ts"
import { onItemsChange } from "tests/fixtures/items.ts"
import { longItems } from "tests/fixtures/select.ts"
import { mountEffect } from "../../effect/mount"

const ComboboxWithChipsAndCreateAndSelectAll = Combobox.with(
  comboboxChips,
  comboboxCreate,
  comboboxSelectAll
)

const Item = Schema.Struct({
  value: Schema.String,
  label: Schema.String,
  keywords: Schema.optional(Schema.Array(Schema.String)),
  disabled: Schema.optional(Schema.Boolean),
})
type Item = typeof Item.Type

const FixtureModel = Schema.Struct({
  action: Schema.String,
  submitted: Schema.String,
  created: Schema.Array(Item),
  list: Schema.Array(Item),
  // With ?late, there are no items until the first change.
  arrived: Schema.Boolean,
  remote: Schema.Struct({
    items: Schema.Array(Item),
    status: Schema.Literals(["idle", "loading", "error"]),
  }),
})

const FixtureMessage = UiSchema.TaggedEnum({
  Acted: { action: Schema.String },
  Created: { item: Item },
  ChangedItems: { items: Schema.Array(Item) },
  Loaded: {
    items: Schema.Array(Item),
    status: Schema.Literals(["idle", "loading", "error"]),
  },
  Submitted: { value: Schema.String },
})
type FixtureMessage = typeof FixtureMessage.Type

type Entry = ListData[number]

function fixture({ data = false }: { data?: boolean } = {}) {
  const {
    fieldset,
    grouped,
    create,
    slow,
    async,
    long,
    late,
    container,
    highlight,
    recent,
    selectAll,
    overflow,
    pages,
    nostatus,
    summary,
    labelsFromItems,
    cancel,
    ...options
  } = comboboxOptions()
  const fromData = data || async || long || recent || pages
  const longList = long ? longItems() : []
  // Nothing loads on the server. An immediate load starts once the page runs.
  const remote = createAsyncOptions<Item>(
    pages ? searchCountryPages : searchCountries,
    { immediate: false }
  )
  const immediate = async || pages
  // A create press is a part's prop, not an option, so it emits no event,
  // and sends its messages through a subscription of its own.
  const listeners = new Set<(message: FixtureMessage) => void>()
  const send = (message: FixtureMessage) =>
    listeners.forEach((listener) => listener(message))
  const onCreate = async (query: string) => {
    send(FixtureMessage.Acted({ action: `create:${query}` }))
    await createDelay(slow)
    send(
      FixtureMessage.Created({
        item: { value: query.toLowerCase(), label: query },
      })
    )
  }

  return Html.component({
    name: "Fixture",
    model: FixtureModel,
    message: FixtureMessage,
  }).make({
    init: () => ({
      action: "",
      submitted: "",
      created: [],
      list: f.items,
      arrived: false,
      // Until it starts, an immediate load shows as loading, so nothing says "no match" first.
      remote: { items: [], status: immediate ? "loading" : "idle" },
    }),
    update: ($, message) =>
      FixtureMessage.match(message, {
        Acted: ({ action }) => $.evolve({ action }),
        Created: ({ item }) =>
          $.evolve({ created: [...$.model.created, item] }),
        ChangedItems: ({ items }) => $.evolve({ list: items, arrived: true }),
        Loaded: ({ items, status }) => $.evolve({ remote: { items, status } }),
        Submitted: ({ value }) => $.evolve({ submitted: value }),
      }),
    subscriptions: () => [
      Subscription.direct<null, FixtureMessage>(
        "callbacks",
        undefined,
        null,
        (_context, { emit }) => {
          const listener = (message: FixtureMessage) => emit(message)
          listeners.add(listener)
          return () => listeners.delete(listener)
        }
      ),
      Subscription.direct<null, FixtureMessage>(
        "items",
        undefined,
        null,
        (_context, { emit }) =>
          onItemsChange(changedItems, (items) =>
            emit(FixtureMessage.ChangedItems({ items }))
          )
      ),
      Subscription.direct<null, FixtureMessage>(
        "remote",
        undefined,
        null,
        (_context, { emit }) => {
          const loaded = () => {
            const { items, status } = remote.getState()
            emit(FixtureMessage.Loaded({ items, status }))
          }
          const unsubscribe = remote.subscribe(loaded)
          const { status, items } = remote.getState()
          if (immediate && status === "idle" && !items.length) {
            remote.reload()
          }
          return () => {
            unsubscribe()
            remote.cancel()
          }
        }
      ),
    ],
    view: (h, model) => {
      const items = (
        async || pages
          ? model.remote.items
          : long
            ? longList
            : grouped
              ? f.groups.map((group) => ({
                  type: "group" as const,
                  label: group.label,
                  items: group.items,
                }))
              : [...model.list, ...model.created]
      ) as ListData
      const labels = new Map(
        [...f.items, ...model.list, ...model.created].map((item) => [
          item.value,
          item.label,
        ])
      )
      const combobox = ComboboxWithChipsAndCreateAndSelectAll(h, {
        props: {
          ...options,
          name: f.name,
          container,
          items: late
            ? model.arrived
              ? items
              : undefined
            : fromData
              ? items
              : undefined,
          emptyItems: recent ? f.recent : undefined,
          filter: async || pages ? false : undefined,
          status: async || pages ? model.remote.status : undefined,
          onLoadMore: pages ? () => remote.loadMore() : undefined,
          itemToLabel: labelsFromItems
            ? undefined
            : (value: unknown) =>
                labels.get(value as string) ?? (value as string),
          onValueChange: (value: unknown, details: { cancel: () => void }) => {
            if (cancelsValue(value, cancel)) {
              details.cancel()
            }
          },
          onQueryChange: (query: string) => {
            if (async || pages) {
              remote.setQuery(query)
            }
          },
        },
        onEmit: (event) => {
          if (event._tag !== "ValueChange") {
            return undefined
          }
          const value = event.args[0]
          return FixtureMessage.Acted({
            action: `value:${Array.isArray(value) ? value.join(",") : String(value)}`,
          })
        },
        view: (combobox) => {
          const keyOf = (value: unknown) => combobox.api.internal.keyOf(value)

          // An item with its check, and its text marked with ?highlight. A
          // plain one is what a list renders from its data by itself.
          const item = (
            entry: {
              value: string
              label: string
              keywords?: ReadonlyArray<string>
              disabled?: boolean
            },
            group: string | undefined,
            plain: boolean
          ) => {
            const key = keyOf(entry.value)
            const props = {
              value: entry.value,
              label: entry.label,
              ...(entry.keywords && { keywords: [...entry.keywords] }),
              disabled: entry.disabled,
              ...(group && { group }),
            }
            const text = { id: key, text: entry.label }
            const indicator = { item: key, id: `${key}-indicator` }
            return combobox
              .item(h.div.key(key), props)
              .class(plain ? undefined : "item")
              .children(
                !plain && highlight
                  ? combobox
                      .itemText(h.span, text)
                      .children(
                        ...combobox
                          .stateOf("item-text", text)
                          .segments.map(({ text, match }, index) =>
                            match
                              ? h.mark.key(String(index)).children(text)
                              : text
                          )
                      )
                  : entry.label,
                !plain && combobox.present("item-indicator", indicator)
                  ? combobox
                      .itemIndicator(h.span, indicator)
                      .class("indicator")
                      .children("✓")
                  : null
              )
          }

          // The list's data, as items with their checks and groups with
          // their labels, or plain as a list renders it by itself.
          const dataItems = (
            entries: ReadonlyArray<Entry>,
            plain: boolean,
            group?: string
          ): unknown[] =>
            entries.map((entry, index) => {
              if (typeof entry === "string") {
                return item({ value: entry, label: entry }, group, plain)
              }
              if ("value" in entry) {
                return item(
                  entry as { value: string; label: string },
                  group,
                  plain
                )
              }
              if (entry.type === "separator") {
                return combobox.separator(h.div.key(`separator-${index}`))
              }
              const id = `group-${entry.label ?? index}`
              return combobox.group(h.div.key(id), { id }).children(
                entry.label
                  ? combobox
                      .groupLabel(h.div, { id, group: id })
                      .class(plain ? undefined : "label")
                      .children(entry.label)
                  : null,
                ...(dataItems(entry.items, plain, id) as never[])
              )
            })

          const selectAllItem = (group?: { id: string; label: string }) => {
            const props = { id: selectAllKey(group?.id) }
            return combobox.present("select-all", props)
              ? combobox
                  .selectAll(h.div.key(props.id), props)
                  .class("item")
                  .children(
                    group ? `${f.selectAll} ${group.label}` : f.selectAll
                  )
              : null
          }

          const createItem = () => {
            const props = { onCreate }
            return combobox.present("create", props)
              ? combobox
                  .create(h.div, props)
                  .class("item")
                  .children(
                    `Create “${combobox.stateOf("create", props).query}”`
                  )
              : null
          }

          const composedList = () =>
            combobox.list(h.div).children(
              selectAll && !grouped ? selectAllItem() : null,
              ...(grouped
                ? f.groups.map((group) => {
                    const id = `group-${group.label}`
                    return combobox
                      .group(h.div.key(id), { id })
                      .children(
                        combobox
                          .groupLabel(h.div, { id, group: id })
                          .class("label")
                          .children(group.label),
                        selectAll
                          ? selectAllItem({ id, label: group.label })
                          : null,
                        ...group.items.map((entry) => item(entry, id, false))
                      )
                  })
                : [...model.list, ...model.created].map((entry) =>
                    item(entry, undefined, false)
                  )),
              create ? createItem() : null
            )

          const dataList = () =>
            combobox
              .list(h.div)
              .children(
                selectAll ? selectAllItem() : null,
                ...(dataItems(
                  combobox.stateOf("list").items as ListData,
                  false
                ) as never[]),
                create ? createItem() : null
              )

          // While the popup presents as a sheet, the input renders in its header.
          const sheet = combobox.present("header")
          const input = combobox.input(h.input).class("input")
          const value = (combobox.stateOf("value").value ?? []) as string[]

          const content = combobox.present("content")
            ? combobox
                .content(h.div)
                .class(
                  pages && !late
                    ? "popup list-popup list-short"
                    : "popup list-popup"
                )
                .children(
                  sheet
                    ? combobox.header(h.div.key("header")).children(input)
                    : null,
                  ...(late
                    ? [
                        combobox.stateOf("content").items &&
                        combobox.state.items
                          ? combobox
                              .list(h.div)
                              .children(
                                ...(dataItems(
                                  combobox.stateOf("list").items as ListData,
                                  true
                                ) as never[])
                              )
                          : null,
                      ]
                    : [
                        !nostatus && combobox.present("status")
                          ? combobox
                              .status(h.div)
                              .class("status")
                              .children(
                                combobox.stateOf("status").loading
                                  ? pages
                                    ? "Loading more…"
                                    : "Loading…"
                                  : ""
                              )
                          : null,
                        combobox.present("empty")
                          ? combobox
                              .empty(h.div)
                              .class("empty")
                              .children(
                                combobox.stateOf("empty").empty ? f.empty : null
                              )
                          : null,
                        fromData ? dataList() : composedList(),
                      ])
                )
            : null

          return contents(h).children(
            combobox.label(h.label).class("label").children(f.label),
            options.multiple
              ? combobox
                  .chips(h.div)
                  .class(overflow ? "chips chips-line" : "chips")
                  .children(
                    ...value.map((chip) => {
                      const props = { value: chip }
                      const name = labels.get(chip) ?? chip
                      return combobox
                        .chip(h.div.key(chip), props)
                        .class("chip")
                        .children(
                          name,
                          combobox
                            .chipRemove(h.button, props)
                            .attr("aria-label", `Remove ${name}`)
                            .children("×")
                        )
                    }),
                    overflow
                      ? combobox
                          .chipsOverflow(h.span)
                          .class("chips-overflow")
                          .children(
                            `+${combobox.stateOf("chips-overflow").count} more`
                          )
                      : null,
                    sheet ? null : input
                  )
              : sheet
                ? null
                : input,
            summary
              ? h.output
                  .attr("aria-label", f.summary)
                  .children(
                    combobox.stateOf("value", { maxLabels: summary }).label
                  )
              : null,
            combobox
              .trigger(h.button)
              .attr("aria-label", f.trigger)
              .children("▾"),
            combobox.present("clear")
              ? combobox.clear(h.button).children(f.clear)
              : null,
            // Keyed, since the clear button can appear before it.
            content && combobox.present("viewport")
              ? combobox.viewport(h.div).key("content").children(content)
              : content?.key("content"),
            ...formInputs(h, combobox)
          )
        },
      })
      return h.div.class("fixture").children(
        h.button("Before"),
        h.form
          .class("select-form")
          .attr("aria-label", f.formLabel)
          .on("submit", ({ entries }) =>
            FixtureMessage.Submitted({
              value: new URLSearchParams(
                entries as Array<[string, string]>
              ).toString(),
            })
          )
          .children(
            // A disabled fieldset around the control, with ?fieldset.
            fieldset
              ? h.fieldset.attr("disabled", "").children(combobox)
              : combobox,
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
      )
    },
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
