// A Button and a Dialog's trigger on one element: while the Button refuses
// presses, Enter and Space open the Dialog no more than a click does.
import { Html } from "effect/ui/html"
import { Effect, Schema } from "effect"
import { describe, expect, it } from "vitest"
import { Button } from "../src/button"
import { Dialog } from "../src/dialog"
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

const press = (trigger: HTMLElement, how: Press) => {
  if (how === "click") {
    trigger.click()
    return
  }
  const key = how === "Enter" ? "Enter" : " "
  for (const type of ["keydown", "keyup"]) {
    trigger.dispatchEvent(
      new KeyboardEvent(type, { key, bubbles: true, cancelable: true })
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
