import { Subscription, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Button } from "@gaganref/ui-sdk-effect/button"
import { Separator } from "@gaganref/ui-sdk-effect/separator"
import {
  createToggleGroupController,
  Toggle,
  ToggleGroup,
} from "@gaganref/ui-sdk-effect/toggle"
import { Effect, Schema, Stream } from "effect"
import { changedValue, toggleOptions } from "tests/fixtures/page.ts"
import { toggleAction, toggleFixture } from "tests/fixtures/toggle.ts"
import { mountEffect } from "../../effect/mount"

type Msg = typeof FixtureMessage.Type

// A Promise and the buttons that settle it. Waiting again before it settles
// gets the same Promise, so a button's action and the fixture's subscription
// wait on one.
function gate() {
  let settle: { resolve: () => void; reject: (reason: Error) => void } | null =
    null
  let current: Promise<void> | null = null
  return {
    wait: () =>
      (current ??= new Promise<void>(
        (resolve, reject) => (settle = { resolve, reject })
      ).finally(() => (current = null))),
    resolve: () => settle?.resolve(),
    reject: () => settle?.reject(new Error("Offline")),
  }
}

const FixtureModel = Schema.Struct({
  action: Schema.String,
  submissions: Schema.Number,
  publishing: Schema.Boolean,
  pressedWith: Schema.String,
})

const FixtureMessage = UiSchema.TaggedEnum({
  Acted: { action: Schema.String },
  Saved: { source: Schema.String },
  Submitted: {},
  Published: {},
  FailedPublishing: {},
})

