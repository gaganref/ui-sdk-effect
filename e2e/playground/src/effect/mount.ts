import type { Component } from "@effect/ui"
import { BrowserHost } from "@effect/ui/html"
import { Effect, Scope } from "effect"

// Each element's mount runs in a fiber on Effect UI's scheduler (postTask or a
// message), so a background task waits for every binding without a timer or a
// frame, which a spec that pauses the clock would hold back.
const task = () =>
  new Promise<void>((resolve) => {
    const tasks = (
      globalThis as {
        scheduler?: {
          postTask?: (run: () => void, options: object) => unknown
        }
      }
    ).scheduler
    if (typeof tasks?.postTask === "function") {
      tasks.postTask(resolve, { priority: "background" })
    } else {
      const channel = new MessageChannel()
      channel.port1.onmessage = () => {
        channel.port1.close()
        resolve()
      }
      channel.port2.postMessage(undefined)
    }
  })

let mounts = 0

/**
 * Mounts a fixture's root component for the life of the page. A page that
 * mounts several roots, like a kitchen sink's cards, keys each one after the
 * first, so their ids stay apart.
 */
async function mountEffect(component: Component.Any, root: HTMLElement) {
  const scope = Effect.runSync(Scope.make())
  // Mounting runs synchronously, as a custom element's does, so it never
  // waits on the default scheduler's timer.
  Effect.runSync(
    // A fixture's root needs no services but the browser host's.
    (
      BrowserHost.mountEffect(component as never, {}, root, {
        key: mounts++ ? `root-${mounts}` : undefined,
      }) as Effect.Effect<unknown, never, Scope.Scope>
    ).pipe(Scope.provide(scope))
  )
  // A mount fiber can start others, each a task later.
  for (let i = 0; i < 3; i++) {
    await task()
  }
}

export { mountEffect }
