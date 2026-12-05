import SwiftUI

/// Tiles that people reorder in two dimensions, by dragging or with
/// accessibility actions.
///
/// ```swift
/// MonarchSortableGrid($widgets, itemLabel: \.title) { widget, state in
///     WidgetTile(widget)
/// }
/// ```
///
/// The grid is a `LazyVGrid`. Each tile is `draggable` and a
/// `dropDestination`: touch and hold a tile, drag it over another and drop,
/// and it takes that tile's place. Each tile also shows a
/// ``MonarchDragHandle``, by default beside its content in a framed tile as on
/// the web, or as a raised chip over its top trailing corner so the tile keeps
/// its size (see ``MonarchSortableGridHandlePlacement``), whose accessibility
/// actions move the tile one place backward or forward, or one row up or
/// down. Every move updates `items` and calls `onReorder`.
///
/// Without `columns` the grid fits as many columns of `minimumItemWidth` as
/// the width allows; the width scales with Dynamic Type, so larger text gives
/// fewer, wider tiles.
///
/// Accessibility: each handle is named "Reorder" and the item's name, and
/// offers the move actions; after a move or a drop the new position is
/// announced ("Design review moved to position 3 of 8."). The tile a drag is
/// over gets an accent outline. Disabled items have no handle actions and
/// cannot be dragged, but other items can move past them.
public struct MonarchSortableGrid<Item: Identifiable, Content: View>: View {
    @Binding private var items: [Item]
    private let itemLabel: KeyPath<Item, String>
    private let columns: Int?
    private let isItemDisabled: ((Item) -> Bool)?
    private let labels: MonarchSortableGridLabels
    private let placement: MonarchSortableGridHandlePlacement?
    private let onReorder: (@MainActor (_ from: Int, _ to: Int) -> Void)?
    private let content: (Item, MonarchSortableGridItemState) -> Content

