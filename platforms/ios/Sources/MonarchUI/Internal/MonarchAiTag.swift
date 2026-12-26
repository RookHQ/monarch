import MonarchTokens
import SwiftUI

/// A small pill in the AI accent, as the web draws the agent kind, a capability or a status of an agent: the AI
/// tint as fill and the strong AI colour as text, without a border.
struct MonarchAiTag: View {
    let text: String
    var systemImage: String?
    var style: MonarchTextStyle = .caption
    var isSmall = false

    @Environment(\.monarchTheme) private var theme
    @Environment(\.monarchOnNeutralFill) private var isOnNeutralFill

    init(_ text: String, systemImage: String? = nil, style: MonarchTextStyle = .caption, isSmall: Bool = false) {
        self.text = text
        self.systemImage = systemImage
        self.style = style
        self.isSmall = isSmall
    }

    var body: some View {
        HStack(spacing: MonarchTokens.Space.space1) {
            if let systemImage {
                MonarchIcon(systemName: systemImage, size: .sm).imageScale(.small)
            }
            Text(text).monarchTextStyle(style, weight: .medium)
        }
        .foregroundStyle(theme.colors.aiStrong)
        .padding(.horizontal, isSmall ? MonarchTokens.Space.space1_5 : MonarchTokens.Space.space2)
        .padding(.vertical, isSmall ? 0 : MonarchTokens.Space.space0_5)
        .background(Capsule().fill(isOnNeutralFill ? theme.colors.bgSurface : theme.colors.aiSubtle))
        .accessibilityElement(children: .combine)
    }
}
