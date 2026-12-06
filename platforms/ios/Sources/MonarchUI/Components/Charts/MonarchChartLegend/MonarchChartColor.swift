/// A series colour of a chart: one of the five categorical data slots of
/// the theme, the product accent, or neutral for "Other", totals or a
/// comparison period.
///
/// Status colours (danger, success, warning) are never series colours.
public enum MonarchChartColor: Sendable, Hashable, CaseIterable {
    /// The first data slot.
    case data1
    /// The second data slot.
    case data2
    /// The third data slot.
    case data3
    /// The fourth data slot.
    case data4
    /// The fifth data slot.
    case data5
    /// The subtle text colour, for "Other" or a comparison series.
    case neutral
    /// The product accent, so a chart's lead series matches the rest of the
    /// product. It is the accent fill where that meets the theme's non-text
    /// contrast target on every chart background, and the accent strong role
    /// otherwise, as `--mn-color-data-accent` on the web. Areas in this
    /// colour fill with the flat accent subtle tint.
    case accent
}
