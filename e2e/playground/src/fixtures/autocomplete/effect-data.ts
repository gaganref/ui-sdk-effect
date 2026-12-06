import { mountEffect } from "../../effect/mount"
import { fixture as autocomplete } from "./effect"

// The same autocomplete, rendered from `items`.
function fixture() {
  return autocomplete(true)
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
