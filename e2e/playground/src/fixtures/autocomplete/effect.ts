import { Mount, UiSchema, type View } from "effect/ui"
import { Html } from "effect/ui/html"
import { createAsyncOptions } from "@gaganref/ui-sdk-effect/async-options"
import { Autocomplete, type ListData } from "@gaganref/ui-sdk-effect/autocomplete"
import { contents } from "@gaganref/ui-sdk-effect/primitive"
import { Effect, Queue, Schema, Stream } from "effect"
import {
  autocompleteFixture as f,
  autocompleteOptions,
  changedItems,
  searchFruits,
} from "tests/fixtures/autocomplete.ts"
import { onItemsChange } from "tests/fixtures/items.ts"
import { mountEffect } from "../../effect/mount"

const Item = Schema.Struct({
  value: Schema.String,
  label: Schema.String,
  keywords: Schema.optional(Schema.Array(Schema.String)),
  disabled: Schema.optional(Schema.Boolean),
})
type Item = typeof Item.Type

const Remote = Schema.Struct({
  status: Schema.Literals(["idle", "loading", "error"]),
  items: Schema.Array(Schema.String),
})

const FixtureModel = Schema.Struct({
  action: Schema.String,
  submitted: Schema.String,
  list: Schema.Array(Item),
  // With ?late, there are no items until the first change.
  arrived: Schema.Boolean,
  remote: Remote,
})

