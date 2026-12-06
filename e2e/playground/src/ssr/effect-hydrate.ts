// Shows an `effect-ssr` fixture's server HTML, then hydrates it. Effect UI
// silently rebuilds nodes that don't match, so every server element it
// replaced or added is recorded as a mismatch, with what it logs.
import type { Component, Renderer } from "@effect/ui"
import { HtmlHydrate } from "@effect/ui/html"
import { Effect, Scope } from "effect"
import { serializeForm } from "tests/fixtures/select.ts"

const describe = (element: Element) =>
  `${element.localName}${element.id ? `#${element.id}` : ""}${
    element.getAttribute("data-slot")
      ? `[data-slot=${element.getAttribute("data-slot")}]`
      : ""
  }`

async function hydrateEffect(root: HTMLElement, fixture: Component.Any) {
  const errors: string[] = []
  const page = window as unknown as Record<string, unknown>
  page.__hydrationErrors = errors
  const name = new URLSearchParams(location.search).get("fixture") ?? ""
  const request = new URLSearchParams({
    fixture: name,
    framework: "effect",
    url: location.href,
  })
  const response = await fetch(`/__ssr?${request}`)
  root.innerHTML = await response.text()
  if (!response.ok) {
    throw new Error(`Server rendering ${name} failed:\n${root.textContent}`)
  }
  const script = root.querySelector("script[data-effect-state]")
  const state = JSON.parse(script?.textContent ?? "{}") as Renderer.State
  script?.remove()
  // What the page shows before hydration, and whether open content shows
  // before any script runs on it, as server HTML would.
  page.__serverHtml = root.innerHTML
  page.__visibleBeforeHydration = !!root
    .querySelector<HTMLElement>('[data-slot$="-content"]')
    ?.checkVisibility()
  const form = root.querySelector("form")
  page.__serverForm = form ? serializeForm(form) : ""
  const run = async () => {
    const server = new Set(root.querySelectorAll("*"))
    const warn = console.warn
    const error = console.error
    console.warn = (...args: unknown[]) => {
      errors.push(args.map(String).join(" "))
      warn(...args)
    }
    console.error = (...args: unknown[]) => {
      errors.push(args.map(String).join(" "))
      error(...args)
    }
    const scope = Effect.runSync(Scope.make())
    const hydrated = Effect.runSync(
      (
        HtmlHydrate.hydrateEffect(
          fixture as never,
          {},
          root,
          state
        ) as Effect.Effect<
          Renderer.Root<unknown, unknown, unknown>,
          never,
          Scope.Scope
        >
      ).pipe(Scope.provide(scope))
    )
    // The hydrating render is the one that adopts the server's nodes, and it
    // runs synchronously. Later renders, like a popover becoming a sheet once
    // it's bound, rightly change the markup, so they aren't mismatches.
    for (const element of server) {
      if (!element.isConnected) {
        errors.push(`Hydration replaced the server's ${describe(element)}.`)
      }
    }
    for (const element of root.querySelectorAll("*")) {
      if (!server.has(element)) {
        errors.push(`Hydration added ${describe(element)}.`)
      }
    }
    await Effect.runPromise(hydrated.adopted)
  }
  // With ?hydrate=manual, the page stays server markup until window.hydrate() runs.
  if (new URLSearchParams(location.search).get("hydrate") === "manual") {
    page.hydrate = run
  } else {
    await run()
  }
}

export { hydrateEffect }
