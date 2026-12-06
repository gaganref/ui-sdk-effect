const budgets = {
  "menu.arrow-key": {
    measures: "Work done by 10 ArrowDown presses 50 ms apart in an open menu.",
    why: "Moving the highlight changes two items. Sorting every item on each key made long menus lag.",
    // Plain items never re-render. Items that read `highlighted` re-render
    // when they gain or lose it: at most two per key.
    renders: { plain: 0, watched: 20 },
    // The keys come 50 ms apart. Each once woke positioning, which asked for
    // three frames to check whether the popup moved, about 30 a run. Nothing
    // inside a popup can move it, so now only the opening's last frames ask.
    counts: { compareDocumentPosition: 0, requestAnimationFrame: 8 },
    // Parts one highlight move notifies: the item losing it and the one gaining it.
    notified: 2,
  },
  "menu.checkbox": {
    measures:
      "Parts notified, renders and attribute reads when one checkbox item in an open menu is toggled.",
    why: "Only the toggled item and its indicator show the change. Vue re-rendered every item for any change that affects rendering (H3), and every part heard the checked items' record change, so React compared every item's attributes and web components read them back.",
    // The item and its indicator. Gated in packages/core/test/store-fanout.test.ts.
    notified: 2,
    renders: { plain: 0, watched: 0, checkbox: 1 },
    // Web components read back the attributes of the parts a toggle reaches:
    // the item's and its indicator's, which appears.
    counts: { getAttribute: 20 },
  },
}

export { budgets }