    @State private var width: CGFloat = 0
    @State private var dropTarget: Int?
    @State private var namespace = UUID().uuidString
    @ScaledMetric private var minimumItemWidth: CGFloat
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.monarchTheme) private var theme
    @Environment(\.monarchSortableGridHandlePlacement) private var handlePlacement

    /// A sortable grid.
    ///
    /// - Parameters:
    ///   - items: The items in order. The grid writes the new order after each move.
    ///   - itemLabel: The plain-text name of an item, used in spoken labels and announcements.
    ///   - columns: A fixed number of columns. Without it, as many as fit `minimumItemWidth`.
    ///   - minimumItemWidth: The smallest tile width when `columns` is not set,
    ///     before Dynamic Type scaling. 160 points by default.
    ///   - isItemDisabled: Whether an item cannot be moved.
    ///   - labels: Replacements for the built-in strings.
    ///   - handlePlacement: Where each tile's handle sits: ``MonarchSortableGridHandlePlacement/overlay``
    ///     (a chip over the top trailing corner, the tile keeps its size) or
    ///     ``MonarchSortableGridHandlePlacement/beside`` (a framed tile with the handle in its own column).
    ///     `nil` uses ``SwiftUI/View/monarchSortableGridHandle(_:)``, beside by default, as on the web.
    ///   - onReorder: Called after each finished move with the old and new index.
    ///   - content: Draws the tile of an item; the handle is added over it or beside it.
    public init(
        _ items: Binding<[Item]>,
        itemLabel: KeyPath<Item, String>,
        columns: Int? = nil,
        minimumItemWidth: CGFloat? = nil,
        isItemDisabled: ((Item) -> Bool)? = nil,
        labels: MonarchSortableGridLabels = MonarchSortableGridLabels(),
        handlePlacement: MonarchSortableGridHandlePlacement? = nil,
        onReorder: (@MainActor (_ from: Int, _ to: Int) -> Void)? = nil,
        @ViewBuilder content: @escaping (Item, MonarchSortableGridItemState) -> Content
    ) {
        _items = items
        self.itemLabel = itemLabel
        self.columns = columns
        self.isItemDisabled = isItemDisabled
        self.labels = labels
        self.placement = handlePlacement
        self.onReorder = onReorder
        self.content = content
        _minimumItemWidth = ScaledMetric(
            wrappedValue: minimumItemWidth ?? MonarchSortableGridTokens.minimumItemWidth,
            relativeTo: .body
        )
    }

    /// The content of the view.
    public var body: some View {
        let spacing = MonarchSortableGridTokens.spacing
        let count = MonarchSortableGridTokens.columnCount(
            width: width,
            columns: columns,
            minimumItemWidth: minimumItemWidth,
            spacing: spacing
        )
        LazyVGrid(
            columns: Array(repeating: GridItem(.flexible(), spacing: spacing, alignment: .top), count: count),
            alignment: .leading,
            spacing: spacing
        ) {
            ForEach(Array(items.enumerated()), id: \.element.id) { index, item in
                tile(item, at: index, columns: count)
            }
        }
        .onGeometryChange(for: CGFloat.self, of: { $0.size.width }, action: { width = $0 })
    }

    private func tile(_ item: Item, at index: Int, columns: Int) -> some View {
        let isDisabled = !isEnabled || (isItemDisabled?(item) ?? false)
        let state = MonarchSortableGridItemState(
            index: index,
            isDropTarget: dropTarget == index,
            isDisabled: isDisabled
        )
        let name = item[keyPath: itemLabel]
        let handle = MonarchDragHandle(
            MonarchSortableGridTokens.handleLabel(name, labels: labels),
            axis: MonarchSortableGridTokens.axis(columns: columns),
            size: .sm,
            actionLabels: labels.actions
        ) { direction in
            moveByAction(from: index, direction: direction, columns: columns)
        }
        .disabled(isDisabled)
        return MonarchSortableGridTile(
            placement: placement ?? handlePlacement,
            handle: handle,
            content: content(item, state)
        )
        .overlay {
            if dropTarget == index {
                MonarchShapes.container
                    .strokeBorder(
                        theme.colors[role: MonarchSortableGridTokens.dropTargetRole],
                        lineWidth: MonarchSortableGridTokens.dropTargetWidth
                    )
                    .allowsHitTesting(false)
                    .accessibilityHidden(true)
            }
        }
        .modifier(
            MonarchSortableGridDragSource(
                payload: MonarchSortableGridTokens.payload(namespace: namespace, index: index),
                isEnabled: !isDisabled
            )
        )
        .dropDestination(
            for: String.self,
            action: { payloads, _ in drop(payloads, onto: index) },
            isTargeted: { isTargeted in
                if isTargeted {
                    dropTarget = index
                } else if dropTarget == index {
                    dropTarget = nil
                }
            }
        )
    }

    private func moveByAction(from index: Int, direction: MonarchDragHandleDirection, columns: Int) {
        guard
            let target = MonarchSortableGridTokens.target(
                from: index,
                direction: direction,
                columns: columns,
                count: items.count
            )
        else { return }
        let name = items[index][keyPath: itemLabel]
        commit(from: index, to: target)
        AccessibilityNotification.Announcement(
            MonarchSortableGridTokens.movedAnnouncement(name, to: target, count: items.count, labels: labels)
        )
        .post()
    }

    private func drop(_ payloads: [String], onto index: Int) -> Bool {
        dropTarget = nil
        guard isEnabled,
            let payload = payloads.first,
            let from = MonarchSortableGridTokens.index(payload: payload, namespace: namespace, count: items.count),
            !(isItemDisabled?(items[from]) ?? false)
        else { return false }
        let name = items[from][keyPath: itemLabel]
        commit(from: from, to: index)
        AccessibilityNotification.Announcement(
            MonarchSortableGridTokens.droppedAnnouncement(name, to: index, count: items.count, labels: labels)
        )
        .post()
        return true
    }

    private func commit(from: Int, to: Int) {
        guard from != to else { return }
        items = MonarchSortableGridTokens.move(items, from: from, to: to)
        onReorder?(from, to)
    }
}

/// One tile: the handle as a chip over a corner, or beside the content in a frame.
private struct MonarchSortableGridTile<Handle: View, Content: View>: View {
    let placement: MonarchSortableGridHandlePlacement
    let handle: Handle
    let content: Content

