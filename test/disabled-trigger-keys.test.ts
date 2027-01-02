// A Button and a Dialog's trigger on one element: while the Button refuses
// presses, Enter and Space open the Dialog no more than a click does.
import { Html } from "effect/ui/html"
import { Effect, Schema } from "effect"
import { describe, expect, it } from "vitest"
import { Button } from "../src/button"
import { Dialog } from "../src/dialog"
import { Menu } from "../src/menu"
import { Tooltip } from "../src/tooltip"
import { mounted, tick } from "./helpers"

type Element = "link" | "button"

const app = (element: Element, refusing: boolean) =>
  Html.component({
    name: "App",
    model: Schema.Null,
    message: Schema.Never,
  }).make({
    init: () => null,
    update: ($) => $.model,
    view: (h) =>
      Dialog(h, {
        view: (dialog) =>
          h.div.children(
            Button(h, {
              props: { disabled: refusing, focusableWhenDisabled: true },
              view: (button) =>
                button
                  .root(
                    dialog.trigger(
                      element === "link" ? h.a.attr("href", "#open") : h.button
                    )
                  )
                  .attr("id", "trigger")
                  .children("Open"),
            }),
            dialog.present("content")
              ? dialog
                  .content(h.div)
                  .attr("id", "content")
                  .children(dialog.title(h.h2).children("Title"))
              : null
          ),
      }),
  })

type Press = "click" | "Enter" | "Space"

const press = (trigger: HTMLElement, how: Press, init: KeyboardEventInit = {}) => {
  if (how === "click") {
    trigger.click()
    return
  }
  const key = how === "Enter" ? "Enter" : " "
  for (const type of ["keydown", "keyup"]) {
    trigger.dispatchEvent(
      new KeyboardEvent(type, { ...init, key, bubbles: true, cancelable: true })
    )
  }
}

const opens = (element: Element, refusing: boolean, how: Press) =>
  mounted(app(element, refusing), (root) =>
    Effect.gen(function* () {
      const trigger = root.querySelector<HTMLElement>("#trigger")!
      expect(trigger.getAttribute("aria-disabled")).toBe(
        refusing ? "true" : null
      )
      trigger.focus()
      press(trigger, how)
      yield* tick
      return root.querySelector("#content") !== null
    })
  )

describe.each(["link", "button"] as const)("on a %s", (element) => {
  it.each(["click", "Enter", "Space"] as const)(
    "a disabled Button's %s opens no Dialog",
    async (how) => {
      expect(await opens(element, true, how)).toBe(false)
    }
  )
})

// happy-dom doesn't turn a key on a button into a click, so only the link,
// whose keys core handles itself, opens on them here.
it.each(["click", "Enter", "Space"] as const)(
  "an enabled link's %s opens the Dialog",
  async (how) => {
    expect(await opens("link", false, how)).toBe(true)
  }
)

// A disabled Button whose element holds the author's own button.
const Group = Html.component({
  name: "Group",
  model: Schema.Null,
  message: Schema.Never,
}).make({
  init: () => null,
  update: ($) => $.model,
  view: (h) =>
    Button(h, {
      props: { disabled: true },
      view: (button) =>
        button
          .root(h.div)
          .attr("id", "group")
          .children(h.button.attr("id", "own").children("Own")),
    }),
})

// The keys that reach an element's own listeners.
const reaching = (selector: string, keys: ReadonlyArray<string>) =>
  mounted(Group, (root) =>
    Effect.sync(() => {
      const el = root.querySelector<HTMLElement>(selector)!
      const heard: string[] = []
      el.addEventListener("keydown", (event) => heard.push(event.key))
      for (const key of keys) {
        el.dispatchEvent(
          new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })
        )
      }
      return heard
    })
  )

// Only a popup's trigger is refused keys. A disabled part that opens nothing
// keeps them all: its own handlers, the author's and the browser's use them,
// for a menu's typeahead, a space typed in a field or a form sent with Enter.
it("a disabled part that opens nothing takes every key", async () => {
  const keys = ["Tab", "Escape", "ArrowDown", "Enter", " ", "a"]
  expect(await reaching("#group", keys)).toEqual(keys)
})

it("the author's own control inside a disabled part takes every key", async () => {
  expect(await reaching("#own", ["Tab", "Enter", " "])).toEqual([
    "Tab",
    "Enter",
    " ",
  ])
})

