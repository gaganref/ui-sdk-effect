import { UiSchema, type View } from "effect/ui"
import { Html } from "effect/ui/html"
import { Avatar } from "@gaganref/ui-sdk-effect/avatar"
import { Schema } from "effect"
import {
  avatarAction,
  avatarFixture,
  type AvatarFixtureItem,
} from "tests/fixtures/avatar.ts"
import { mountEffect } from "../../effect/mount"

const FixtureModel = Schema.Struct({
  action: Schema.String,
  src: Schema.UndefinedOr(Schema.String),
  mounts: Schema.Number,
})

const FixtureMessage = UiSchema.TaggedEnum({
  Changed: { status: Schema.String, reason: Schema.String },
  SetSource: { src: Schema.UndefinedOr(Schema.String) },
  Remounted: {},
})

type Msg = typeof FixtureMessage.Type

// One avatar: its image while it has a source, and its fallback.
function avatar(
  h: Html.H<Msg>,
  item: AvatarFixtureItem,
  key: string,
  onStatus?: (status: string, reason: string) => Msg
): View.Node<Msg> {
  const fallback = { delay: item.delay }
  return Avatar(h, {
    key,
    onEmit: (event) =>
      event._tag === "LoadingStatusChange" && onStatus
        ? onStatus(event.args[0], event.args[1].reason)
        : undefined,
    view: (parts) =>
      parts
        .root(h.span)
        .class("avatar")
        .children(
          item.src !== undefined
            ? parts.image(h.img).class("avatar-image").attrs({
                src: item.src,
                alt: item.name,
                referrerpolicy: item.referrerPolicy,
                crossorigin: item.crossOrigin,
              })
            : null,
          parts.present("fallback", fallback)
            ? parts
                .fallback(h.span, fallback)
                .class("avatar-fallback")
                .children(item.initials)
            : null
        ),
  })
}

function fixture() {
  const [first, ...rest] = avatarFixture.items
  return Html.component({
    name: "Fixture",
    model: FixtureModel,
    message: FixtureMessage,
  }).make({
    init: () => ({ action: "", src: first.src, mounts: 0 }),
    update: ($, message) =>
      FixtureMessage.match(message, {
        Changed: ({ status, reason }) =>
          $.evolve({ action: avatarAction(status, reason) }),
        SetSource: ({ src }) => $.evolve({ src }),
        Remounted: () => $.evolve({ mounts: $.model.mounts + 1 }),
      }),
    view: (h, model) =>
      h.div.class("fixture").children(
        h.button("Before"),
        // "Remount" keys the first avatar anew, which makes a new one.
        avatar(
          h,
          { ...first, src: model.src },
          `first-${model.mounts}`,
          (status, reason) => FixtureMessage.Changed({ status, reason })
        ),
        ...rest.map((item) => avatar(h, item, item.name)),
        h.button
          .on("click", () =>
            FixtureMessage.SetSource({ src: avatarFixture.nextSrc })
          )
          .children("Change image"),
        h.button
          .on("click", () => FixtureMessage.SetSource({ src: undefined }))
          .children("Remove image"),
        h.button
          .on("click", () => FixtureMessage.Remounted())
          .children("Remount"),
        h.button("After"),
        h.output
          .attrs({ role: "status", "aria-label": "Last action" })
          .children(model.action)
      ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
