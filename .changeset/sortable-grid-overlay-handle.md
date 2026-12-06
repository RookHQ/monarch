---
'@rookcom/monarch-react': patch
---

SortableGrid (interaction): new opt-in `handlePlacement` prop. `'beside'` (the default) is unchanged. `'overlay'` drops the tile frame and shows the drag handle as a small raised chip over the tile's top end corner, so a reorderable grid of cards keeps the card size it has outside rearrange mode, also at phone widths. Keyboard and screen-reader reordering are the same in both. Monarch for Android adds `handlePlacement: MonarchSortableGridHandlePlacement` (`Beside`, `Overlay`); Monarch for iOS adds `handlePlacement:` and the `.beside` and `.overlay` placements; its default is now `.beside`, as on the web and Android, and its corner handle is the same raised chip as the web's.
