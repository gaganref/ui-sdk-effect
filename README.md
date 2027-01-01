# @gaganref/ui-sdk-effect

UI SDK for Effect UI. It connects the behaviors of [UI SDK](https://github.com/vercel-labs/ui) (`@ui-sdk/core`) to components written with Effect UI (`effect/ui`), so you render the markup and UI SDK handles state, keyboard, focus and ARIA.

```bash
npm install @gaganref/ui-sdk-effect @ui-sdk/core effect
```

It needs `@ui-sdk/core` 0.1.0-beta.26 and `effect` 4.2.3 or a later 4.2 patch. Effect marks `effect/ui` experimental, so a new minor version waits for a release of this package.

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

Pass `{ named: true }` to the trigger and wrap it in `field.control`, so the Field's label names it and its `for` points at the trigger:

```ts
field
  .control(select.trigger(h.button, { named: true }))
  .children("Pick a fruit")
```

## Source

This is the Effect UI adapter written in a fork of UI SDK, taken as our own code:

- Repository: https://github.com/Saissaken/ui
- Branch: `effect-ui-adapter`
- Commit: `f30939a15da4c8016f31934ad13fd47f48d64c31` (2 December 2026)
- Folder: `packages/effect`

The first commit in this repository is that folder, unedited. Later changes from the fork are ported by hand, last up to its commit `d8270b65`, which follows `@ui-sdk/core` 0.1.0-beta.26.

Issues are off in this repository, and only collaborators can open pull requests.

## Credit

The adapter was written in the Saissaken/ui fork. UI SDK is by Vercel Labs (vercel-labs/ui). Both are Apache-2.0. See `LICENSE` and `NOTICE`.

## Known limits

- The adapter runs side effects while a view is built. A component's first render creates its UI SDK core instance, and each later render with new props passes them to that instance with `setOptions`. A view is not a pure function of its model.
- Dialog's `container` option is ignored.
- A server-rendered Select or Combobox shows the raw value, not the item's label, until it mounts.
- A server-rendered Toolbar puts the tab stop on the wrong item.
- Cached pages need `h.keepAlive`, which `effect` 4.2.3 does not have.
- A Field label's `for` does not reach a Select's trigger written as `select.trigger(field.control(...))`. Write `field.control(select.trigger(...))` instead.
- A range Slider in a Field is not named by the Field's label on the server.
- A Select takes a readonly array as `items`, and core hands the same array back through a part's state, like `select.stateOf("content").items`, typed as writable. Never write to it.
- Combobox, Listbox, Autocomplete and Command still want a mutable array for `items`. So does a Select whose `multiple` is known only at run time.
- A Select's `ValueChange` event has the type its `onValueChange` gets only when the call gives `items` in a form the typed call takes, such as written inline or as a readonly array. Otherwise the event's value is `any`.
- A disabled part still takes clicks in an app mounted straight on a shadow root, as `BrowserHost.defineElement` does with `shadow`. Mount it on an element inside the shadow root.

## Testing

- `pnpm test` runs the unit suite in happy-dom and on the server, from `src`.
- `pnpm test:install` packs the package, installs it in a fresh app outside the repo with strict peers, typechecks every export under NodeNext and bundler resolution, and runs Select, Menu and DatePicker there.
- `pnpm test:browser` builds the package and runs three Playwright specs in Chromium against `dist`: a dialog's focus, keys and exit, the disabled-press guard in a shadow root, and a server-rendered TokenInput keeping its content when it hydrates.

These tests cover what the adapter itself can get wrong. UI SDK tests its own behavior. Prefer a disposable check for a question about one change, and keep a test only for a harmful mistake the others would miss.

To follow a new `@ui-sdk/core`, run the fork's own suite from the commit you port, against this package, without committing it. The full harness it needs is in this repository's history at `6e34504`, in `e2e/` and `test/`. Its TokenInput specs press Control+End, so some fail on a Mac and pass on Linux.

`pnpm typecheck` checks `src` and the type tests, and `pnpm typecheck:e2e` checks the browser fixtures against `dist`.

## Releasing

Each release: open a pull request that bumps `version` in `package.json`, since `main` takes no direct pushes, and merge it. Once CI passes on `main`, the publish workflow publishes it with provenance, unless npm already has it. Never re-run a failed publish from an older commit after a newer version is out: it would move `latest` back. Bump the version instead.

Publishing uses npm trusted publishing, with no token. The trusted publisher on npm is registered for workflow `ci.yml` and environment `npm`, and the `npm` environment only accepts `main`.

`main` requires a pull request and two CI checks, which its ruleset lists by name: `Typecheck, test, build and install` and `Browser specs`. Renaming a job needs the ruleset updated too.
