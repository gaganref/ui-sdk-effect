import { Subscription, UiSchema, type View } from "effect/ui"
import { Html } from "effect/ui/html"
import { selectAllKey } from "@ui-sdk/core/renderer"
import { Field } from "@gaganref/ui-sdk-effect/field"
import { contents } from "@gaganref/ui-sdk-effect/primitive"
import {
  ConnectedSelect,
  createSelectController,
  formInputs,
  type ListData,
  Select,
  selectSelectAll,
} from "@gaganref/ui-sdk-effect/select"
import { Schema } from "effect"
import { onItemsChange } from "tests/fixtures/items.ts"
import {
  changedItems,
  longItems,
  selectFixture as f,
  selectOptions,
} from "tests/fixtures/select.ts"
import { mountEffect } from "../../effect/mount"

const SelectWithSelectAll = Select.with(selectSelectAll)

const Item = Schema.Struct({
  value: Schema.String,
  label: Schema.String,
  disabled: Schema.optional(Schema.Boolean),
})
type Item = typeof Item.Type

const FixtureMessage = UiSchema.TaggedEnum({
  Acted: { action: Schema.String },
  Submitted: { submitted: Schema.String },
  ChangedItems: { list: Schema.Array(Item) },
  Queried: { query: Schema.String },
})
type FixtureMessage = typeof FixtureMessage.Type
type H = Html.H<FixtureMessage>

type Parts = Parameters<
  NonNullable<Parameters<typeof SelectWithSelectAll>[1]["view"]>
>[0]
type Entry = ListData[number]

