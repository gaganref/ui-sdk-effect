import { hydrateEffect } from "../../ssr/effect-hydrate"
import { fixture } from "./effect"

// Server renders in Node, then the client hydrates. Every mismatch is recorded.
function mount(root: HTMLElement) {
  return hydrateEffect(root, fixture())
}

export { fixture, mount }