const FixtureMessage = UiSchema.TaggedEnum({
  Acted: { action: Schema.String },
  Submitted: { submitted: Schema.String },
  ChangedItems: { list: Schema.Array(Item) },
  Loaded: { remote: Remote },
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

type Parts = Parameters<
  NonNullable<Parameters<typeof Autocomplete>[1]["view"]>
>[0]
type H = Html.H<FixtureMessage>

// How the items render: with the fixture's class names, or as the list
// renders its data by itself, and with what the text matched marked.
type Look = { classes: boolean; highlight: boolean }

function item(
  h: H,
  ac: Parts,
  { value, label, keywords, disabled }: Item,
  look: Look,
  group?: string
) {
  const text = { id: value, text: label }
  const element = ac.item(h.div.key(value), {
    value,
    label,
    disabled,
    group,
    ...(keywords && { keywords: [...keywords] }),
  })
  return (look.classes ? element.class("item") : element).children(
    look.highlight
      ? ac
          .itemText(h.span, text)
          .children(
            ...ac
              .stateOf("item-text", text)
              .segments.map(({ text, match }, index) =>
                match ? h.mark.key(String(index)).children(text) : text
              )
          )
      : label
  )
}

// The list's data, rendered like the composed list: items, and groups with their labels.
function dataItems(
  h: H,
  ac: Parts,
  items: ListData,
  look: Look,
  group?: string
): View.Children<FixtureMessage> {
  return items.map((entry, index) => {
    if (typeof entry === "string") {
      return item(h, ac, { value: entry, label: entry }, look, group)
    }
    if ("value" in entry) {
      return item(h, ac, entry as Item, look, group)
    }
    if (entry.type === "separator") {
      return ac.separator(h.div.key(`separator-${index}`))
    }
    const id = `group-${entry.label ?? index}`
    const label = ac.groupLabel(h.div, { id, group: id })
    return ac
      .group(h.div.key(id), { id })
      .children(
        entry.label
          ? (look.classes ? label.class("label") : label).children(entry.label)
          : null,
        ...dataItems(h, ac, entry.items as ListData, look, id)
      )
  })
}

// The same autocomplete, rendered from `items` with `data`.
function fixture(data = false) {
  const {
    fieldset,
    grouped,
    async,
    late,
    container,
    highlight,
    recent,
    nostatus,
    ...options
  } = autocompleteOptions()
  // Nothing loads on the server. An immediate load starts once the page
  // mounts, and shows as loading until it does, so nothing says "no match" first.
  const remote = createAsyncOptions(searchFruits, { immediate: false })
  const dataMode = data || async || recent
  const look = { classes: true, highlight }
  const groups: ListData = f.groups.map((group) => ({
    type: "group" as const,
    label: group.label,
    items: group.items,
  }))

  // Items a spec swaps in, and the fake server's results. Only in the
  // browser: the server has no document.
  const listen = (send: (message: FixtureMessage) => void) => {
    const stopItems = onItemsChange(changedItems, (list) =>
      send(FixtureMessage.ChangedItems({ list }))
    )
    const loaded = () => {
      const { status, items } = remote.getState()
      send(FixtureMessage.Loaded({ remote: { status, items } }))
    }
    const stopRemote = remote.subscribe(loaded)
    const { status, items } = remote.getState()
    if (async && status === "idle" && !items.length) {
      remote.reload()
    }
    return () => {
      stopItems()
      stopRemote()
      remote.cancel()
    }
  }

  function onValueChange(value: string) {
    if (async) {
      remote.setQuery(value)
    }
  }

  return Html.component({
    name: "Fixture",
    model: FixtureModel,
    message: FixtureMessage,
  }).make({
    init: () => ({
      action: "",
      submitted: "",
      list: f.items,
      arrived: false,
      remote: { status: async ? "loading" : "idle", items: [] },
    }),
    update: ($, message) =>
      FixtureMessage.match(message, {
        Acted: ({ action }) => $.evolve({ action }),
        Submitted: ({ submitted }) => $.evolve({ submitted }),
        ChangedItems: ({ list }) => $.evolve({ list, arrived: true }),
        Loaded: ({ remote }) => $.evolve({ remote }),
      }),
    view: (h, model) => {
      // The model's arrays as they are, so the items keep their identity
      // from one render to the next.
      const items = (
        async ? model.remote.items : grouped ? groups : model.list
      ) as ListData
      const control = Autocomplete(h, {
        props: {
          ...options,
          name: f.name,
          container,
          items: late
            ? model.arrived
              ? items
              : undefined
            : dataMode
              ? items
              : undefined,
          emptyItems: recent ? f.recent : undefined,
          filter: async ? false : undefined,
          status: async ? model.remote.status : undefined,
          onValueChange,
        },
        onEmit: (event) => {
          switch (event._tag) {
            case "ValueChange":
              return FixtureMessage.Acted({
                action: `value:${event.args[0]}:${event.args[1].reason}`,
              })
            case "Submit":
              return FixtureMessage.Acted({ action: `submit:${event.args[0]}` })
            default:
              return undefined
          }
        },
        view: (ac) => {
          const input = ac.input(h.input).class("input")
          // While the popup presents as a sheet, the field renders in its header.
          const header = ac.present("header")
          const body = late
            ? // A content with no children renders the list itself, once there are items.
              ac.stateOf("content").items && ac.state.items
              ? [
                  ac.list(h.div).children(
                    ...dataItems(h, ac, ac.stateOf("list").items, {
                      classes: false,
                      highlight: false,
                    })
                  ),
                ]
              : []
            : [
                nostatus
                  ? null
                  : ac
                      .status(h.div)
                      .class("status")
                      .children(ac.stateOf("status").loading ? "Loading…" : ""),
                ac
                  .empty(h.div)
                  .class("empty")
                  .children(ac.stateOf("empty").empty ? f.empty : null),
                ac.list(h.div).children(
                  ...(dataMode
                    ? dataItems(h, ac, ac.stateOf("list").items, look)
                    : grouped
                      ? f.groups.map((group, index) => {
                          const id = `group-${index}`
                          return ac
                            .group(h.div.key(id), { id })
                            .children(
                              ac
                                .groupLabel(h.div, { id, group: id })
                                .class("label")
                                .children(group.label),
                              ...group.items.map((entry) =>
                                item(
                                  h,
                                  ac,
                                  entry,
                                  { classes: true, highlight: false },
                                  id
                                )
                              )
                            )
                        })
                      : model.list.map((entry) => item(h, ac, entry, look)))
                ),
              ]
          const content = ac.present("content")
            ? ac
                .content(h.div)
                .class("popup list-popup")
                .children(
                  header
                    ? ac.header(h.div.key("header")).children(input)
                    : null,
                  ...body
                )
            : null
          return contents(h).children(
            ac.label(h.label).class("label").children(f.label),
            header ? null : input,
            ac.trigger(h.button).attr("aria-label", f.trigger).children("▾"),
            ac.present("clear") ? ac.clear(h.button).children(f.clear) : null,
            // Keyed, since the clear button can appear before it.
            content && ac.present("viewport")
              ? ac.viewport(h.div).key("content").children(content)
              : content?.key("content")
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
                ? h.fieldset.attr("disabled", "").children(control)
                : control,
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
