import SwiftUI

/// A fill, a border colour and a border width a parent sets for the ``MonarchCard`` inside it: the quiet
/// outline of a card that belongs to an agent, the chosen card of a picker. Colours are roles, so every theme resolves them.
struct MonarchCardOverride: Equatable, @unchecked Sendable {
    var fill: MonarchColorRole?
    var border: MonarchColorRole?
    var borderWidth: CGFloat?

    /// The faint AI border of an agent's card (plan, onboarding tour, task progress).
    static let aiBorder = MonarchCardOverride(fill: nil, border: \.aiBorder, borderWidth: nil)
}

private struct MonarchCardOverrideKey: EnvironmentKey {
    static let defaultValue: MonarchCardOverride? = nil
}

extension EnvironmentValues {
    var monarchCardOverride: MonarchCardOverride? {
        get { self[MonarchCardOverrideKey.self] }
        set { self[MonarchCardOverrideKey.self] = newValue }
    }
}

extension View {
    /// Draws the ``MonarchCard`` inside this view with another fill and border.
    func monarchCardOverride(_ override: MonarchCardOverride?) -> some View {
        environment(\.monarchCardOverride, override)
    }
}
