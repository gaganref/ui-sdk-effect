// `PartAttributesProvider` gives the parts of a primitive below it their
// attributes, joined to the author's, and leaves other primitives alone.
import { button } from "@ui-sdk/core/button"
import { popover } from "@ui-sdk/core/popover"
import { tabs } from "@ui-sdk/core/tabs"
import { UiSchema, type View } from "effect/ui"
import { Html } from "effect/ui/html"
import { Effect, Schema } from "effect"
import { expect, test } from "vitest"
import { Button } from "../src/button"
import {
  ConnectedPopover,
  createPopoverController,
  Popover,
} from "../src/popover"
import {
  contents,
  type PartAttributes,
  PartAttributesProvider,
} from "../src/primitive"
import { Tabs } from "../src/tabs"
import { mounted, renderToString, tick } from "./helpers"

HTMLElement.prototype.showPopover ??= function () {}
HTMLElement.prototype.hidePopover ??= function () {}

type H = Html.H<never>

const classes: Record<string, string> = {
  root: "theme-root",
  list: "theme-list",
  tab: "theme-tab",
  panel: "theme-panel",
}

const themed: PartAttributes<typeof tabs> = (slot) => ({
  class: classes[slot],
  "data-theme": "light",
})

const tabsView = (h: H) =>
  Tabs(h, {
    props: { defaultValue: "a" },
    view: (parts) =>
      parts
        .root(h.div)
        .children(
          parts
            .list(h.div)
            .children(
              parts.tab(h.button, { value: "a" }).children("A"),
              parts.tab(h.button, { value: "b" }).class("ms-auto").children("B")
            ),
          parts
            .panel(h.div, { value: "a" })
            .children(
              Button(h, { view: (b) => b.root(h.button).children("Inner") })
            )
        ),
  })

const page = (view: (h: H) => View.Input<never, any>) =>
  Html.component({
    name: "Page",
    model: Schema.Null,
    message: Schema.Never,
  }).make({
    init: () => null,
    update: ($) => $.model,
    view: (h) => h.div.children(view(h)),
  })

test("every part of the primitive below the provider takes what it gives, and the author's class stays", () =>
  mounted(
    page((h) =>
      PartAttributesProvider(h, {
        props: { primitive: tabs, attributes: themed },
        view: () => tabsView(h),
      })
    ),
    (app) =>
      Effect.sync(() => {
        const list = app.querySelector('[role="tablist"]')!
        expect(list.parentElement!.classList.contains("theme-root")).toBe(true)
        expect(list.className).toBe("theme-list")
        const [first, second] = app.querySelectorAll('[role="tab"]')
        expect(first!.className).toBe("theme-tab")
        expect(second!.classList.contains("ms-auto")).toBe(true)
        expect(second!.classList.contains("theme-tab")).toBe(true)
        expect(second!.getAttribute("data-theme")).toBe("light")
        // The part's own attributes stay.
        expect(second!.getAttribute("role")).toBe("tab")
        expect(app.querySelector('[role="tabpanel"]')!.className).toBe(
          "theme-panel"
        )
        // Another primitive's parts are left alone.
        const inner = [...app.querySelectorAll("button")].find(
          (el) => el.textContent === "Inner"
        )!
        expect(inner.hasAttribute("class")).toBe(false)
        expect(inner.hasAttribute("data-theme")).toBe(false)
      })
  ))

test("the nearest provider wins, and one for another primitive passes through", () =>
  mounted(
    page((h) =>
      PartAttributesProvider(h, {
        props: { primitive: tabs, attributes: themed },
        view: () =>
          PartAttributesProvider(h, {
            props: {
              primitive: button,
              attributes: () => ({ class: "theme-button" }),
            },
            view: () =>
              PartAttributesProvider(h, {
                props: {
                  primitive: tabs,
                  attributes: (slot: string) => ({
                    class: slot === "tab" ? ["near", { off: false }] : "",
                    style: { marginTop: 4, opacity: 0.5 },
                  }),
                },
                view: () => tabsView(h),
              }),
          }),
      })
    ),
    (app) =>
      Effect.sync(() => {
        const [first] = app.querySelectorAll<HTMLElement>('[role="tab"]')
        expect(first!.className).toBe("near")
        expect(first!.style.marginTop).toBe("4px")
        expect(first!.style.opacity).toBe("0.5")
        expect(app.querySelector('[role="tablist"]')!.className).toBe("")
        const inner = [...app.querySelectorAll("button")].find(
          (el) => el.textContent === "Inner"
        )!
        expect(inner.className).toBe("theme-button")
      })
  ))

test("a server renders what it gives", async () => {
  const html = await renderToString(
    page((h) =>
      PartAttributesProvider(h, {
        props: { primitive: tabs, attributes: themed },
        view: () => tabsView(h),
      })
    )
  )
  expect(html).toMatch(
    /<div[^>]*role="tablist"[^>]*class="theme-list"|<div[^>]*class="theme-list"[^>]*role="tablist"/
  )
  expect(html).toContain('class="ms-auto theme-tab"')
})

test("a new function gives the parts what it returns", () => {
  const Message = UiSchema.TaggedEnum({ Swapped: {} })
  const Page = Html.component({
    name: "Page",
    model: Schema.Boolean,
    message: Message,
  }).make({
    init: () => false,
    update: () => true,
    view: (h, swapped) =>
      h.div.children(
        h.button.attr("id", "swap").on("click", Message.Swapped()),
        PartAttributesProvider(h, {
          props: {
            primitive: tabs,
            attributes: swapped
              ? () => ({ class: "dark" })
              : () => ({ class: "light" }),
          },
          view: () => tabsView(h),
        })
      ),
  })
  return mounted(Page, (app) =>
    Effect.gen(function* () {
      const list = () => app.querySelector('[role="tablist"]')!
      expect(list().className).toBe("light")
      app.querySelector<HTMLElement>("#swap")!.click()
      yield* tick
      expect(list().className).toBe("dark")
    })
  )
})

test("a trigger outside the root takes the provider around its root", () => {
  const controller = createPopoverController()
  return mounted(
    page((h) =>
      contents(h).children(
        ConnectedPopover(h, {
          props: { controller },
          view: (remote) => remote.trigger(h.button).children("Open"),
        }),
        PartAttributesProvider(h, {
          props: {
            primitive: popover,
            attributes: (slot: string) => ({ class: `popover-${slot}` }),
          },
          view: () =>
            Popover(h, {
              props: { controller },
              view: (popover) =>
                contents(h).children(popover.trigger(h.button).children("In")),
            }),
        })
      )
    ),
    (app) =>
      Effect.gen(function* () {
        controller.open()
        yield* tick
        const outside = [...app.querySelectorAll("button")].find(
          (el) => el.textContent === "Open"
        )!
        expect(outside.className).toBe("popover-trigger")
      })
  )
})
