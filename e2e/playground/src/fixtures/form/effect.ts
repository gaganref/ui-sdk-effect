import { Command, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Field, FieldSet } from "@gaganref/ui-sdk-effect/field"
import { Input, InputGroup } from "@gaganref/ui-sdk-effect/input"
import { Textarea } from "@gaganref/ui-sdk-effect/textarea"
import { Effect, Schema } from "effect"
import {
  formFixture as f,
  formOptions,
  invalidOf,
  messageOf,
  save,
  serializeData,
  without,
  type FormErrors,
} from "tests/fixtures/form.ts"
import { mountEffect } from "../../effect/mount"

const Errors = Schema.UndefinedOr(
  Schema.Record(
    Schema.String,
    Schema.UndefinedOr(
      Schema.Union([Schema.String, Schema.Array(Schema.String)])
    )
  )
)

const Entries = Schema.Array(Schema.Tuple([Schema.String, Schema.String]))

const FixtureModel = Schema.Struct({
  errors: Errors,
  action: Schema.String,
  submitted: Schema.String,
  username: Schema.String,
  contactDisabled: Schema.Boolean,
  pending: Schema.Boolean,
})

const FixtureMessage = UiSchema.TaggedEnum({
  Acted: { action: Schema.String },
  ChangedUsername: { action: Schema.String, value: Schema.String },
  ClearedError: { name: Schema.String },
  Submitted: { entries: Entries },
  Saved: { errors: Errors, submitted: Schema.String },
  SaveFailed: {},
  Reset: {},
  ToggledContact: {},
})
type FixtureMessage = typeof FixtureMessage.Type

// The Model's errors as the fixture's helpers type them: a field's messages
// are the Model's own, never changed in place.
const errorsOf = (model: typeof FixtureModel.Type) =>
  model.errors as FormErrors | undefined

type H = Html.H<FixtureMessage>
type FieldParts = Parameters<
  NonNullable<Parameters<typeof Field>[1]["view"]>
>[0]

// A field's error while it shows: the server's message for the field, or the
// browser's own.
function error(
  h: H,
  field: FieldParts,
  errors: FormErrors | undefined,
  name: string
) {
  const part = { value: `${name}-error` }
  return field.present("error", part)
    ? field
        .error(h.div, part)
        .class("field-error")
        .children(
          messageOf(errors, name) || field.stateOf("error", part).message
        )
    : null
}

