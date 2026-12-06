import { UiSchema, type View } from "effect/ui"
import { Html } from "effect/ui/html"
import { AlertDialog } from "@gaganref/ui-sdk-effect/alert-dialog"
import { Dialog } from "@gaganref/ui-sdk-effect/dialog"
import { Drawer } from "@gaganref/ui-sdk-effect/drawer"
import { Popover } from "@gaganref/ui-sdk-effect/popover"
import { contents } from "@gaganref/ui-sdk-effect/primitive"
import { Schema } from "effect"
import { presentationOption } from "tests/fixtures/presentation.ts"
import { mountEffect } from "../../effect/mount"

const PageMessage = UiSchema.TaggedEnum({
  Left: {},
})

const PageEvents = UiSchema.TaggedEnum({
  Left: {},
})

const FixtureMessage = UiSchema.TaggedEnum({
  Showed: { page: Schema.Literals(["profile", "other"]) },
})

type PageMessage = typeof PageMessage.Type
type H = Html.H<PageMessage>

// Two pages kept alive, as Vue's <KeepAlive> keeps them; the profile's popup
// leaves for the other page while open. ?popup=dialog|alert-dialog|drawer|popover
// picks it, ?container=id renders it there, ?presentation=sheet as a sheet.
function fixture() {
  const params = new URLSearchParams(location.search)
  const container = params.has("container")
    ? document.getElementById(params.get("container")!)
    : undefined
  const popup = params.get("popup") ?? "dialog"

  // The popup's title, a field to type in, a way to leave the page, and Close.
  const fields = (
    h: H,
    title: View.Content<PageMessage, any>,
    close: View.Content<PageMessage, any>
  ): View.Children<PageMessage> => [
    title,
    h.label.class("field").children("Name", h.input),
    h.div
      .class("actions")
      .children(
        h.button.on("click", () => PageMessage.Left()).children("Leave page"),
        close
      ),
  ]

  const popupView = (h: H) => {
    if (popup === "alert-dialog") {
      return AlertDialog(h, {
        props: { container },
        view: (dialog) =>
          contents(h).children(
            dialog.trigger(h.button).children("Edit profile"),
            dialog.present("backdrop")
              ? dialog.backdrop(h.div).class("dialog-backdrop")
              : null,
            dialog.present("content")
              ? dialog
                  .content(h.div)
                  .class("dialog")
                  .children(
                    ...fields(
                      h,
                      dialog
                        .title(h.h2)
                        .class("title")
                        .children("Edit profile"),
                      dialog.close(h.button).children("Close")
                    )
                  )
              : null
          ),
      })
    }
    if (popup === "drawer") {
      return Drawer(h, {
        props: { container },
        view: (drawer) => {
          const content = drawer.present("content")
            ? drawer
                .content(h.div)
                .class("drawer")
                .children(
                  ...fields(
                    h,
                    drawer.title(h.h2).class("title").children("Edit profile"),
                    drawer.close(h.button).children("Close")
                  )
                )
            : null
          return contents(h).children(
            drawer.trigger(h.button).children("Edit profile"),
            drawer.present("backdrop")
              ? drawer.backdrop(h.div).class("dialog-backdrop")
              : null,
            content && drawer.present("viewport")
              ? drawer.viewport(h.div).children(content)
              : content
          )
        },
      })
    }
    if (popup === "popover") {
      return Popover(h, {
        props: { container, modal: true, ...presentationOption() },
        view: (popover) =>
          contents(h).children(
            popover.trigger(h.button).children("Edit profile"),
            popover.present("content")
              ? popover
                  .content(h.div)
                  .class("popup")
                  .children(
                    ...fields(
                      h,
                      popover
                        .title(h.h2)
                        .class("title")
                        .children("Edit profile"),
                      popover.close(h.button).children("Close")
                    )
                  )
              : null
          ),
      })
    }
    return Dialog(h, {
      props: { container, ...presentationOption() },
      view: (dialog) =>
        contents(h).children(
          dialog.trigger(h.button).children("Edit profile"),
          dialog.present("backdrop")
            ? dialog.backdrop(h.div).class("dialog-backdrop")
            : null,
          dialog.present("content")
            ? dialog
                .content(h.div)
                .class("dialog")
                .children(
                  ...fields(
                    h,
                    dialog.title(h.h2).class("title").children("Edit profile"),
                    dialog.close(h.button).children("Close")
                  )
                )
            : null
        ),
    })
  }

  const ProfilePage = Html.component({
    name: "ProfilePage",
    model: Schema.Null,
    message: PageMessage,
    events: PageEvents,
  }).make({
    init: () => null,
    update: ($, message) =>
      PageMessage.match(message, {
        Left: () => $.emit(PageEvents.Left()),
      }),
    view: (h) => h.section.children(popupView(h)),
  })

  const OtherPage = Html.component({
    name: "OtherPage",
    model: Schema.Null,
    message: PageMessage,
    events: PageEvents,
  }).make({
    init: () => null,
    update: ($, message) =>
      PageMessage.match(message, {
        Left: () => $.emit(PageEvents.Left()),
      }),
    view: (h) =>
      h.section.children(
        h.button
          .on("click", () => PageMessage.Left())
          .children("Back to profile")
      ),
  })

  return Html.component({
    name: "Fixture",
    model: Schema.Literals(["profile", "other"]),
    message: FixtureMessage,
  }).make({
    init: () => "profile" as const,
    update: ($, message) =>
      FixtureMessage.match(message, { Showed: ({ page }) => page }),
    view: (h, page) =>
      h.div.class("fixture").children(
        h.button("Before"),
        h.keepAlive((s) =>
          page === "profile"
            ? ProfilePage(s, {
                key: "profile",
                onEmit: () => FixtureMessage.Showed({ page: "other" }),
              })
            : OtherPage(s, {
                key: "other",
                onEmit: () => FixtureMessage.Showed({ page: "profile" }),
              })
        )
      ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
