import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import {
  createImageCropperController,
  ImageCropper,
  type ImageCropperCropChangeDetails,
} from "@gaganref/ui-sdk-effect/image-cropper"
import { Schema } from "effect"
import {
  describeCrop,
  imageCropperFixture,
} from "tests/fixtures/image-cropper.ts"
import { imageCropperOptions } from "tests/fixtures/page.ts"
import { mountEffect } from "../../effect/mount"

const FixtureModel = Schema.Struct({
  action: Schema.String,
  committed: Schema.String,
})

const FixtureMessage = UiSchema.TaggedEnum({
  Changed: { action: Schema.String },
  Committed: { committed: Schema.String },
})

type Crop = Parameters<typeof describeCrop>[0]

function fixture() {
  const controller = createImageCropperController()
  const { cancel, ...options } = imageCropperOptions()
  // Runs before the change, so it can cancel it.
  const onCropChange = (
    _crop: Crop,
    details: ImageCropperCropChangeDetails
  ) => {
    if (cancel && details.reason !== "image-load") {
      details.cancel()
    }
  }
  return Html.component({
    name: "Fixture",
    model: FixtureModel,
    message: FixtureMessage,
  }).make({
    init: () => ({ action: "", committed: "" }),
    update: ($, message) =>
      FixtureMessage.match(message, {
        Changed: ({ action }) => $.evolve({ action }),
        Committed: ({ committed }) => $.evolve({ committed }),
      }),
    view: (h, model) =>
      h.div.class("fixture").children(
        h.button.attr("type", "button").children("Before"),
        ImageCropper(h, {
          props: {
            src: imageCropperFixture.src,
            controller,
            ...options,
            onCropChange,
          },
          onEmit: (event) => {
            const [crop, details] = event.args
            switch (event._tag) {
              case "CropChange":
                return FixtureMessage.Changed({
                  action: `${describeCrop(crop)}:${details.reason}`,
                })
              case "CropCommit":
                return FixtureMessage.Committed({
                  committed: `${describeCrop(crop)}:${details.reason}`,
                })
              default:
                return undefined
            }
          },
          view: (cropper) =>
            cropper
              .root(h.div)
              .attr("aria-label", imageCropperFixture.label)
              .children(
                cropper.viewport(h.div).children(
                  cropper.image(h.img).attr("alt", imageCropperFixture.alt),
                  cropper.selection(h.div).children(cropper.grid(h.div)),
                  ...imageCropperFixture.handles.map((position) =>
                    cropper.handle(h.div.key(position), {
                      // Handles take an id of their own, as the other
                      // adapters make one for each part, since handles
                      // without one would share it.
                      id: h.id("handle", position),
                      position,
                    })
                  )
                ),
                cropper.zoom(h.input),
                cropper.rotate(h.button).children("Rotate"),
                cropper.flip(h.button).children("Flip")
              ),
        }),
        h.button.attr("type", "button").children("After"),
        h.button
          .attr("type", "button")
          .on("click", () => {
            controller.setCrop({ x: 0, y: 0, width: 100, height: 100 })
            return undefined
          })
          .children("Use corner"),
        h.output
          .attrs({ role: "status", "aria-label": "Last action" })
          .children(model.action),
        h.output.attr("aria-label", "Committed").children(model.committed)
      ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
