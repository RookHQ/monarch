---
'@rookcom/monarch-tokens': patch
'@rookcom/monarch-react': patch
---

One corner per role, on web, iOS and Android. New shape tokens: `--mn-shape-action` (24px: a pill on every one-line control, a rounded rectangle when a label wraps), `--mn-shape-field` (12px), `--mn-shape-surface` (16px), `--mn-shape-overlay` (20px) and `--mn-shape-row` (8px), also in the Tailwind presets (`rounded-action`, `rounded-field`, …), DTCG, Figma and the native token files (`MonarchTokens.Shape`). Buttons, icon buttons, chips, tags, segmented controls, pill tabs and the search input are now pills; text fields, selects, pickers and other inputs take 12px corners; cards, popovers, menus and toasts take 16px; dialogs and sheets 20px. `npm run shapes:check` keeps components on the rule.
