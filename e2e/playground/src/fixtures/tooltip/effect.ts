import { UiSchema, type View } from "effect/ui"
import { Html } from "effect/ui/html"
import { Popover } from "@gaganref/ui-sdk-effect/popover"
import { contents } from "@gaganref/ui-sdk-effect/primitive"
import {
  ConnectedTooltip,
  createTooltipController,
  Tooltip,
} from "@gaganref/ui-sdk-effect/tooltip"
import { Schema } from "effect"
import {
  tooltipContentOptions,
  tooltipFixture,
  tooltipOptions,
  tooltipParts,
} from "tests/fixtures/tooltip.ts"
import { mountEffect } from "../../effect/mount"

const { save, toolbar, profile, info, publish, iconPopover } = tooltipFixture

type Options = ReturnType<typeof tooltipOptions>

const FixtureMessage = UiSchema.TaggedEnum({
  Acted: { action: Schema.String },
})

type H = Html.H<typeof FixtureMessage.Type>

// A tooltip whose trigger also opens a popover, as `render` composes the two
// triggers in React: the popover's part goes on last, so its attributes win.
function popoverWithTooltip(
  h: H,
  key: string,
  options: Options,
  trigger: View.Input<typeof FixtureMessage.Type, any>,
  tip: string,
  panel: (popover: PopoverParts) => View.Input<typeof FixtureMessage.Type, any>,
  sideOffset?: number
) {
  return Popover(h, {
    key,
    props: { container: options.container },
    view: (popover) =>
      contents(h).children(
        Tooltip(h, {
          props: options,
          view: (t) =>
            contents(h).children(
              t.trigger(popover.trigger(h.button)).children(trigger),
              t.present("content")
                ? t.content(h.div).class("tooltip").children(tip)
                : null
            ),
        }),
        popover.present("content", { sideOffset })
          ? popover
              .content(h.div, { sideOffset })
              .class("popup")
              .children(panel(popover))
          : null
      ),
  })
}

type PopoverParts = Parameters<
  NonNullable<Parameters<typeof Popover>[1]["view"]>
>[0]

// A tooltip on a trigger of its own.
function simple(
  h: H,
  options: Options,
  key: string,
  trigger: (
    build: ReturnType<H["button"]["attr"]>
  ) => ReturnType<H["button"]["attr"]>,
  tip: string,
  tooltipProps: object = {}
) {
  return Tooltip(h, {
    key,
    props: { ...options, ...tooltipProps },
    view: (t) =>
      contents(h).children(
        trigger(t.trigger(h.button)),
        t.present("content")
          ? t.content(h.div).class("tooltip").children(tip)
          : null
      ),
  })
}

// Everything read from the URL, and the controller, is made once per page or
// server render.
function fixture() {
  const controller = createTooltipController()
  const options = tooltipOptions()
  const content = tooltipContentOptions()
  const parts = tooltipParts()
  return Html.component({
    name: "Fixture",
    model: Schema.String,
    message: FixtureMessage,
  }).make({
    init: () => "",
    update: (_$, message) =>
      FixtureMessage.match(message, { Acted: ({ action }) => action }),
    view: (h, action) =>
      h.div.class("fixture tooltip-page").children(
        h.button("Before"),
        Tooltip(h, {
          props: {
            ...options,
            controller,
            defaultOpen: parts.open,
            shortcut: save.shortcut,
          },
          view: (t) =>
            contents(h).children(
              t
                .trigger(h.button)
                .disabled(parts.nativeDisabled)
                .on("click", () => FixtureMessage.Acted({ action: "save" }))
                .children(save.trigger),
              t.present("content", content)
                ? t
                    .content(h.div, content)
                    .class("tooltip")
                    .children(
                      t.arrow(h.div).class("arrow"),
                      save.content,
                      t.shortcut(h.span).children(t.stateOf("shortcut").text)
                    )
                : null
            ),
        }),
        h.div
          .class("toolbar")
          .attrs({ role: "group", "aria-label": "Formatting" })
          .children(
            ...toolbar.map((item) =>
              simple(
                h,
                options,
                item.content,
                (button) =>
                  button.children(
                    h.span.attr("aria-hidden", "true").children(item.icon)
                  ),
                item.content
              )
            )
          ),
        popoverWithTooltip(
          h,
          "profile",
          options,
          profile.trigger,
          profile.content,
          (popover) =>
            contents(h).children(
              popover.title(h.h2).class("title").children(profile.popover),
              h.div.class("actions").children(
                simple(
                  h,
                  options,
                  "help",
                  (button) => button.children(profile.help.trigger),
                  profile.help.content
                ),
                popover.close(h.button).children(profile.close)
              )
            ),
          8
        ),
        simple(
          h,
          options,
          "info",
          (button) =>
            button
              .attr("aria-label", info.trigger)
              .children(h.span.attr("aria-hidden", "true").children("i")),
          info.content,
          { toggleable: true }
        ),
        // The button only looks disabled, and its press does nothing while
        // `aria-disabled` is "true", which the fixture keeps it.
        parts.disabled
          ? simple(
              h,
              options,
              "publish",
              (button) =>
                button.attr("aria-disabled", "true").children(publish.trigger),
              publish.content
            )
          : null,
        parts.iconPopover
          ? popoverWithTooltip(
              h,
              "icon",
              options,
              h.span.attr("aria-hidden", "true").children(iconPopover.icon),
              iconPopover.content,
              () => iconPopover.popover
            )
          : null,
        parts.iconPopover
          ? Popover(h, {
              key: "unnamed",
              props: { container: options.container },
              view: (popover) =>
                contents(h).children(
                  popover
                    .trigger(h.button)
                    .children(
                      h.span
                        .attr("aria-hidden", "true")
                        .children(iconPopover.unnamed)
                    ),
                  popover.present("content")
                    ? popover
                        .content(h.div)
                        .class("popup")
                        .children(iconPopover.popover)
                    : null
                ),
            })
          : null,
        h.button("After"),
        h.output
          .attrs({ role: "status", "aria-label": "Last action" })
          .children(action),
        h.button
          .on("click", () => {
            void controller.open()
            return undefined
          })
          .children("Open with controller"),
        parts.shortcut
          ? ConnectedTooltip(h, {
              props: { controller },
              view: (remote) =>
                remote
                  .trigger(h.button)
                  .children(
                    `${tooltipFixture.shortcut.trigger} `,
                    remote
                      .shortcut(h.span)
                      .children(remote.stateOf("shortcut")?.text)
                  ),
            })
          : null
      ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
