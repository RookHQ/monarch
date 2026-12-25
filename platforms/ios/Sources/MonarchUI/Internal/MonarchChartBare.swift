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
