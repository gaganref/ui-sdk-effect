import { Subscription, UiSchema, type View } from "effect/ui"
import { Html } from "effect/ui/html"
import { formatShortcut } from "@ui-sdk/core"
import { Menu, menuCheckable } from "@gaganref/ui-sdk-effect/menu"
import { contents } from "@gaganref/ui-sdk-effect/primitive"
import { Effect, Queue, Schema, Stream } from "effect"
import { mountEffect } from "../../effect/mount"

const MenuWithChecks = Menu.with(menuCheckable)

const FixtureModel = Schema.Struct({
  action: Schema.String,
  selections: Schema.Number,
  align: Schema.String,
  open: Schema.Boolean,
})

const FixtureMessage = UiSchema.TaggedEnum({
  Acted: { action: Schema.String },
  Selected: {},
  Aligned: { align: Schema.String },
  Opened: { open: Schema.Boolean },
})
type Msg = typeof FixtureMessage.Type
type H = Html.H<Msg>
type Parts = Parameters<
  NonNullable<Parameters<typeof MenuWithChecks>[1]["view"]>
>[0]

// Messages sent from outside the view: an item's `onSelect` runs as a part's
// callback, which sends no event, and specs close the controlled menu from
// the window.
function outside() {
  const listeners = new Set<(message: Msg) => void>()
  return {
    send: (message: Msg) => listeners.forEach((listener) => listener(message)),
    stream: Stream.callback<Msg>((queue) =>
      Effect.acquireRelease(
        Effect.sync(() => {
          const listener = (message: Msg) => Queue.offerUnsafe(queue, message)
          listeners.add(listener)
          return listener
        }),
        (listener) => Effect.sync(() => listeners.delete(listener))
      )
    ),
  }
}

// A menu's trigger and its content, in its viewport when it has one.
function body(
  h: H,
  menu: Parts,
  trigger: View.Content<Msg, any>,
  content: View.Content<Msg, any>
) {
  return contents(h).children(
    trigger,
    menu.present("content")
      ? menu.present("viewport")
        ? menu.viewport(h.div).children(content)
        : content
      : null
  )
}

function item(
  h: H,
  menu: Parts,
  value: string,
  label: string,
  props: {
    shortcut?: string
    closeOnSelect?: boolean
    onSelect?: (event: Event) => unknown
  } = {}
) {
  return menu
    .item(h.div.key(value), { value, ...props })
    .class("item")
    .children(
      label,
      props.shortcut
        ? menu
            .shortcut(h.span)
            .children(formatShortcut(props.shortcut, menu.state.apple))
        : null
    )
}

const submenu = (
  h: H,
  menu: Parts,
  key: string,
  label: string,
  props: { loop?: boolean; disabled?: boolean },
  entries: [string, string][]
) =>
  MenuWithChecks(h, {
    key,
    props: { parent: menu.api, loop: props.loop },
    view: (sub) =>
      body(
        h,
        sub,
        sub
          .trigger(h.div, { disabled: props.disabled })
          .class("item")
          .children(label),
        sub
          .content(h.div)
          .class("popup")
          .children(
            ...entries.map(([value, text]) => item(h, sub, value, text))
          )
      ),
  })

