import SwiftUI

private struct MonarchChartBareKey: EnvironmentKey {
    static let defaultValue = false
}

extension EnvironmentValues {
    /// A chart that already sits inside a card draws no card of its own.
    var monarchChartBare: Bool {
        get { self[MonarchChartBareKey.self] }
        set { self[MonarchChartBareKey.self] = newValue }
    }
}

private struct MonarchChartTickFormatKey: EnvironmentKey {
    static let defaultValue: (@Sendable (Double) -> String)? = nil
}

extension EnvironmentValues {
    /// How the value axis writes its ticks, for a component whose values are not plain numbers.
    var monarchChartTickFormat: (@Sendable (Double) -> String)? {
        get { self[MonarchChartTickFormatKey.self] }
        set { self[MonarchChartTickFormatKey.self] = newValue }
    }
}
