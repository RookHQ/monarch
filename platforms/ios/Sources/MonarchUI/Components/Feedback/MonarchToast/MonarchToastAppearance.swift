/// How a toast is drawn.
public enum MonarchToastAppearance: Sendable, Hashable, CaseIterable {
    /// A raised neutral surface with an icon in the colour of the tone. The default.
    case standard
    /// A flat, filled toast. Success, info and neutral toasts are filled with
    /// the accent and use its on-solid colour for text and icon; warning and
    /// danger toasts use the inverse ink surface with an alert icon, never red.
    /// Shown one at a time: a new toast replaces the current one.
    case solid
}
