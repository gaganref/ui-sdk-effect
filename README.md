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

The first commit in this repository is that folder, unedited. Later changes from the fork are ported by hand.

Issues are off in this repository, and only collaborators can open pull requests.

## Credit

The adapter was written in the Saissaken/ui fork. UI SDK is by Vercel Labs (vercel-labs/ui). Both are Apache-2.0. See `LICENSE` and `NOTICE`.

## Known limits

- The adapter runs side effects while a view is built. A component's first render creates its UI SDK core instance, and each later render with new props passes them to that instance with `setOptions`. A view is not a pure function of its model.
- Dialog's `container` option is ignored.
- A server-rendered Select or Combobox shows the raw value, not the item's label, until it mounts.
- A server-rendered Toolbar puts the tab stop on the wrong item.
- Cached pages need `h.keepAlive`, which `effect` 4.2.0 does not have.
- A Field label's `for` does not reach a Select's trigger written as `select.trigger(field.control(...))`. Write `field.control(select.trigger(...))` instead.
- A range Slider in a Field is not named by the Field's label on the server.
- TokenInput does not detach an author's mount that a render drops.

## Testing

- `pnpm test` runs the unit suite in happy-dom and on the server, from `src`.
- `pnpm test:install` packs the package, installs it in a fresh app outside the repo with strict peers, typechecks every export under NodeNext and bundler resolution, and runs Select, Menu and DatePicker there.
- `pnpm test:browser` builds the package and runs the fork's Playwright specs in Chromium against `dist`, through the package's `exports` map.

`pnpm typecheck` checks `src` and the type tests, and `pnpm typecheck:e2e` checks the browser fixtures against `dist`.

## Releasing

Each release: open a pull request that bumps `version` in `package.json`, since `main` takes no direct pushes, and merge it. Once CI passes on `main`, the publish workflow publishes it with provenance, unless npm already has it. Never re-run a failed publish from an older commit after a newer version is out: it would move `latest` back. Bump the version instead.

The first release, in this order:

1. In the GitHub repository, create an environment named `npm`. Under Deployment branches and tags, choose Selected branches and tags, and add one branch rule for `main`.
2. `npm login` as the owner of the `@gaganref` scope, then `pnpm install --frozen-lockfile && pnpm test:install && pnpm pack`.
3. `npm publish gaganref-ui-sdk-effect-0.1.0-beta.24-fork.1.tgz --access public --tag latest`.
4. On npmjs.com, add a trusted publisher to the package: GitHub Actions, owner `gaganref`, repository `ui-sdk-effect`, workflow `ci.yml`, environment `npm`. Under Allowed actions, also allow publishing directly with `npm publish`.
5. Within 2 days, open a pull request that bumps to `0.1.0-beta.24-fork.2`, and merge it. npm expires a trusted publisher whose first publish hasn't succeeded within 2 days. This release is the first with provenance.
