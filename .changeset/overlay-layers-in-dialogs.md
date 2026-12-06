---
'@rookcom/monarch-react': patch
---

Overlays: Select, Combobox, DropdownMenu, ContextMenu, TagInput, EntityPicker and every other menu built on the shared `.mn-menu` surface now sit on the popover layer (`--mn-z-popover`) instead of the dropdown layer. Opened inside a Dialog, Sheet, Drawer or ConfirmDialog, their popup opens above it and can be clicked; apps no longer need to raise it by hand. Tooltips and toasts stay above popups. No API change.
