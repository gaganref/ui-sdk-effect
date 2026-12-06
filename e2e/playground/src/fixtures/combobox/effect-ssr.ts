import { hydrateEffect } from "../../ssr/effect-hydrate"
import { fixture as composed } from "./effect"

// ?data renders the same combobox from `items`.
function fixture() {
  return composed({ data: new URLSearchParams(location.search).has("data") })
}

// Server renders in Node, then the client hydrates. Every mismatch is recorded.
function mount(root: HTMLElement) {
  return hydrateEffect(root, fixture())
}

export { fixture, mount }