// Everything read from the URL is read once per page or server render.
function fixture() {
  const options = formOptions()

  // The fake server, which answers with the errors to show, if any. A failed
  // call leaves the page as it was.
  const Save = Command.make(
    "Save",
    { args: { entries: Entries } },
    ({ entries }) =>
      Effect.tryPromise(() => {
        const data = new FormData()
        for (const [key, value] of entries) {
          data.append(key, value)
        }
        return Promise.resolve(save(data, options.action)).then((errors) => ({
          errors,
          submitted: serializeData(data),
        }))
      }).pipe(
        Effect.match({
          onFailure: () => FixtureMessage.SaveFailed(),
          onSuccess: ({ errors, submitted }) =>
            FixtureMessage.Saved({ errors, submitted }),
        })
      )
  )

  return Html.component({
    name: "Fixture",
    model: FixtureModel,
    message: FixtureMessage,
  }).make({
    init: () => ({
      errors: options.errors,
      action: "",
      submitted: "",
      username: "",
      contactDisabled: false,
      pending: false,
    }),
    update: ($, message) =>
      FixtureMessage.match(message, {
        Acted: ({ action }) => $.evolve({ action }),
        ChangedUsername: ({ action, value }) =>
          $.evolve({
            action,
            username: value,
            errors: without(errorsOf($.model), f.username.name),
          }),
        ClearedError: ({ name }) =>
          $.evolve({ errors: without(errorsOf($.model), name) }),
        Submitted: ({ entries }) =>
          $.model.pending
            ? $.model
            : $.evolve({ pending: true }).run(Save.make({ entries })),
        Saved: ({ errors, submitted }) =>
          $.evolve({
            pending: false,
            errors,
            ...(errors ? {} : { submitted }),
          }),
        SaveFailed: () => $.evolve({ pending: false }),
        Reset: () => $.evolve({ errors: undefined }),
        ToggledContact: () =>
          $.evolve({ contactDisabled: !$.model.contactDisabled }),
      }),
    view: (h, model) => {
      const errors = errorsOf(model)
      return h.div.class("fixture").children(
        h.button("Before"),
        h.form
          .class("form")
          .attr("aria-label", f.formLabel)
          .on("submit", ({ entries }) => FixtureMessage.Submitted({ entries }))
          .on("reset", () => FixtureMessage.Reset())
          .children(
            FieldSet(h, {
              key: "field-set-1",
              props: { disabled: options.disabled || undefined },
              view: (set) =>
                set
                  .set(h.fieldset)
                  .class("form")
                  .children(
                    set.legend(h.legend).children(f.profile.legend),
                    set.description(h.p).children(f.profile.description),
                    Field(h, {
                      key: "field-1",
                      props: {
                        name: f.username.name,
                        invalid: invalidOf(errors, f.username.name),
                      },
                      view: (field) =>
                        field.root(h.div).children(
                          field
                            .label(h.label)
                            .class("label")
                            .children(f.username.label),
                          Input(h, {
                            key: "input-1",
                            props: {
                              ...(options.controlled && {
                                value: model.username,
                              }),
                              onValueChange: (value, details) => {
                                if (options.noDigits && /\d/.test(value)) {
                                  details.cancel()
                                }
                              },
                            },
                            onEmit: (event) =>
                              event._tag === "ValueChange"
                                ? FixtureMessage.ChangedUsername({
                                    action: `${f.username.name}:${event.args[0]}:${event.args[1].reason}`,
                                    value: event.args[0],
                                  })
                                : undefined,
                            view: (input) => {
                              const control = input
                                .root(field.control(h.input), {
                                  required: true,
                                })
                                .class("input")
                                .attr("minlength", "3")
                              return options.controlled
                                ? control.value(model.username)
                                : control
                            },
                          }),
                          field
                            .description(h.p, { value: "username-description" })
                            .children(f.username.description),
                          error(h, field, errors, f.username.name)
                        ),
                    }),
                    Field(h, {
                      key: "field-2",
                      props: {
                        name: f.bio.name,
                        invalid: invalidOf(errors, f.bio.name),
                      },
                      view: (field) =>
                        field.root(h.div).children(
                          field
                            .label(h.label)
                            .class("label")
                            .children(f.bio.label),
                          Textarea(h, {
                            key: "textarea-1",
                            props: {
                              autoResize: true,
                              submitShortcut: options.submitShortcut,
                            },
                            view: (textarea) =>
                              textarea
                                .root(field.control(h.textarea))
                                .class("textarea"),
                          }),
                          field
                            .description(h.p, { value: "bio-description" })
                            .children(f.bio.description),
                          error(h, field, errors, f.bio.name)
                        ),
                    })
                  ),
            }),
            FieldSet(h, {
              key: "field-set-2",
              props: { disabled: model.contactDisabled || undefined },
              view: (set) =>
                set
                  .set(h.fieldset)
                  .class("form")
                  .children(
                    set.legend(h.legend).children(f.contact.legend),
                    Field(h, {
                      key: "field-3",
                      props: {
                        name: f.email.name,
                        invalid: invalidOf(errors, f.email.name),
                      },
                      view: (field) =>
                        field.root(h.div).children(
                          field
                            .label(h.label)
                            .class("label")
                            .children(f.email.label),
                          Input(h, {
                            key: "input-2",
                            props: { defaultValue: f.email.defaultValue },
                            onEmit: (event) =>
                              event._tag === "ValueChange"
                                ? FixtureMessage.ClearedError({
                                    name: f.email.name,
                                  })
                                : undefined,
                            view: (input) =>
                              input
                                .root(field.control(h.input))
                                .class("input")
                                .attrs({
                                  type: "email",
                                  value: f.email.defaultValue,
                                }),
                          }),
                          error(h, field, errors, f.email.name)
                        ),
                    }),
                    Field(h, {
                      key: "field-4",
                      props: { name: f.website.name },
                      view: (field) =>
                        field.root(h.div).children(
                          field
                            .label(h.label)
                            .class("label")
                            .children(f.website.label),
                          InputGroup(h, {
                            key: "input-group-1",
                            view: (group) =>
                              group
                                .group(h.div)
                                .class("input-group")
                                .children(
                                  h.span.children(f.website.prefix),
                                  Input(h, {
                                    key: "input-3",
                                    onEmit: (event) =>
                                      event._tag === "ValueChange"
                                        ? FixtureMessage.Acted({
                                            action: `${f.website.name}:${event.args[0]}:${event.args[1].reason}`,
                                          })
                                        : undefined,
                                    view: (input) =>
                                      input
                                        .root(field.control(h.input))
                                        .class("input"),
                                  }),
                                  group.present("clear")
                                    ? group
                                        .clear(h.button)
                                        .attr("aria-label", f.website.clear)
                                        .children("×")
                                    : null
                                ),
                          })
                        ),
                    })
                  ),
            }),
            h.div
              .class("row")
              .children(
                h.button.attr("type", "submit").children("Save"),
                h.button.attr("type", "reset").children("Reset")
              )
          ),
        h.button
          .attr("type", "button")
          .on("click", () => FixtureMessage.ToggledContact())
          .children("Toggle contact"),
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
