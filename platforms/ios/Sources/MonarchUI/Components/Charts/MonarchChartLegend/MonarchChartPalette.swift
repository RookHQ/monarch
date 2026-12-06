/// How a chart colours the series that have no colour of their own.
public enum MonarchChartPalette: Sendable, Hashable, CaseIterable {
    /// The data slots in order: data1 to data5, then neutral. The default.
    case data
    /// The product accent first, then data1 to data5, then neutral, so the
    /// lead series matches the rest of the product.
    case accentFirst
}