// A Button's `action` makes it pending while its Promise is unsettled. Its
// `Action` event says what pressed it, which "Pressed with" shows.
function fixture() {
  const formatting = createToggleGroupController()
  const { cancel, defaultPressed, disabled, alignment, ...groupOptions } =
    toggleOptions()
  const saving = gate()
  const publishing = gate()
  // Each group's value, to tell which toggle a change touches.
  const values: Record<string, string[]> = {
    alignment: alignment ? [alignment] : toggleFixture.alignment.defaultValue,
    formatting: toggleFixture.formatting.defaultValue,
  }

  // Runs before the change, so it can cancel the one the URL names.
  function onPressedChange(_pressed: boolean, details: { cancel: () => void }) {
    if (cancel === toggleFixture.toggle.value) {
      details.cancel()
    }
  }

  const group = (
    h: Html.H<Msg>,
    { name, label, items }: typeof toggleFixture.alignment,
    props: {
      multiple?: boolean
      disabled?: boolean
      controller?: typeof formatting
    }
  ) =>
    ToggleGroup(h, {
      key: name,
      props: {
        defaultValue: values[name],
        ...groupOptions,
        ...props,
        onValueChange: (value: string[], details: { cancel: () => void }) => {
          if (cancel && changedValue(values[name]!, value) === cancel) {
            details.cancel()
            return
          }
          values[name] = value
        },
      },
      onEmit: (event) =>
        event._tag === "ValueChange"
          ? FixtureMessage.Acted({
              action: toggleAction.group(name, [...event.args[0]]),
            })
          : undefined,
      view: (toggles) =>
        toggles
          .group(h.div)
          .class("toggle-group")
          .attr("aria-label", label)
          .children(
            ...items.map((item) =>
              Toggle(h, {
                key: item.value,
                props: {
                  group: () => toggles.api,
                  value: item.value,
                  disabled: item.disabled,
                },
                view: (toggle) =>
                  toggle.root(h.button).class("toggle").children(item.label),
              })
            )
          ),
    })

  return Html.component({
    name: "Fixture",
    model: FixtureModel,
    message: FixtureMessage,
  }).make({
    init: () => ({
      action: "",
      submissions: 0,
      publishing: false,
      pressedWith: "",
    }),
    update: ($, message) =>
      FixtureMessage.match(message, {
        Acted: ({ action }) =>
          $.evolve({
            action,
            publishing: action === "publishing" || $.model.publishing,
          }),
        Saved: ({ source }) =>
          $.evolve({ action: "save", pressedWith: source }),
        Submitted: () => $.evolve({ submissions: $.model.submissions + 1 }),
        Published: () => $.evolve({ action: "published", publishing: false }),
        FailedPublishing: () => $.evolve({ publishing: false }),
      }),
    // While publishing, waits on the Promise the buttons below settle.
    subscriptions: ({ model }) => [
      model.publishing &&
        Subscription.make(
          "publishing",
          Stream.fromEffect(
            Effect.tryPromise(publishing.wait).pipe(
              Effect.match({
                onSuccess: () => FixtureMessage.Published(),
                onFailure: () => FixtureMessage.FailedPublishing(),
              })
            )
          )
        ),
    ],
    view: (h, model) =>
      h.div.class("fixture").children(
        h.button("Before"),
        Toggle(h, {
          props: { defaultPressed, onPressedChange },
          onEmit: (event) =>
            event._tag === "PressedChange"
              ? FixtureMessage.Acted({
                  action: toggleAction.toggle(event.args[0]),
                })
              : undefined,
          view: (toggle) =>
            toggle
              .root(h.button)
              .class("toggle")
              .children(toggleFixture.toggle.label),
        }),
        group(h, toggleFixture.alignment, {}),
        Separator(h, {
          key: "vertical",
          props: { orientation: "vertical" },
          view: (separator) => separator.root(h.div).class("rule"),
        }),
        group(h, toggleFixture.formatting, {
          multiple: true,
          disabled,
          controller: formatting,
        }),
        h.form
          .attr("aria-label", toggleFixture.form.label)
          .on("submit", () => FixtureMessage.Submitted())
          .children(
            h.label.children(
              `${toggleFixture.form.field} `,
              h.input.attrs({
                name: "name",
                value: toggleFixture.form.defaultName,
              })
            ),
            Button(h, {
              key: "submit",
              props: { type: "submit", action: saving.wait },
              view: (button) =>
                button.root(h.button).class("button").children("Submit"),
            }),
            Button(h, {
              key: "reset",
              props: { type: "reset" },
              view: (button) =>
                button.root(h.button).class("button").children("Reset"),
            }),
            // Disabled buttons run nothing, so they have no handler.
            Button(h, {
              key: "delete",
              props: { disabled: true },
              view: (button) =>
                button.root(h.button).class("button").children("Delete"),
            }),
            Button(h, {
              key: "archive",
              props: {
                type: "submit",
                disabled: true,
                focusableWhenDisabled: true,
              },
              view: (button) =>
                button.root(h.button).class("button").children("Archive"),
            })
          ),
        Button(h, {
          key: "save",
          onEmit: (event) =>
            event._tag === "Action"
              ? FixtureMessage.Saved({ source: event.args[1].source })
              : undefined,
          view: (button) =>
            button.root(h.button).class("button").children("Save"),
        }),
        Button(h, {
          key: "publish",
          props: { action: publishing.wait },
          view: (button) =>
            button
              .root(h.button)
              .class("button")
              .on("click", () =>
                model.publishing
                  ? undefined
                  : FixtureMessage.Acted({ action: "publishing" })
              )
              .children("Publish"),
        }),
        h.button
          .on("click", () => {
            formatting.setValue([])
            return undefined
          })
          .children("Clear formatting"),
        h.button
          .on("click", () => {
            saving.resolve()
            return undefined
          })
          .children("Finish saving"),
        h.button
          .on("click", () => {
            publishing.resolve()
            return undefined
          })
          .children("Finish publishing"),
        h.button
          .on("click", () => {
            publishing.reject()
            return undefined
          })
          .children("Fail publishing"),
        Button(h, {
          key: "docs",
          view: (button) =>
            button
              .root(h.a)
              .class("button")
              .attr("href", toggleFixture.docs.href)
              .children(toggleFixture.docs.label),
        }),
        Button(h, {
          key: "changelog",
          props: { disabled: true },
          view: (button) =>
            button
              .root(h.a)
              .class("button")
              .attr("href", toggleFixture.changelog.href)
              .children(toggleFixture.changelog.label),
        }),
        Separator(h, {
          key: "rule",
          view: (separator) => separator.root(h.div).class("rule"),
        }),
        Separator(h, {
          key: "decorative",
          props: { decorative: true },
          view: (separator) => separator.root(h.div).class("rule"),
        }),
        h.button("After"),
        h.output
          .attrs({ role: "status", "aria-label": "Last action" })
          .children(model.action),
        h.output
          .attr("aria-label", "Submissions")
          .children(String(model.submissions)),
        h.output.attr("aria-label", "Pressed with").children(model.pressedWith)
      ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