// Edge cases found while writing the docs examples. Specs close the
// controlled menu from outside it, through `close`.
function build() {
  const messages = outside()
  const offsets = { sideOffset: 8, alignOffset: -4, collisionPadding: 24 }

  const component = Html.component({
    name: "Fixture",
    model: FixtureModel,
    message: FixtureMessage,
  }).make({
    init: () => ({ action: "", selections: 0, align: "left", open: false }),
    update: ($, message) =>
      FixtureMessage.match(message, {
        Acted: ({ action }) => $.evolve({ action }),
        Selected: () => $.evolve({ selections: $.model.selections + 1 }),
        Aligned: ({ align }) => $.evolve({ align }),
        Opened: ({ open }) => $.evolve({ open }),
      }),
    subscriptions: () => [Subscription.make("outside", messages.stream)],
    view: (h, model) =>
      h.div.class("fixture").children(
        h.button("Before"),
        MenuWithChecks(h, {
          key: "edit",
          onEmit: (event) => {
            switch (event._tag) {
              case "Action":
                return FixtureMessage.Acted({ action: event.args[0] })
              case "ValueChange":
                return FixtureMessage.Aligned({ align: event.args[0] })
              default:
                return undefined
            }
          },
          view: (menu) =>
            body(
              h,
              menu,
              menu.trigger(h.button).children("Edit"),
              menu
                .content(h.div)
                .class("popup")
                .children(
                  item(h, menu, "pin", "Pin", {
                    onSelect: (event) => {
                      event.preventDefault()
                      messages.send(FixtureMessage.Selected())
                    },
                  }),
                  item(h, menu, "zoom", "Zoom in", { closeOnSelect: false }),
                  item(h, menu, "erase", "Erase", {
                    shortcut: "mod+backspace",
                  }),
                  item(h, menu, "window", "New window", { shortcut: "alt+n" }),
                  menu.separator(h.div.key("separator")).class("separator"),
                  menu
                    .checkboxItem(h.div.key("autosave"), {
                      value: "autosave",
                      closeOnSelect: true,
                    })
                    .class("item")
                    .children("Autosave"),
                  menu
                    .checkboxItem(h.div.key("pinned"), {
                      value: "pinned",
                      checked: true,
                    })
                    .class("item")
                    .children("Pinned"),
                  menu
                    .radioGroup(h.div.key("align"), {
                      id: "align",
                      name: "align",
                      value: model.align,
                    })
                    .children(
                      menu
                        .groupLabel(h.div, { id: "align", group: "align" })
                        .class("label")
                        .children("Align"),
                      ...[
                        ["left", "Left"],
                        ["right", "Right"],
                      ].map(([value, label]) =>
                        menu
                          .radioItem(h.div.key(value), {
                            value,
                            group: "align",
                          })
                          .class("item")
                          .children(label)
                      )
                    ),
                  submenu(h, menu, "share", "Share", { disabled: true }, [
                    ["email", "Email"],
                  ]),
                  submenu(h, menu, "more", "More", { loop: false }, [
                    ["first", "First"],
                    ["last", "Last"],
                  ])
                )
            ),
        }),
        MenuWithChecks(h, {
          key: "offsets",
          view: (menu) =>
            body(
              h,
              menu,
              menu.trigger(h.button).children("Offsets"),
              menu
                .content(h.div, offsets)
                .class("popup")
                .children(
                  item(h, menu, "one", "One"),
                  item(h, menu, "two", "Two")
                )
            ),
        }),
        MenuWithChecks(h, {
          key: "controlled",
          props: { open: model.open },
          onEmit: (event) =>
            event._tag === "OpenChange"
              ? FixtureMessage.Opened({ open: event.args[0] })
              : undefined,
          view: (menu) =>
            body(
              h,
              menu,
              menu.trigger(h.button).children("Controlled"),
              menu
                .content(h.div)
                .class("popup")
                .children(
                  item(h, menu, "done", "Done", {
                    onSelect: (event) => {
                      event.preventDefault()
                      messages.send(FixtureMessage.Opened({ open: false }))
                    },
                  }),
                  item(h, menu, "later", "Later")
                )
            ),
        }),
        h.button
          .on("click", () => FixtureMessage.Aligned({ align: "right" }))
          .children("Align right"),
        h.button("After"),
        h.output
          .attrs({ role: "status", "aria-label": "Last action" })
          .children(model.action),
        h.output
          .attrs({ role: "status", "aria-label": "Selections" })
          .children(String(model.selections))
      ),
  })
  const close = () => messages.send(FixtureMessage.Opened({ open: false }))
  return { component, close }
}

function fixture() {
  return build().component
}

function mount(root: HTMLElement) {
  const { component, close } = build()
  ;(window as unknown as { __closeControlled: () => void }).__closeControlled =
    close
  return mountEffect(component, root)
}

export { fixture, mount }
