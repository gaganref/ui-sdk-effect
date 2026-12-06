import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Accordion } from "@gaganref/ui-sdk-effect/accordion"
import { Autocomplete } from "@gaganref/ui-sdk-effect/autocomplete"
import { Collapsible } from "@gaganref/ui-sdk-effect/collapsible"
import { Combobox } from "@gaganref/ui-sdk-effect/combobox"
import { Dialog } from "@gaganref/ui-sdk-effect/dialog"
import { Drawer } from "@gaganref/ui-sdk-effect/drawer"
import { HoverCard } from "@gaganref/ui-sdk-effect/hover-card"
import { Menu } from "@gaganref/ui-sdk-effect/menu"
import { Popover } from "@gaganref/ui-sdk-effect/popover"
import { contents } from "@gaganref/ui-sdk-effect/primitive"
import { Resizable } from "@gaganref/ui-sdk-effect/resizable"
import { ScrollArea } from "@gaganref/ui-sdk-effect/scroll-area"
import { Select } from "@gaganref/ui-sdk-effect/select"
import { Slider } from "@gaganref/ui-sdk-effect/slider"
import { Tabs } from "@gaganref/ui-sdk-effect/tabs"
import { Toolbar } from "@gaganref/ui-sdk-effect/toolbar"
import { Tooltip } from "@gaganref/ui-sdk-effect/tooltip"
import { Tree, type TreeItemData } from "@gaganref/ui-sdk-effect/tree"
import { Waterfall } from "@gaganref/ui-sdk-effect/waterfall"
import { Schema } from "effect"
import {
  exposeLayers,
  leakComponent,
  leakTreeItems,
  leakWaterfallItems,
  perfItems,
} from "tests/fixtures/perf.ts"
import { mountEffect } from "../../effect/mount"

const FixtureMessage = UiSchema.TaggedEnum({
  Toggled: {},
})

