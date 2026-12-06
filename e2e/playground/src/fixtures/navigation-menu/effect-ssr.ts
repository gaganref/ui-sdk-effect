import { hydrateEffect } from "../../ssr/effect-hydrate"
import { fixture } from "./effect"

// Server renders in Node, then the client hydrates. Every mismatch is recorded.
async function mount(root: HTMLElement) {
  await hydrateEffect(root, fixture())
  // The navigation menu specs read the server's HTML under this name.
  const page = window as unknown as {
    __serverHtml: string
    __serverHTML: string
  }
  page.__serverHTML = page.__serverHtml
}

export { fixture, mount }
