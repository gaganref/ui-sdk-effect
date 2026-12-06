import { Mount, UiSchema, type View } from "effect/ui"
import { Html } from "effect/ui/html"
import {
  createListboxController,
  formInputs,
  Listbox,
} from "@gaganref/ui-sdk-effect/listbox"
import { contents } from "@gaganref/ui-sdk-effect/primitive"
import { Effect, Queue, Schema, Stream } from "effect"
import { onItemsChange } from "tests/fixtures/items.ts"
import {
  changedToppings,
  listboxAction,
  listboxData,
  listboxFixture as f,
  listboxOptions,
  longToppings,
  type ListboxFixtureItem,
} from "tests/fixtures/listbox.ts"
import { mountEffect } from "../../effect/mount"

const Item = Schema.Struct({
  value: Schema.String,
  label: Schema.String,
  disabled: Schema.optional(Schema.Boolean),
})

const Value = Schema.NullOr(
  Schema.Union([Schema.String, Schema.Array(Schema.String)])
)

const FixtureModel = Schema.Struct({
  action: Schema.String,
  reason: Schema.String,
  submitted: Schema.String,
  value: Value,
  list: Schema.Array(Item),
})

const FixtureMessage = UiSchema.TaggedEnum({
  Changed: { value: Value },
  Reasoned: { reason: Schema.String },
  Submitted: { submitted: Schema.String },
  ChangedItems: { list: Schema.Array(Item) },
})
type FixtureMessage = typeof FixtureMessage.Type

// Sends what happens outside Effect UI's own events as messages, for as
// long as its element is in the page: what `listen` hands `send`, until the
// function it returns stops it.
const Listen = Mount.makeStream(
  "Listen",
  { args: { listen: Schema.Any } },
  (_node, { listen }) =>
    Stream.callback<FixtureMessage>((queue) =>
      Effect.acquireRelease(
        Effect.sync(() =>
          (listen as (send: (message: FixtureMessage) => void) => () => void)(
            (message) => Queue.offerUnsafe(queue, message)
          )
        ),
        (stop) => Effect.sync(stop)
      )
    )
)

// The long list and the grouped data, the same from one render to the next.
const toppings = longToppings()
const groups = listboxData(true)

type Parts = Parameters<NonNullable<Parameters<typeof Listbox>[1]["view"]>>[0]
type H = Html.H<FixtureMessage>

function item(
  h: H,
  listbox: Parts,
  { value, label, disabled }: ListboxFixtureItem,
  group?: string
) {
  const indicator = { item: value, id: `${value}-indicator` }
  return listbox
    .item(h.div.key(value), { value, disabled, group })
    .class("item")
    .children(
      listbox
        .itemIcon(h.span, { item: value, id: `${value}-icon` })
        .class("icon"),
      label,
      listbox.present("item-indicator", indicator)
        ? listbox
            .itemIndicator(h.span, indicator)
            .class("indicator")
            .children("✓")
        : null
    )
}

// The items, or the groups with ?grouped.
function items(
  h: H,
  listbox: Parts,
  grouped: boolean,
  long: boolean,
  list: readonly ListboxFixtureItem[]
): View.Children<FixtureMessage> {
  if (long) {
    return toppings.map((entry) => item(h, listbox, entry))
  }
  if (!grouped) {
    return list.map((entry) => item(h, listbox, entry))
  }
  return f.groups.flatMap((group, index) => {
    const id = `group-${index}`
    return [
      index > 0
        ? listbox.separator(h.div.key(`separator-${index}`)).class("separator")
        : null,
      listbox
        .group(h.div.key(id), { id })
        .class("group")
        .children(
          listbox
            .groupLabel(h.div, { id, group: id })
            .class("label")
            .children(group.label),
          ...group.items.map((entry) => item(h, listbox, entry, id))
        ),
    ]
  })
}

// The same listbox, rendered from `items` with `data`.
function fixture(data = false) {
  const controller = createListboxController<string, boolean>()
  const {
    fieldset,
    grouped,
    cancel,
    long,
    controlled,
    defaultValue,
    ...options
  } = listboxOptions()

  // The reason of every change, a canceled one's too, which emits nothing.
  let sendReason: ((message: FixtureMessage) => void) | undefined
  function onValueChange(
    _value: unknown,
    details: { reason: string; cancel: () => void }
  ) {
    sendReason?.(FixtureMessage.Reasoned({ reason: details.reason }))
    if (cancel) {
      details.cancel()
    }
  }
  // Items a spec swaps in, and reasons. Only in the browser: the server has
  // no document.
  const listen = (send: (message: FixtureMessage) => void) => {
    sendReason = send
    const stop = onItemsChange(changedToppings, (list) =>
      send(FixtureMessage.ChangedItems({ list }))
    )
    return () => {
      sendReason = undefined
      stop()
    }
  }

  return Html.component({
    name: "Fixture",
    model: FixtureModel,
    message: FixtureMessage,
  }).make({
    init: () => ({
      action: "",
      reason: "",
      submitted: "",
      value: defaultValue ?? (options.multiple ? [] : null),
      list: f.items,
    }),
    update: ($, message) =>
      FixtureMessage.match(message, {
        Changed: ({ value }) =>
          $.evolve({ value, action: listboxAction(value) }),
        Reasoned: ({ reason }) => $.evolve({ reason }),
        Submitted: ({ submitted }) => $.evolve({ submitted }),
        ChangedItems: ({ list }) => $.evolve({ list }),
      }),
    view: (h, model) => {
      const listbox = Listbox(h, {
        props: {
          ...options,
          ...(controlled ? { value: model.value } : { defaultValue }),
          name: f.name,
          controller,
          items: data
            ? long
              ? toppings
              : grouped
                ? groups
                : (model.list as ListboxFixtureItem[])
            : undefined,
          onValueChange,
        },
        onEmit: (event) =>
          event._tag === "ValueChange"
            ? FixtureMessage.Changed({
                value: event.args[0] as typeof Value.Type,
              })
            : undefined,
        view: (listbox) => {
          return contents(h).children(
            listbox
              .root(h.div)
              .class("listbox")
              .attr("aria-label", f.label)
              .children(...items(h, listbox, grouped, long, model.list)),
            ...formInputs(h, listbox)
          )
        },
      })
      return h.div
        .class("fixture")
        .onMount(Listen({ listen }))
        .children(
          h.button("Before"),
          h.form
            .class("select-form")
            .attr("aria-label", f.formLabel)
            .on("submit", ({ entries }) =>
              FixtureMessage.Submitted({
                submitted: new URLSearchParams(
                  entries as [string, string][]
                ).toString(),
              })
            )
            .children(
              fieldset
                ? h.fieldset.attr("disabled", "").children(listbox)
                : listbox,
              h.button.attr("type", "submit").children("Submit"),
              h.button.attr("type", "reset").children("Reset")
            ),
          h.button("After"),
          h.output
            .attrs({ role: "status", "aria-label": "Last action" })
            .children(model.action),
          h.output
            .attrs({ role: "status", "aria-label": "Reason" })
            .children(model.reason),
          h.output
            .attrs({ role: "status", "aria-label": "Submitted" })
            .children(model.submitted),
          h.button
            .on("click", () => {
              controller.clear()
              return undefined
            })
            .children(f.clear),
          h.button
            .on("click", () => {
              controller.selectAll()
              return undefined
            })
            .children(f.selectAll)
        )
    },
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
