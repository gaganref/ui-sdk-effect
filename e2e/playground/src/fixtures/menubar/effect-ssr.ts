import { createMenubarController } from "@gaganref/ui-sdk-effect/menubar"
import { hydrateEffect } from "../../ssr/effect-hydrate"
import { fixture } from "./effect"

// Server renders in Node, then the client hydrates. Every mismatch is
// recorded, and the server's markup is kept for specs that read it. The
// controller goes on the window, as the client fixture puts it.
async function mount(root: HTMLElement) {
  const controller = createMenubarController()
  ;(window as unknown as { __menubar: typeof controller }).__menubar =
    controller
  await hydrateEffect(root, fixture(controller))
  const page = window as unknown as {
    __serverHtml: string
    __serverMarkup: string
  }
  page.__serverMarkup = page.__serverHtml
}

export { fixture, mount }