// One component for the leak specs, picked with ?component=, and a button
// that mounts and unmounts it. The scroll area hides its scrollbars soon after
// the pointer leaves, so the spec sees them show and hide without waiting long.
function fixture() {
  const items = perfItems(3)
  const lines = perfItems(30)
  const labels = new Map(items.map((item) => [item.value, item.label]))
  const name = leakComponent()
  const treeItems = leakTreeItems()
  const waterfallItems = leakWaterfallItems()

  return Html.component({
    name: "Fixture",
    model: Schema.Boolean,
    message: FixtureMessage,
  }).make({
    init: () => true,
    update: ($, message) =>
      FixtureMessage.match(message, {
        Toggled: () => !$.model,
      }),
    view: (h, mounted) => {
      const components = {
        menu: () =>
          Menu(h, {
            view: (menu) => {
              const content = menu
                .content(h.div)
                .class("popup")
                .children(
                  ...items.map((item) =>
                    menu
                      .item(h.div.key(item.value), { value: item.value })
                      .class("item")
                      .children(item.label)
                  )
                )
              return contents(h).children(
                menu.trigger(h.button).children("Open"),
                menu.present("content")
                  ? menu.present("viewport")
                    ? menu.viewport(h.div).children(content)
                    : content
                  : null
              )
            },
          }),
        select: () =>
          Select(h, {
            // The other adapters learn the labels from the items as they
            // render, and the trigger shows one before the list opens.
            props: {
              defaultValue: items[0].value,
              itemToLabel: (value: unknown) =>
                labels.get(value as string) ?? String(value),
            },
            view: (select) => {
              const value = select.stateOf("value")
              const content = select
                .content(h.div)
                .class("popup list-popup")
                .children(
                  ...items.map((item) =>
                    select
                      .item(h.div.key(item.value), {
                        value: item.value,
                        label: item.label,
                      })
                      .class("item")
                      .children(item.label)
                  )
                )
              return contents(h).children(
                select
                  .trigger(h.button)
                  .attr("aria-label", "Open")
                  .class("trigger")
                  .children(
                    select
                      .value(h.span)
                      .children(
                        value.placeholder
                          ? (select.state.placeholder ?? null)
                          : value.label
                      )
                  ),
                select.present("content")
                  ? select.present("viewport")
                    ? select.viewport(h.div).children(content)
                    : content
                  : null,
                select.formInput(h.textarea)
              )
            },
          }),
        combobox: () =>
          Combobox(h, {
            view: (combobox) => {
              const content = combobox
                .content(h.div)
                .class("popup list-popup")
                .children(
                  combobox.list(h.div).children(
                    ...items.map((item) =>
                      combobox
                        .item(h.div.key(item.value), {
                          value: item.value,
                          label: item.label,
                        })
                        .class("item")
                        .children(item.label)
                    )
                  )
                )
              return contents(h).children(
                combobox
                  .input(h.input)
                  .attr("aria-label", "Open")
                  .class("input"),
                combobox.present("content")
                  ? combobox.present("viewport")
                    ? combobox.viewport(h.div).children(content)
                    : content
                  : null,
                combobox.formInput(h.textarea)
              )
            },
          }),
        autocomplete: () =>
          Autocomplete(h, {
            view: (ac) => {
              const content = ac
                .content(h.div)
                .class("popup list-popup")
                .children(
                  ac
                    .list(h.div)
                    .children(
                      ...items.map((item) =>
                        ac
                          .item(h.div.key(item.value), { value: item.label })
                          .class("item")
                          .children(item.label)
                      )
                    )
                )
              return contents(h).children(
                ac.input(h.input).attr("aria-label", "Open").class("input"),
                ac.present("content")
                  ? ac.present("viewport")
                    ? ac.viewport(h.div).children(content)
                    : content
                  : null
              )
            },
          }),
        popover: () =>
          Popover(h, {
            view: (popover) => {
              const content = popover
                .content(h.div)
                .class("popup")
                .attr("aria-label", "Details")
                .children("Details.", popover.close(h.button).children("Close"))
              return contents(h).children(
                popover.trigger(h.button).children("Open"),
                popover.present("content")
                  ? popover.present("viewport")
                    ? popover.viewport(h.div).children(content)
                    : content
                  : null
              )
            },
          }),
        dialog: () =>
          Dialog(h, {
            view: (dialog) => {
              const content = dialog
                .content(h.div)
                .class("dialog")
                .children(
                  dialog.title(h.h2).class("title").children("Delete it?"),
                  dialog
                    .description(h.p)
                    .class("description")
                    .children("This can't be undone."),
                  dialog.close(h.button).children("Cancel")
                )
              return contents(h).children(
                dialog.trigger(h.button).children("Open"),
                dialog.present("content")
                  ? dialog.present("viewport")
                    ? dialog.viewport(h.div).children(content)
                    : content
                  : null
              )
            },
          }),
        drawer: () =>
          Drawer(h, {
            view: (drawer) => {
              const content = drawer
                .content(h.div)
                .class("dialog")
                .children(
                  drawer.title(h.h2).class("title").children("Move goal"),
                  drawer
                    .description(h.p)
                    .class("description")
                    .children("Set your daily goal."),
                  drawer.close(h.button).children("Cancel")
                )
              return contents(h).children(
                drawer.trigger(h.button).children("Open"),
                drawer.present("backdrop")
                  ? drawer.backdrop(h.div).class("backdrop")
                  : null,
                drawer.present("content")
                  ? drawer.present("viewport")
                    ? drawer.viewport(h.div).children(content)
                    : content
                  : null
              )
            },
          }),
        tooltip: () =>
          Tooltip(h, {
            view: (tooltip) =>
              contents(h).children(
                tooltip.trigger(h.button).children("Open"),
                tooltip.present("content")
                  ? tooltip.content(h.div).class("tooltip").children("A hint.")
                  : null
              ),
          }),
        "hover-card": () =>
          HoverCard(h, {
            props: { delay: 0 },
            view: (card) =>
              contents(h).children(
                card.trigger(h.a).attr("href", "#profile").children("Open"),
                card.present("content")
                  ? card
                      .content(h.div)
                      .class("hover-card-content")
                      .children("A profile.")
                  : null
              ),
          }),
        slider: () =>
          Slider(h, {
            props: { name: "volume", defaultValue: 50 },
            view: (slider) => {
              // Thumbs are told apart by their index.
              const thumb = { index: 0, id: "0" }
              return slider.root(h.div).children(
                slider
                  .control(h.div)
                  .class("slider-control")
                  .children(
                    slider
                      .track(h.div)
                      .class("slider-track")
                      .children(
                        slider.indicator(h.div).class("slider-indicator"),
                        slider
                          .thumb(h.div, thumb)
                          .class("slider-thumb")
                          .children(
                            slider
                              .thumbInput(h.input, thumb)
                              .attr("aria-label", "Volume")
                          )
                      )
                  ),
                slider.input(h.input)
              )
            },
          }),
        accordion: () =>
          Accordion(h, {
            view: (acc) =>
              acc.root(h.div).children(
                ...[
                  { value: "first", trigger: "Open", panel: "An answer." },
                  {
                    value: "second",
                    trigger: "Second",
                    panel: "Another answer.",
                  },
                ].map((entry) => {
                  const value = { value: entry.value }
                  return acc
                    .item(h.div.key(entry.value), value)
                    .children(
                      acc
                        .header(h.h3, value)
                        .children(
                          acc
                            .trigger(h.button, value)
                            .class("accordion-trigger")
                            .children(entry.trigger)
                        ),
                      acc.present("panel", value)
                        ? acc
                            .panel(h.div, value)
                            .class("accordion-panel")
                            .children(entry.panel)
                        : null
                    )
                })
              ),
          }),
        collapsible: () =>
          Collapsible(h, {
            view: (collapsible) =>
              collapsible
                .root(h.div)
                .children(
                  collapsible.trigger(h.button).children("Open"),
                  collapsible.present("panel")
                    ? collapsible
                        .panel(h.div)
                        .class("collapsible-panel")
                        .children("Details.")
                    : null
                ),
          }),
        tabs: () =>
          Tabs(h, {
            props: { defaultValue: items[0].value },
            view: (tabs) =>
              tabs
                .root(h.div)
                .class("tabs")
                .children(
                  tabs
                    .list(h.div)
                    .class("tablist")
                    .attr("aria-label", "Pages")
                    .children(
                      ...items.map((item) =>
                        tabs
                          .tab(h.button.key(item.value), { value: item.value })
                          .class("tab")
                          .children(item.label)
                      ),
                      tabs.indicator(h.span).class("indicator")
                    ),
                  ...items
                    .filter((item) =>
                      tabs.present("panel", { value: item.value })
                    )
                    .map((item) =>
                      tabs
                        .panel(h.div.key(item.value), { value: item.value })
                        .class("panel")
                        .children(`${item.label} content.`)
                    )
                ),
          }),
        toolbar: () =>
          Toolbar(h, {
            view: (toolbar) =>
              toolbar
                .root(h.div)
                .class("toolbar")
                .attr("aria-label", "Formatting")
                .children(
                  // A button's only key is an id the other adapters generate
                  // per button, so its item's value tells them apart here.
                  ...items.map((item) =>
                    toolbar
                      .button(h.button.key(item.value), { id: item.value })
                      .children(item.label)
                  )
                ),
          }),
        tree: () =>
          Tree(h, {
            props: { items: treeItems },
            view: (tree) => {
              // What the other adapters render for a data tree by themselves.
              const render = (
                entries: ReadonlyArray<TreeItemData>,
                parent?: string
              ): ReturnType<typeof tree.item>[] =>
                entries.map((item) =>
                  tree
                    .item(h.div.key(item.value), {
                      value: item.value,
                      parent,
                      branch: item.children !== undefined,
                      disabled: item.disabled,
                    })
                    .children(
                      tree
                        .label(h.span, { value: item.value })
                        .children(item.label),
                      item.children &&
                        tree.present("group", { value: item.value })
                        ? tree
                            .group(h.div, { value: item.value })
                            .children(...render(item.children, item.value))
                        : null
                    )
                )
              return tree
                .root(h.div)
                .class("tree")
                .attr("aria-label", "Files")
                .children(...render(treeItems))
            },
          }),
        waterfall: () =>
          Waterfall(h, {
            props: { items: waterfallItems },
            view: (waterfall) =>
              waterfall
                .root(h.div)
                .class("waterfall")
                .attr("aria-label", "Trace")
                // What the other adapters render for its data by themselves.
                .children(
                  ...waterfall.api.internal.all().map((item) => {
                    const row = { value: item.value }
                    return waterfall
                      .row(h.div.key(item.value), row)
                      .children(
                        waterfall
                          .rowHeader(h.div, row)
                          .children(
                            item.children
                              ? waterfall.indicator(h.span, row)
                              : null,
                            item.label
                          ),
                        waterfall.bar(h.div, row)
                      )
                  })
                ),
          }),
        resizable: () =>
          Resizable(h, {
            view: (resizable) =>
              resizable
                .root(h.div)
                .class("resizable")
                .children(
                  resizable
                    .panel(h.div, { id: "first", defaultSize: 50 })
                    .class("resizable-panel"),
                  resizable
                    .handle(h.div)
                    .class("resizable-handle")
                    .attr("aria-label", "Handle"),
                  resizable
                    .panel(h.div, { id: "second", defaultSize: 50 })
                    .class("resizable-panel")
                ),
          }),
        "scroll-area": () =>
          ScrollArea(h, {
            props: { scrollHideDelay: 50 },
            view: (area) => {
              const props = { id: "vertical", orientation: "vertical" } as const
              return area
                .root(h.div)
                .class("scroll-area")
                .children(
                  area
                    .viewport(h.div)
                    .class("scroll-area-viewport")
                    .attrs({ role: "region", "aria-label": "Items" })
                    .children(
                      area
                        .content(h.div)
                        .children(
                          ...lines.map((line) =>
                            h.p
                              .key(line.value)
                              .class("scroll-area-item")
                              .children(line.label)
                          )
                        )
                    ),
                  area
                    .scrollbar(h.div, props)
                    .class("scroll-area-scrollbar")
                    .children(
                      area.thumb(h.div, props).class("scroll-area-thumb")
                    )
                )
            },
          }),
      }
      return h.div
        .class("fixture")
        .children(
          h.button("Before"),
          mounted ? components[name]() : null,
          h.button
            .on("click", () => FixtureMessage.Toggled())
            .children("Toggle")
        )
    },
  })
}

function mount(root: HTMLElement) {
  exposeLayers()
  return mountEffect(fixture(), root)
}

export { fixture, mount }
