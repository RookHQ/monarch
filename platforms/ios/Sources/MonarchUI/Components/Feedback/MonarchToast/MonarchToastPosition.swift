/// The edge of the screen where toasts appear.
public enum MonarchToastPosition: Sendable, Hashable, CaseIterable {
    /// Above the bottom safe area, and above the keyboard. The default.
    case bottom
    /// Below the top safe area: under the status bar or the Dynamic Island,
    /// and under the navigation bar when the host is told its height. Shown
    /// one at a time: a new toast replaces the current one.
    case top
}

/// The web and Android name of ``MonarchToastPosition`` (`placement`).
public typealias MonarchToastPlacement = MonarchToastPosition
