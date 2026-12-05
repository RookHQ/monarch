package dev.monarchui.components.interaction.sortablegrid

/** Where each tile of a `MonarchSortableGrid` shows its drag handle. */
public enum class MonarchSortableGridHandlePlacement {
    /** In a framed tile, in its own column beside the content. */
    Beside,

    /**
     * As a small raised chip over the tile's top end corner, with no frame, so the content (a card) keeps the size
     * it has outside the grid. Use it for grids of cards on phones.
     */
    Overlay,
}
