import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { contents } from "@gaganref/ui-sdk-effect/primitive"
import {
  TriggerMenu,
  type TriggerMenuDataItem,
} from "@gaganref/ui-sdk-effect/trigger-menu"
import { Schema } from "effect"
import {
  fixtureTriggers,
  selectAction,
  triggerMenuFixture as f,
  triggerMenuOptions,
} from "tests/fixtures/trigger-menu.ts"
import { mountEffect } from "../../effect/mount"

const FixtureModel = Schema.Struct({
  action: Schema.String,
  open: Schema.String,
  submitted: Schema.String,
})

const FixtureMessage = UiSchema.TaggedEnum({
  Acted: { action: Schema.String },
  Opened: { open: Schema.String },
  Submitted: { submitted: Schema.String },
})
type FixtureMessage = typeof FixtureMessage.Type

// ?textarea renders the SDK's Textarea in React and Vue, but an element takes
// one part's mount here, so it renders a plain <textarea>. ?controlled is
// React's alone, as in Vue.
function fixture() {
  const { input, empty, autoHighlight, twice } = triggerMenuOptions()
  // Each field's triggers, the same for the page's life.
  const triggers = [fixtureTriggers(), fixtureTriggers()]

  // A field with its label, its hint, its status and its suggestions.
  const composer = (h: Html.H<FixtureMessage>, name: string, index: number) => {
    const id = `trigger-menu-field-${index}`
    return TriggerMenu(h, {
      key: name,
      props: { triggers: triggers[index], autoHighlight },
      onEmit: (event) => {
        switch (event._tag) {
          case "OpenChange":
            return FixtureMessage.Opened({
              open: `${event.args[0]}:${event.args[1].reason}`,
            })
          case "Select":
            return FixtureMessage.Acted({
              action: selectAction(event.args[0], event.args[1].arguments),
            })
          default:
            return undefined
        }
      },
      view: (menu) => {
        const text = { text: true }
        return contents(h).children(
          h.label.class("label").attr("for", id).children(name),
          menu
            .input(input ? h.input : h.textarea)
            .attrs({ id, name: "message" })
            .class("input"),
          menu.present("hint", text)
            ? menu.hint(h.span, text).class("hint")
            : null,
          menu.status(h.div, text).class("status"),
          menu.present("content")
            ? menu
                .content(h.div)
                .class("popup list-popup")
                .children(
                  empty
                    ? menu
                        .empty(h.div)
                        .class("empty")
                        .children(menu.stateOf("empty").empty ? f.empty : null)
                    : null,
                  menu.list(h.div).children(
                    ...(
                      menu.stateOf("list").items as TriggerMenuDataItem[]
                    ).map((item) =>
                      menu
                        .item(h.div.key(String(item.value)), {
                          value: item.value,
                          label: item.label,
                          disabled: item.disabled,
                        })
                        .class("item")
                        .children(item.label)
                    )
                  )
                )
            : null
        )
      },
    })
  }

  return Html.component({
    name: "Fixture",
    model: FixtureModel,
    message: FixtureMessage,
  }).make({
    init: () => ({ action: "", open: "", submitted: "" }),
    update: ($, message) =>
      FixtureMessage.match(message, {
        Acted: ({ action }) => $.evolve({ action }),
        Opened: ({ open }) => $.evolve({ open }),
        Submitted: ({ submitted }) => $.evolve({ submitted }),
      }),
    view: (h, model) =>
      h.div.class("fixture").children(
        h.button("Before"),
        h.form
          .class("composer")
          .attr("aria-label", f.formLabel)
          // What `FormData.get("message")` reads: the first field's text.
          .on("submit", ({ entries }) =>
            FixtureMessage.Submitted({
              submitted: String(
                entries.find(([name]) => name === "message")?.[1] ?? null
              ),
            })
          )
          .children(
            composer(h, f.label, 0),
            twice ? composer(h, "Second", 1) : null,
            h.button.attr("type", "submit").children(f.submit)
          ),
        h.button("After"),
        h.output
          .attrs({ role: "status", "aria-label": "Last action" })
          .children(model.action),
        h.output
          .attrs({ role: "status", "aria-label": "Open" })
          .children(model.open),
        h.output
          .attrs({ role: "status", "aria-label": "Submitted" })
          .children(model.submitted)
      ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
