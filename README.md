# @gaganref/ui-sdk-effect

UI SDK for Effect UI. It connects the behaviors of [UI SDK](https://github.com/vercel-labs/ui) (`@ui-sdk/core`) to components written with Effect UI (`effect/ui`), so you render the markup and UI SDK handles state, keyboard, focus and ARIA.

```bash
npm install @gaganref/ui-sdk-effect @ui-sdk/core effect
```

It needs `effect` 4.2.0 or later, which ships Effect UI as `effect/ui`, and `@ui-sdk/core` 0.1.0-beta.24.

## Usage

A collapsible, from the package's own tests:

```ts
import { Effect, Schema } from "effect"
import { BrowserHost, Html } from "effect/ui/html"
import { Collapsible } from "@gaganref/ui-sdk-effect/collapsible"

const App = Html.component({
  name: "App",
  model: Schema.Null,
  message: Schema.Never,
}).make({
  init: () => null,
  update: ($) => $.model,
  view: (h) =>
    Collapsible(h, {
      props: {},
      view: (collapsible) =>
        collapsible
          .root(h.div)
          .children(
            collapsible.trigger(h.button).children("Details"),
            collapsible.present("panel")
              ? collapsible.panel(h.div).children(h.p("More text"))
              : null
          ),
    }),
})

Effect.runFork(
  Effect.scoped(
    Effect.andThen(
      BrowserHost.mountEffect(App, {}, document.getElementById("app")!),
      Effect.never
    )
  )
)
```

Each component is also exported from the package root. Every component has a subpath, like `@gaganref/ui-sdk-effect/menu`.

## Select inside a Field

Pass `{ named: true }` to the trigger, so the Field's label names it:

```ts
select
  .trigger(field.control(h.button), { named: true })
  .children("Pick a fruit")
```

## Source

This is the Effect UI adapter written in a fork of UI SDK, taken as our own code:

- Repository: https://github.com/Saissaken/ui
- Branch: `effect-ui-adapter`
- Commit: `f30939a15da4c8016f31934ad13fd47f48d64c31` (2 December 2026)
- Folder: `packages/effect`

The first commit in this repository is that folder, unedited. Later changes from the fork are ported by hand.

## Credit

The adapter was written in the Saissaken/ui fork. UI SDK is by Vercel Labs (vercel-labs/ui). Both are Apache-2.0. See `LICENSE` and `NOTICE`.

## Known limits

- The adapter runs side effects while a view is built. A component's first render creates its UI SDK core instance, and each later render with new props passes them to that instance with `setOptions`. A view is not a pure function of its model.
