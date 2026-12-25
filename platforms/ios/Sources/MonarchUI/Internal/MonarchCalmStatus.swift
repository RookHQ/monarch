import SwiftUI

private struct MonarchCalmStatusKey: EnvironmentKey {
    static let defaultValue = false
}

private struct MonarchOnNeutralFillKey: EnvironmentKey {
    static let defaultValue = false
}

extension EnvironmentValues {
    /// Whether a badge sits on the neutral fill of a selected row or card. It then takes the plain surface, because its
    /// own neutral fill would not show there.
    var monarchOnNeutralFill: Bool {
        get { self[MonarchOnNeutralFillKey.self] }
        set { self[MonarchOnNeutralFillKey.self] = newValue }
    }

    /// Whether a badge or a notice draws its status on a neutral surface: the icon keeps the colour of the tone,
    /// the fill and the border do not.
    var monarchCalmStatus: Bool {
        get { self[MonarchCalmStatusKey.self] }
        set { self[MonarchCalmStatusKey.self] = newValue }
    }
}

extension View {
    /// Draws the badge or the notice inside this view on a neutral surface, as every status of an AI component is
    /// drawn: a coloured icon and words, not a tinted box. Set it on that view only, never around app content.
    func monarchCalmStatus() -> some View {
        environment(\.monarchCalmStatus, true)
    }
}

extension MonarchSurfaceAppearance {
    /// The appearance on the neutral fill of a selected row: a neutral fill becomes the plain surface.
    func onNeutralFill(_ isOnNeutralFill: Bool) -> MonarchSurfaceAppearance {
        guard isOnNeutralFill, background == \.bgMuted else { return self }
        return MonarchSurfaceAppearance(background: \.bgSurface, foreground: foreground, border: border)
    }

    /// The same content colour on the neutral badge fill, without a border.
    var calm: MonarchSurfaceAppearance {
        MonarchSurfaceAppearance(background: \.bgMuted, foreground: foreground, border: nil)
    }
}
