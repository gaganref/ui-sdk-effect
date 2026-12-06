import { Html } from "effect/ui/html"
import { Menu } from "@gaganref/ui-sdk-effect/menu"
import { contents, type PartsOf } from "@gaganref/ui-sdk-effect/primitive"
import { Select } from "@gaganref/ui-sdk-effect/select"
import { Tooltip } from "@gaganref/ui-sdk-effect/tooltip"
import { Schema } from "effect"
import {
  countRender,
  mountWhenAsked,
  perfItems,
  perfOptions,
  perfSize,
} from "tests/fixtures/perf.ts"
import { mountEffect } from "../../effect/mount"

type Msg = never

const actions = ["Rename", "Duplicate", "Delete"]

// Table-like rows, each with a closed menu, select and tooltip, for the counts
// specs. Every part counts its renders by kind. Each is built lazily, again
// only when what it read of its parts changed.
type MenuParts = PartsOf<typeof Menu>
type SelectParts = PartsOf<typeof Select>
type TooltipParts = PartsOf<typeof Tooltip>

const menuTrigger = (h: Html.H<Msg>, menu: MenuParts, label: string) => {
  countRender("trigger")
  return menu.trigger(h.button).children(`Menu ${label}`)
}

const menuItem = (h: Html.H<Msg>, menu: MenuParts, action: string) => {
  countRender("menuItem")
  return menu
    .item(h.div.key(action), { value: action })
    .class("item")
    .children(action)
}

const selectValue = (h: Html.H<Msg>, select: SelectParts) => {
  countRender("value")
  const value = select.stateOf("value")
  return select
    .value(h.span)
    .children(
      value.placeholder ? (select.state.placeholder ?? null) : value.label
    )
}

const selectTrigger = (h: Html.H<Msg>, select: SelectParts, label: string) => {
  countRender("trigger")
  return select
    .trigger(h.button)
    .attr("aria-label", `Select ${label}`)
    .class("trigger")
    .children(select.lazy(h, selectValue))
}

const selectOption = (
  h: Html.H<Msg>,
  select: SelectParts,
  value: string,
  label: string
) => {
  countRender("option")
  return select
    .item(h.div.key(value), { value, label })
    .class("item")
    .children(label)
}

const tooltipTrigger = (
  h: Html.H<Msg>,
  tooltip: TooltipParts,
  label: string
) => {
  countRender("trigger")
  return tooltip.trigger(h.button).children(`Tip ${label}`)
}

function fixture() {
  const rows = perfItems(perfSize(200))
  const options = perfItems(perfOptions())

  const row = (h: Html.H<Msg>, label: string) => [
    Menu(h, {
      key: `menu-${label}`,
      view: (menu) =>
        contents(h).children(
          menu.lazy(h, menuTrigger, label),
          menu.present("content")
            ? menu
                .content(h.div)
                .class("popup")
                .children(
                  ...actions.map((action) => menu.lazy(h, menuItem, action))
                )
            : null
        ),
    }),
    Select(h, {
      key: `select-${label}`,
      props: { defaultValue: options[0].value },
      view: (select) => {
        const content = select.present("content")
          ? select
              .content(h.div)
              .class("popup list-popup")
              .children(
                ...options.map((option) =>
                  select.lazy(h, selectOption, option.value, option.label)
                )
              )
          : null
        return contents(h).children(
          select.lazy(h, selectTrigger, label),
          content && select.present("viewport")
            ? select.viewport(h.div).children(content)
            : content
        )
      },
    }),
    Tooltip(h, {
      key: `tooltip-${label}`,
      view: (tooltip) => {
        const shown = tooltip.present("content")
        if (shown) {
          countRender("tooltip")
        }
        return contents(h).children(
          tooltip.lazy(h, tooltipTrigger, label),
          shown
            ? tooltip.content(h.div).class("tooltip").children(`Hint ${label}`)
            : null
        )
      },
    }),
  ]

  return Html.component({
    name: "Fixture",
    model: Schema.Null,
    message: Schema.Never,
  }).make({
    init: () => null,
    update: ($) => $.model,
    view: (h) =>
      h.div
        .class("fixture")
        .style({ flexDirection: "column", alignItems: "start" })
        .children(
          h.button("Before"),
          ...rows.map((item) =>
            h.div
              .key(item.value)
              .class("row")
              .style({ display: "flex", gap: "8px" })
              .children(...row(h, item.label.slice(5)))
          ),
          h.button("After")
        ),
  })
}

function mount(root: HTMLElement) {
  let mounted: Promise<void> | undefined
  mountWhenAsked(root, (target) => {
    mounted = mountEffect(fixture(), target)
  })
  return mounted
}

export { fixture, mount }
