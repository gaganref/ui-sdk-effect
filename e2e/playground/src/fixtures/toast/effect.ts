import { Mount, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { confirm } from "@gaganref/ui-sdk-effect/alert-dialog"
import { Dialog } from "@gaganref/ui-sdk-effect/dialog"
import { OverlayHost } from "@gaganref/ui-sdk-effect/overlays"
import { contents } from "@gaganref/ui-sdk-effect/primitive"
import { ToastRegion } from "@gaganref/ui-sdk-effect/toast"
import { Effect, Queue, Schema, Stream } from "effect"
import { toastFixture, toastOptions, usesHost } from "tests/fixtures/toast.ts"
import { mountEffect } from "../../effect/mount"
import { createFixtureToasts } from "./shared"

const FixtureMessage = UiSchema.TaggedEnum({
  Acted: { action: Schema.String },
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

// The page's toaster and its region, or with ?host, the overlay host, which
// renders the toaster's region and what confirm() asks.
function fixture() {
  // A toast's action reports to "Last action" from inside the toaster, once
  // the page is mounted.
  let record: (action: string) => void = () => {}
  const toasts = createFixtureToasts<string>((action) => record(action))
  const options = toastOptions()
  const host = usesHost()
  const listen = (send: (message: FixtureMessage) => void) => {
    record = (action) => send(FixtureMessage.Acted({ action }))
    return () => {
      record = () => {}
    }
  }
  const run = (show: () => unknown) => () => {
    show()
    return undefined
  }
  const ask = run(async () => {
    const { title, confirm: confirmLabel, cancel } = toastFixture.confirm
    const yes = await confirm({ title, confirmLabel, cancelLabel: cancel })
    record(yes ? "confirmed" : "declined")
  })

  return Html.component({
    name: "Fixture",
    model: Schema.String,
    message: FixtureMessage,
  }).make({
    init: () => "",
    update: (_$, message) =>
      FixtureMessage.match(message, { Acted: ({ action }) => action }),
    view: (h, action) =>
      h.div
        .class("fixture")
        .onMount(Listen({ listen }))
        .children(
          h.button("Before"),
          h.button
            .on("click", run(toasts.basic))
            .children(toastFixture.basic.trigger),
          h.button
            .on("click", run(toasts.success))
            .children(toastFixture.success.trigger),
          h.button
            .on("click", run(toasts.error))
            .children(toastFixture.error.trigger),
          h.button
            .on("click", run(toasts.promise))
            .children(toastFixture.promise.trigger),
          Dialog(h, {
            view: (dialog) => {
              const panel = dialog
                .content(h.div)
                .class("dialog")
                .children(
                  dialog
                    .title(h.h2)
                    .class("title")
                    .children(toastFixture.dialog.title),
                  h.button
                    .on("click", run(toasts.basic))
                    .children(toastFixture.dialog.toast),
                  dialog.close(h.button).children(toastFixture.dialog.close)
                )
              return contents(h).children(
                dialog.trigger(h.button).children(toastFixture.dialog.trigger),
                dialog.present("content")
                  ? dialog.present("viewport")
                    ? dialog.viewport(h.div).children(panel)
                    : panel
                  : null
              )
            },
          }),
          host
            ? h.button.on("click", ask).children(toastFixture.confirm.trigger)
            : null,
          h.button("After"),
          h.output
            .attrs({ role: "status", "aria-label": "Last action" })
            .children(action),
          host
            ? OverlayHost(h, {
                props: {
                  toast: { ...options, class: "toast-region" },
                  renderToast: (h, region, { toast }) => {
                    const part = { id: toast.id }
                    return region
                      .root(h.li.key(toast.id), part)
                      .class("toast")
                      .children(
                        toast.title != null
                          ? region.title(h.div, part).children(toast.title)
                          : null,
                        toast.description != null
                          ? region
                              .description(h.div, part)
                              .children(toast.description)
                          : null,
                        toast.action
                          ? region
                              .action(h.button, {
                                id: `${toast.id}-action`,
                                toast: toast.id,
                              })
                              .attr("type", "button")
                              .children(toast.action.label)
                          : null,
                        toast.cancel
                          ? region
                              .close(h.button, {
                                id: `${toast.id}-close`,
                                toast: toast.id,
                                action: toast.cancel.onCancel,
                              })
                              .attr("type", "button")
                              .children(toast.cancel.label)
                          : null
                      )
                  },
                },
              })
            : ToastRegion(h, {
                props: { ...options, toaster: toasts.toast },
                view: (region) =>
                  region
                    .region(h.section)
                    .class("toast-region")
                    .children(
                      region.list(h.ol).children(
                        ...region.stateOf("region").toasts.map(({ toast }) => {
                          const part = { id: toast.id }
                          const action = {
                            id: `${toast.id}-action`,
                            toast: toast.id,
                          }
                          const href = toast.action?.href
                          return region
                            .root(h.li.key(toast.id), part)
                            .class("toast")
                            .children(
                              toast.title != null
                                ? region
                                    .title(h.div, part)
                                    .class("toast-title")
                                    .children(String(toast.title))
                                : null,
                              toast.description != null
                                ? region
                                    .description(h.div, part)
                                    .class("toast-description")
                                    .children(String(toast.description))
                                : null,
                              toast.action
                                ? (href
                                    ? region
                                        .action(h.a, action)
                                        .attr("href", href)
                                    : region
                                        .action(h.button, action)
                                        .attr("type", "button")
                                  )
                                    .class("toast-action")
                                    .children(String(toast.action.label))
                                : null,
                              region
                                .close(h.button, {
                                  id: `${toast.id}-close`,
                                  toast: toast.id,
                                })
                                .attr("type", "button")
                                .class("toast-close")
                                .children(toastFixture.dismiss)
                            )
                        })
                      )
                    ),
              })
        ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