    @Environment(\.monarchTheme) private var theme
    @ScaledMetric(relativeTo: .body) private var chipSide = MonarchSortableGridTokens.chipSide

    var body: some View {
        if placement == .beside {
            HStack(alignment: .top, spacing: MonarchSortableGridTokens.besideGap) {
                handle
                content.frame(maxWidth: .infinity, alignment: .topLeading)
            }
            .padding(MonarchSortableGridTokens.besidePadding)
            .background(theme.colors[role: MonarchSortableGridTokens.tileFill], in: MonarchShapes.control)
            .overlay(
                MonarchShapes.control.strokeBorder(
                    theme.colors[role: MonarchSortableGridTokens.chipBorder],
                    lineWidth: MonarchShapes.borderWidth
                )
            )
        } else {
            content
                .frame(maxWidth: .infinity, alignment: .topLeading)
                .overlay(alignment: placement == .leading ? .topLeading : .topTrailing) {
                    // The chip is the handle's visible size, centred in its touch target, as on the web and Android.
                    handle
                        .background {
                            Color.clear
                                .monarchElevation(
                                    .sm,
                                    fill: MonarchSortableGridTokens.chipFill,
                                    in: MonarchSortableGridTokens.chip
                                )
                                .overlay(
                                    MonarchSortableGridTokens.chip.strokeBorder(
                                        theme.colors[role: MonarchSortableGridTokens.chipBorder],
                                        lineWidth: MonarchShapes.borderWidth
                                    )
                                )
                                .frame(width: chipSide, height: chipSide)
                        }
                }
        }
    }
}

/// Makes a tile draggable only when it can move.
private struct MonarchSortableGridDragSource: ViewModifier {
    let payload: String
    let isEnabled: Bool

    func body(content: Content) -> some View {
        if isEnabled {
            content.draggable(payload)
        } else {
            content
        }
    }
}

/// Where the drag handle of each tile of a ``MonarchSortableGrid`` sits.
///
/// The corner placements draw the handle as a small raised chip over the
/// tile, which keeps the size it has outside the grid, as the web's
/// `handlePlacement="overlay"`. ``beside`` matches the web's default.
public enum MonarchSortableGridHandlePlacement: Sendable, Hashable {
    /// A chip over the top leading corner. Leave room for it in the tile's content.
    case leading
    /// A chip over the top trailing corner. The default.
    case trailing
    /// In a framed tile, in its own column before the content, as the web's default `beside`.
    case beside

    /// A chip over the top trailing corner: the same as ``trailing``, named as on the web and Android.
    public static let overlay = MonarchSortableGridHandlePlacement.trailing
}

private struct MonarchSortableGridHandlePlacementKey: EnvironmentKey {
    static let defaultValue = MonarchSortableGridHandlePlacement.beside
}

extension EnvironmentValues {
    var monarchSortableGridHandlePlacement: MonarchSortableGridHandlePlacement {
        get { self[MonarchSortableGridHandlePlacementKey.self] }
        set { self[MonarchSortableGridHandlePlacementKey.self] = newValue }
    }
}

extension View {
    /// Puts the drag handles of the sortable grids inside this view on the leading or the trailing side of
    /// their tiles. Leave room for a leading handle in the tile's content.
    public func monarchSortableGridHandle(_ placement: MonarchSortableGridHandlePlacement) -> some View {
        environment(\.monarchSortableGridHandlePlacement, placement)
    }
}

#if DEBUG
    private struct MonarchSortableGridPreviewItem: Identifiable {
        let id: Int
        let title: String
    }

    #Preview("MonarchSortableGrid") {
        MonarchPreviewMatrix {
            MonarchSortableGrid(
                .constant((1...5).map { MonarchSortableGridPreviewItem(id: $0, title: "Widget \($0)") }),
                itemLabel: \.title,
                columns: 2
            ) { item, _ in
                Text(item.title)
                    .padding()
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .background(.quaternary, in: MonarchShapes.container)
            }
        }
    }
#endif