// The same select, rendered from `items` with `data`.
function fixture({ data = false }: { data?: boolean } = {}) {
  const controller = createSelectController<string, boolean>()
  const params = new URLSearchParams(location.search)
  // ?wrapped renders the data list through a content part of its own, which
  // the app styles, with no list of the fixture's.
  const wrapped = params.has("wrapped")
  // ?flushed filters the list itself, as a search field's change renders it.
  const flushed = params.has("flushed")
  const {
    fieldset,
    field,
    grouped,
    cancel,
    align,
    long,
    container,
    search,
    selectAll,
    recent,
    max,
    ...options
  } = selectOptions()
  const fromData = data || long || recent
  const longList = long ? longItems() : []
  const value = max ? { maxLabels: max } : {}

  // An item with its text and its check, or as a list renders its data by
  // itself when `plain`.
  function item(
    h: H,
    select: Parts,
    entry: { value: string; label: string; disabled?: boolean | undefined },
    group: string | undefined,
    plain = false
  ) {
    const key = select.api.internal.keyOf(entry.value)
    const props = {
      value: entry.value,
      label: entry.label,
      disabled: entry.disabled,
      ...(group && { group }),
    }
    if (plain) {
      return select.item(h.div.key(key), props).children(entry.label)
    }
    const text = { id: entry.value, text: entry.label }
    const indicator = { item: key, id: `${key}-indicator` }
    return select
      .item(h.div.key(key), props)
      .class("item")
      .children(
        select
          .itemText(h.span, text)
          .children(
            ...select
              .stateOf("item-text", text)
              .segments.map(({ text, match }, index) =>
                match ? h.mark.key(String(index)).children(text) : text
              )
          ),
        select.present("item-indicator", indicator)
          ? select
              .itemIndicator(h.span, indicator)
              .class("indicator")
              .children("✓")
          : null
      )
  }

  // The list's data: items with their checks, groups with their labels, and
  // separators, or plain as a list renders it by itself.
  function dataItems(
    h: H,
    select: Parts,
    entries: ReadonlyArray<Entry>,
    plain: boolean,
    group?: string
  ): View.Children<FixtureMessage> {
    return entries.map((entry, index) => {
      if (typeof entry === "string") {
        return item(h, select, { value: entry, label: entry }, group, plain)
      }
      if ("value" in entry) {
        return item(h, select, entry as Item, group, plain)
      }
      if (entry.type === "separator") {
        return select
          .separator(h.div.key(`separator-${index}`))
          .class(plain ? undefined : "separator")
      }
      const id = `group-${entry.label ?? index}`
      return select.group(h.div.key(id), { id }).children(
        entry.label
          ? select
              .groupLabel(h.div, { id, group: id })
              .class(plain ? undefined : "label")
              .children(entry.label)
          : null,
        ...dataItems(h, select, entry.items, plain, id)
      )
    })
  }

  function selectAllItem(
    h: H,
    select: Parts,
    group?: { id: string; label: string }
  ) {
    const props = { id: selectAllKey(group?.id) }
    return select.present("select-all", props)
      ? select
          .selectAll(h.div.key(props.id), props)
          .class("item")
          .children(group ? `${f.selectAll} ${group.label}` : f.selectAll)
      : null
  }

  // The items, grouped with ?grouped, each group with its own select-all option.
  function composedItems(
    h: H,
    select: Parts,
    list: ReadonlyArray<Item>
  ): View.Children<FixtureMessage> {
    if (!grouped) {
      return list.map((entry) => item(h, select, entry, undefined))
    }
    return f.groups.flatMap((group, index) => {
      const id = `group-${group.label}`
      return [
        index > 0
          ? select.separator(h.div.key(`separator-${index}`)).class("separator")
          : null,
        select
          .group(h.div.key(id), { id })
          .children(
            select
              .groupLabel(h.div, { id, group: id })
              .class("label")
              .children(group.label),
            selectAll
              ? selectAllItem(h, select, { id, label: group.label })
              : null,
            ...group.items.map((entry) => item(h, select, entry, id))
          ),
      ]
    })
  }

  // What the trigger shows: the selected labels, or the placeholder.
  function valueText(
    state: { placeholder: boolean; label: string },
    placeholder: string | null | undefined
  ) {
    return state.placeholder ? (placeholder ?? null) : state.label
  }

  return Html.component({
    name: "Fixture",
    model: Schema.Struct({
      action: Schema.String,
      submitted: Schema.String,
      list: Schema.Array(Item),
      query: Schema.String,
    }),
    message: FixtureMessage,
  }).make({
    init: () => ({ action: "", submitted: "", list: f.items, query: "" }),
    update: ($, message) =>
      FixtureMessage.match(message, {
        Acted: ({ action }) => $.evolve({ action }),
        Submitted: ({ submitted }) => $.evolve({ submitted }),
        ChangedItems: ({ list }) => $.evolve({ list }),
        Queried: ({ query }) => $.evolve({ query }),
      }),
    // Items a spec swaps in. Only in the browser: the server has no document.
    subscriptions: () => [
      Subscription.direct<null, FixtureMessage>(
        "items",
        undefined,
        null,
        (_context, { emit }) =>
          onItemsChange(changedItems, (list) =>
            emit(FixtureMessage.ChangedItems({ list }))
          )
      ),
    ],
    view: (h, model) => {
      const items = (
        long
          ? longList
          : grouped
            ? [
                {
                  type: "group" as const,
                  label: f.groups[0].label,
                  items: f.groups[0].items,
                },
                { type: "separator" as const },
                {
                  type: "group" as const,
                  label: f.groups[1].label,
                  items: f.groups[1].items,
                },
              ]
            : [...model.list]
      ) as ListData
      const shown = flushed
        ? model.list.filter((entry) =>
            entry.label.toLowerCase().includes(model.query.toLowerCase())
          )
        : model.list

      const select = SelectWithSelectAll(h, {
        props: {
          ...options,
          name: f.name,
          placeholder: f.placeholder,
          controller,
          container,
          items: fromData || wrapped ? items : undefined,
          ...(flushed && { filter: false }),
          emptyItems: recent ? f.recent : undefined,
          onValueChange: (_value, details) => {
            if (cancel) {
              details.cancel()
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
        view: (select) => {
          const alignment = { alignItemWithTrigger: align }
          let content: View.Input<FixtureMessage, any> = null
          if (wrapped) {
            content = select.present("content")
              ? select
                  .content(h.div)
                  .class("popup list-popup")
                  .children(
                    ...(select.stateOf("content").items && select.state.items
                      ? dataItems(
                          h,
                          select,
                          select.stateOf("content").items as ListData,
                          true
                        )
                      : [])
                  )
              : null
          } else if (search) {
            const input = select
              .input(h.input)
              .class("input")
              .attr("aria-label", f.search)
            content = select.present("content", alignment)
              ? select
                  .content(h.div, alignment)
                  .class("popup list-popup")
                  .children(
                    flushed
                      ? input
                          .value(model.query)
                          .on("input", ({ value }) =>
                            FixtureMessage.Queried({ query: value })
                          )
                      : input,
                    select.present("empty")
                      ? select
                          .empty(h.div)
                          .class("empty")
                          .children(
                            select.stateOf("empty").empty ? f.empty : null
                          )
                      : null,
                    select
                      .list(h.div)
                      .children(
                        selectAll && !grouped ? selectAllItem(h, select) : null,
                        ...(fromData
                          ? dataItems(
                              h,
                              select,
                              select.stateOf("list").items as ListData,
                              false
                            )
                          : composedItems(h, select, shown))
                      )
                  )
              : null
          } else if (fromData) {
            content = select.present("content")
              ? select
                  .content(h.div)
                  .class("popup list-popup")
                  .children(
                    selectAll ? selectAllItem(h, select) : null,
                    ...dataItems(
                      h,
                      select,
                      select.stateOf("content").items as ListData,
                      false
                    )
                  )
              : null
          } else {
            content = select.present("content", alignment)
              ? select
                  .content(h.div, alignment)
                  .class("popup list-popup")
                  .children(
                    selectAll && !grouped ? selectAllItem(h, select) : null,
                    ...composedItems(h, select, model.list)
                  )
              : null
          }
          return contents(h).children(
            field ? null : select.label(h.div).class("label").children(f.label),
            field
              ? null
              : select
                  .trigger(h.button)
                  .class("trigger")
                  .children(
                    select
                      .value(h.span, value)
                      .class("value")
                      .children(
                        valueText(
                          select.stateOf("value", value),
                          select.state.placeholder
                        )
                      ),
                    h.span.attr("aria-hidden", "true").children("▾")
                  ),
            select.present("clear")
              ? select.clear(h.button).children(f.clear)
              : null,
            // Keyed, since the clear button can appear before it.
            content && select.present("viewport")
              ? select.viewport(h.div).key("content").children(content)
              : content?.key("content"),
            ...formInputs(h, select)
          )
        },
      })
      const trigger = field
        ? Field(h, {
            view: (fieldParts) =>
              fieldParts.root(h.div).children(
                fieldParts.label(h.label).class("label").children(f.label),
                ConnectedSelect(h, {
                  props: { controller },
                  view: (remote) =>
                    fieldParts
                      .control(remote.trigger(h.button, { named: true }))
                      .class("trigger")
                      .children(
                        remote
                          .value(h.span, value)
                          .class("value")
                          .children(
                            remote.instance
                              ? valueText(
                                  remote.stateOf("value", value)!,
                                  remote.instance.get().placeholder
                                )
                              : null
                          ),
                        h.span.attr("aria-hidden", "true").children("▾")
                      ),
                })
              ),
          })
        : null
      const body = contents(h).children(trigger, select)
      return h.div.class("fixture").children(
        h.button("Before"),
        h.form
          .class("select-form")
          .attr("aria-label", f.formLabel)
          .on("submit", ({ entries }) =>
            FixtureMessage.Submitted({
              submitted: new URLSearchParams(
                entries as Array<[string, string]>
              ).toString(),
            })
          )
          .children(
            // A disabled fieldset around the control, with ?fieldset.
            fieldset ? h.fieldset.attr("disabled", "").children(body) : body,
            h.button.attr("type", "submit").children("Submit"),
            h.button.attr("type", "reset").children("Reset")
          ),
        h.button("After"),
        h.output
          .attrs({ role: "status", "aria-label": "Last action" })
          .children(model.action),
        h.output
          .attrs({ role: "status", "aria-label": "Submitted" })
          .children(model.submitted),
        h.button
          .on("click", () => {
            void controller.open()
            return undefined
          })
          .children("Open with controller")
      )
    },
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
