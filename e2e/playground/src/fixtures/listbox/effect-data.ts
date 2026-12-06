import { mountEffect } from "../../effect/mount"
import { fixture as listbox } from "./effect"

// The same listbox, rendered from `items`.
function fixture() {
  return listbox(true)
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
