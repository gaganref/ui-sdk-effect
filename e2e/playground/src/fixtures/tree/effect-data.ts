import { mountEffect } from "../../effect/mount"
import { fixture as treeFixture } from "./effect"

// The same tree, which also gets its items as data.
function fixture() {
  return treeFixture(true)
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