// The keys a disabled trigger refuses still reach the author's own listeners
// on the page, like a shortcut, and a key with a modifier reaches core too.
it("a refused key and a key with a modifier still reach the page's listeners", () =>
  mounted(app("link", true), (root) =>
    Effect.gen(function* () {
      const trigger = root.querySelector<HTMLElement>("#trigger")!
      const heard: string[] = []
      const listener = (event: Event) => {
        const key = event as KeyboardEvent
        heard.push(`${key.ctrlKey ? "ctrl+" : ""}${key.key}`)
      }
      document.addEventListener("keydown", listener)
      trigger.focus()
      press(trigger, "Enter")
      press(trigger, "Enter", { ctrlKey: true })
      yield* tick
      document.removeEventListener("keydown", listener)
      expect(heard).toEqual(["Enter", "ctrl+Enter"])
    })
  ))

// A submenu's disabled trigger is one part, refused by core itself, so its
// keys, like a space in a typeahead, are the menu's.
const Menus = Html.component({
  name: "Menus",
  model: Schema.Null,
  message: Schema.Never,
}).make({
  init: () => null,
  update: ($) => $.model,
  view: (h) =>
    Menu(h, {
      props: { open: true },
      view: (menu) =>
        menu.content(h.div).children(
          Menu(h, {
            props: { parent: menu.api },
            view: (sub) =>
              sub
                .trigger(h.div, { disabled: true })
                .attr("id", "sub")
                .children("New folder"),
          })
        ),
    }),
})

it("a disabled submenu trigger lets its keys through", () =>
  mounted(Menus, (root) =>
    Effect.sync(() => {
      const sub = root.querySelector<HTMLElement>("#sub")!
      const event = new KeyboardEvent("keydown", {
        key: " ",
        bubbles: true,
        cancelable: true,
      })
      let reached = false
      sub.addEventListener("keydown", () => (reached = true))
      sub.dispatchEvent(event)
      expect(reached).toBe(true)
    })
  ))

// A trigger that its own props disable, sharing its element with a Tooltip:
// core refuses it itself, so Space is the page's, to scroll, and the menu's,
// for typeahead.
const SelfDisabled = Html.component({
  name: "SelfDisabled",
  model: Schema.Null,
  message: Schema.Never,
}).make({
  init: () => null,
  update: ($) => $.model,
  view: (h) =>
    h.div.children(
      Tooltip(h, {
        key: "menu",
        view: (tooltip) =>
          Menu(h, {
            view: (menu) =>
              tooltip
                .trigger(
                  menu.trigger(h.a.attr("href", "#menu"), { disabled: true })
                )
                .attr("id", "menu-trigger")
                .children("Menu"),
          }),
      }),
      Menu(h, {
        key: "open",
        props: { open: true },
        view: (menu) =>
          menu.content(h.div).children(
            Tooltip(h, {
              view: (tooltip) =>
                Menu(h, {
                  props: { parent: menu.api },
                  view: (sub) =>
                    tooltip
                      .trigger(sub.trigger(h.div, { disabled: true }))
                      .attr("id", "sub-trigger")
                      .children("Save"),
                }),
            }),
            menu.item(h.div).attr("id", "save-as").children("Save as")
          ),
      })
    ),
})

it("a menu trigger disabled by its own props leaves Space to the page", () =>
  mounted(SelfDisabled, (root) =>
    Effect.sync(() => {
      const trigger = root.querySelector<HTMLElement>("#menu-trigger")!
      expect(trigger.getAttribute("aria-disabled")).toBe("true")
      const event = new KeyboardEvent("keydown", {
        key: " ",
        bubbles: true,
        cancelable: true,
      })
      trigger.dispatchEvent(event)
      expect(event.defaultPrevented).toBe(false)
    })
  ))

it("a space typed past a submenu trigger disabled by its own props moves on", () =>
  mounted(SelfDisabled, (root) =>
    Effect.gen(function* () {
      const sub = root.querySelector<HTMLElement>("#sub-trigger")!
      expect(sub.getAttribute("aria-disabled")).toBe("true")
      sub.focus()
      for (const key of ["s", "a", "v", "e", " "]) {
        document.activeElement!.dispatchEvent(
          new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })
        )
      }
      yield* tick
      expect(document.activeElement?.id).toBe("save-as")
    })
  ))
