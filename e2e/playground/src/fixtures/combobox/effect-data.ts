import { mountEffect } from "../../effect/mount"
import { fixture as composed } from "./effect"

// The same combobox, rendered from `items`.
function fixture() {
  return composed({ data: true })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
