import { UiSchema, type View } from "effect/ui"
import { Html } from "effect/ui/html"
import {
  Command,
  type CommandData,
  type CommandDataItem,
} from "@gaganref/ui-sdk-effect/command"
import { Schema } from "effect"
import {
  commandData,
  commandFixture as f,
  commandOptions,
  runAction,
} from "tests/fixtures/command.ts"
import { longItems } from "tests/fixtures/select.ts"
import { mountEffect } from "../../effect/mount"

type Message = typeof FixtureMessage.Type
type H = Html.H<Message>
type Parts = Parameters<NonNullable<Parameters<typeof Command>[1]["view"]>>[0]

const FixtureModel = Schema.Struct({
  action: Schema.String,
  highlight: Schema.String,
})

const FixtureMessage = UiSchema.TaggedEnum({
  Acted: { action: Schema.String },
  Highlighted: { highlight: Schema.String },
})

// A command as the list renders it.
type Entry = {
  // Keys the command when it has no value, which the command then makes.
  id: string
  value: string | undefined
  label: string
  keywords?: string[]
  disabled?: boolean
  shortcut?: string
  page?: string
  group?: string
  inPage?: string | null
}

// A command, with its label marked where the search matched it when
// `?highlight` asks, and its shortcut.
function item(h: H, command: Parts, entry: Entry, highlight: boolean) {
  const key = entry.value ?? entry.id
  return (
    command
      // Without a value, the command makes its own, which the id keys.
      .item(h.div.key(entry.id), entry as Entry & { value: string })
      .class("item")
      .children(
        highlight
          ? command
              .itemText(h.span, { id: key, text: entry.label })
              .children(
                ...command
                  .stateOf("item-text", { id: key, text: entry.label })
                  .segments.map(({ text, match }, index) =>
                    match ? h.mark.key(String(index)).children(text) : text
                  )
              )
          : entry.label,
        entry.shortcut
          ? command
              .shortcut(h.span, { id: key, shortcut: entry.shortcut })
              .class("shortcut")
              .children(
                command.stateOf("shortcut", {
                  id: key,
                  shortcut: entry.shortcut,
                }).text
              )
          : null
      )
  )
}

// The data's commands, groups and separators, styled like the composed ones.
function dataCommands(
  h: H,
  command: Parts,
  items: CommandData,
  highlight: boolean,
  group?: string
): View.Children<Message> {
  return items.map((entry, index) => {
    if (typeof entry !== "string" && "type" in entry) {
      if (entry.type === "separator") {
        const id = `separator-${group ?? ""}-${index}`
        return command.separator(h.div.key(id), { id }).class("separator")
      }
      const id = `group-${entry.label ?? index}`
      return command
        .group(h.div.key(id), { id })
        .children(
          entry.label
            ? command
                .groupLabel(h.div, { id, group: id })
                .class("label")
                .children(entry.label)
            : null,
          ...dataCommands(h, command, entry.items, highlight, id)
        )
    }
    const data: CommandDataItem =
      typeof entry === "string" ? { value: entry, label: entry } : entry
    return item(
      h,
      command,
      {
        id: data.value,
        value: data.value,
        label: data.label ?? data.value,
        keywords: data.keywords,
        disabled: data.disabled,
        shortcut: data.shortcut,
        group,
      },
      highlight
    )
  })
}

// The composed pages: the first page's groups, and the theme page.
function composedCommands(
  h: H,
  command: Parts,
  highlight: boolean,
  unvalued: boolean
): View.Children<Message> {
  // A page renders no element of its own, only its commands while it shows.
  const first = command.present("page", {})
    ? f.groups.flatMap((group, index) => {
        const id = `group-${group.label}`
        return [
          index > 0
            ? command
                .separator(h.div.key(`separator-${index}`), {
                  id: `separator-${index}`,
                })
                .class("separator")
            : null,
          command.group(h.div.key(id), { id }).children(
            command
              .groupLabel(h.div, { id, group: id })
              .class("label")
              .children(group.label),
            ...group.items.map((entry) =>
              item(
                h,
                command,
                {
                  ...(entry as Omit<Entry, "id">),
                  id: entry.value,
                  value: unvalued ? undefined : entry.value,
                  group: id,
                  inPage: null,
                },
                highlight
              )
            )
          ),
        ]
      })
    : []
  const theme = command.present("page", { value: "theme" })
    ? f.theme.map((entry) =>
        item(h, command, { ...entry, id: entry.value, inPage: "theme" }, false)
      )
    : []
  return [...first, ...theme]
}

// Everything read from the URL is read once per page or server render.
// `data` renders the same commands from `items`.
function fixture(data = false) {
  const { slow, fail, long, highlight, unvalued, ...options } = commandOptions()
  const items: CommandData | undefined = long
    ? longItems()
    : data
      ? commandData()
      : undefined
  return Html.component({
    name: "Fixture",
    model: FixtureModel,
    message: FixtureMessage,
  }).make({
    init: () => ({ action: "", highlight: "" }),
    update: ($, message) =>
      FixtureMessage.match(message, {
        Acted: ({ action }) => $.evolve({ action }),
        Highlighted: ({ highlight }) => $.evolve({ highlight }),
      }),
    view: (h, model) =>
      h.div.class("fixture").children(
        h.button("Before"),
        Command(h, {
          props: {
            ...options,
            items,
            onAction: () => runAction(slow, fail),
          },
          onEmit: (event) => {
            switch (event._tag) {
              case "Action":
                return FixtureMessage.Acted({
                  action: `action:${event.args[0]}`,
                })
              case "ValueChange":
                return FixtureMessage.Highlighted({
                  highlight: `${event.args[0]}:${event.args[1].reason}`,
                })
              default:
                return undefined
            }
          },
          view: (command) =>
            command
              .root(h.div)
              .class("command")
              .children(
                command
                  .input(h.input)
                  .class("input")
                  .attr("aria-label", f.input),
                command
                  .empty(h.div)
                  .class("empty")
                  .children(command.stateOf("empty").empty ? f.empty : null),
                command
                  .status(h.div)
                  .class("status")
                  .children(
                    command.stateOf("status").loading ? "Loading…" : ""
                  ),
                command
                  .list(h.div)
                  .class("command-list")
                  .children(
                    ...(items
                      ? dataCommands(
                          h,
                          command,
                          command.stateOf("list").items,
                          highlight
                        )
                      : composedCommands(h, command, highlight, unvalued))
                  )
              ),
        }),
        h.button("After"),
        h.output
          .attrs({ role: "status", "aria-label": "Last action" })
          .children(model.action),
        h.output
          .attrs({ role: "status", "aria-label": "Last highlight" })
          .children(model.highlight)
      ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
