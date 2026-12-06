import { mountEffect } from "../../effect/mount"
import { fixture as commandFixture } from "./effect"

// The same command list, rendered from `items`.
function fixture() {
  return commandFixture(true)
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
