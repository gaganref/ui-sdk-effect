import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { ScrollArea } from "@gaganref/ui-sdk-effect/scroll-area"
import { Schema } from "effect"
import {
  scrollAreaFixture,
  scrollAreaOptions,
} from "tests/fixtures/scroll-area.ts"
import { mountEffect } from "../../effect/mount"

const { tags, gallery, short, chat } = scrollAreaFixture

const Message = Schema.Struct({
  text: Schema.String,
  image: Schema.optional(Schema.Boolean),
})

const FixtureModel = Schema.Struct({
  messages: Schema.Array(Message),
  imagesLoaded: Schema.Boolean,
})

const FixtureMessage = UiSchema.TaggedEnum({
  Added: { image: Schema.Boolean },
  Streamed: {},
  LoadedImages: {},
})

type H = Html.H<typeof FixtureMessage.Type>
type Parts = Parameters<
  NonNullable<Parameters<typeof ScrollArea>[1]["view"]>
>[0]
type Orientation = "vertical" | "horizontal"

// A scrollbar and its thumb, told apart from the other scrollbar by their
// orientation, which the other adapters hand the thumb through context.
function scrollbar(h: H, area: Parts, orientation: Orientation = "vertical") {
  const props = { id: orientation, orientation }
  return area
    .scrollbar(h.div.key(orientation), props)
    .class("scroll-area-scrollbar")
    .children(area.thumb(h.div, props).class("scroll-area-thumb"))
}

function fixture() {
  const { native, ...options } = scrollAreaOptions()
  return Html.component({
    name: "Fixture",
    model: FixtureModel,
    message: FixtureMessage,
  }).make({
    init: () => ({
      messages: chat.messages.map((text) => ({ text })),
      imagesLoaded: false,
    }),
    update: ($, message) =>
      FixtureMessage.match(message, {
        Added: ({ image }) => {
          const { messages } = $.model
          const text = `Message ${messages.length + 1}`
          return $.evolve({
            messages: [...messages, image ? { text, image } : { text }],
          })
        },
        Streamed: () => {
          const { messages } = $.model
          const last = messages[messages.length - 1]
          return $.evolve({
            messages: [
              ...messages.slice(0, -1),
              { ...last, text: last.text + chat.streamed },
            ],
          })
        },
        LoadedImages: () => $.evolve({ imagesLoaded: true }),
      }),
    view: (h, model) =>
      h.div.class("fixture scroll-fixture").children(
        h.button("Before"),
        ScrollArea(h, {
          key: "tags",
          props: options,
          view: (area) =>
            area
              .root(h.div)
              .class("scroll-area")
              .children(
                area
                  .viewport(h.div)
                  .class("scroll-area-viewport")
                  .attrs({ role: "region", "aria-label": tags.label })
                  .children(
                    area
                      .content(h.div)
                      .children(
                        ...tags.items.map((item) =>
                          h.p.key(item).class("scroll-area-item").children(item)
                        )
                      )
                  ),
                native ? null : scrollbar(h, area)
              ),
        }),
        ScrollArea(h, {
          key: "gallery",
          props: options,
          view: (area) =>
            area
              .root(h.div)
              .class("scroll-area is-wide")
              .children(
                area
                  .viewport(h.div)
                  .class("scroll-area-viewport")
                  .attrs({ role: "region", "aria-label": gallery.label })
                  .children(
                    area
                      .content(h.div)
                      .class("scroll-area-grid")
                      .children(
                        ...gallery.items.map((item) =>
                          h.a.key(item).attr("href", `#${item}`).children(item)
                        )
                      )
                  ),
                scrollbar(h, area),
                scrollbar(h, area, "horizontal"),
                area.corner(h.div).class("scroll-area-corner")
              ),
        }),
        ScrollArea(h, {
          key: "short",
          props: options,
          view: (area) =>
            area
              .root(h.div)
              .class("scroll-area")
              .children(
                area
                  .viewport(h.div)
                  .class("scroll-area-viewport")
                  .attrs({ role: "region", "aria-label": short.label })
                  .children(
                    area
                      .content(h.div)
                      .children(
                        ...short.items.map((item) =>
                          h.p.key(item).class("scroll-area-item").children(item)
                        )
                      )
                  ),
                scrollbar(h, area)
              ),
        }),
        ScrollArea(h, {
          key: "chat",
          props: { stickToEnd: true, ...options },
          view: (area) =>
            area
              .root(h.div)
              .class("scroll-area is-chat")
              .children(
                area
                  .viewport(h.div)
                  .class("scroll-area-viewport")
                  .attrs({ role: "region", "aria-label": chat.label })
                  .children(
                    area.content(h.div).children(
                      ...model.messages.map((message, index) =>
                        h.p
                          .key(String(index))
                          .class("scroll-area-message")
                          .children(
                            message.text,
                            message.image
                              ? h.span
                                  .attrs({ role: "img", "aria-label": "Image" })
                                  .style({
                                    display: "block",
                                    height: `${model.imagesLoaded ? chat.imageHeight : 0}px`,
                                  })
                              : null
                          )
                      )
                    )
                  ),
                scrollbar(h, area),
                area
                  .scrollToEnd(h.button)
                  .class("scroll-area-end")
                  .children(chat.jump)
              ),
        }),
        h.button
          .on("click", () => FixtureMessage.Added({ image: false }))
          .children("Add message"),
        h.button
          .on("click", () => FixtureMessage.Streamed())
          .children("Stream"),
        h.button
          .on("click", () => FixtureMessage.Added({ image: true }))
          .children("Add image"),
        h.button
          .on("click", () => FixtureMessage.LoadedImages())
          .children("Load images"),
        h.button("After"),
        h.output.attrs({ role: "status", "aria-label": "Last action" }),
        h.div.class("scroll-fixture-spacer")
      ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
