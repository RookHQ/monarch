import MonarchTokens
import SwiftUI

/// One suggestion from the assistant with its reason, how sure it is in words,
/// and other options on request. Nothing happens until the person accepts; they
/// can pick another option first or dismiss it. Afterwards the card is a quiet
/// record of what they chose.
///
/// ```swift
/// MonarchAiRecommendation("Book Harbour Hall for 12 May?", confidence: .high, onAccept: { _ in book() }) {
///     Text("It seats 80 and is free all day.")
/// }
/// ```
@_spi(Experimental) public struct MonarchAiRecommendation<Message: View>: View {
    private let title: String
    private let confidence: MonarchAiConfidenceLevel?
    private let confidenceReason: String?
    private let option: MonarchAiRecommendationOption?
    private let alternatives: [MonarchAiRecommendationOption]
    private let decision: Binding<MonarchAiRecommendationDecision>?
    private let acceptedOption: String?
    private let labels: MonarchAiRecommendationLabels
    private let onDismiss: (@MainActor () -> Void)?
    private let onAccept: @MainActor (String?) -> Void
    private let message: Message

    @Environment(\.monarchTheme) private var theme
    @State private var ownDecision = MonarchAiRecommendationDecision.pending
    @State private var isOpen: Bool
    @State private var picked: String?

    /// A recommendation with its reason as views.
    ///
    /// - Parameters:
    ///   - title: The suggestion as a question or a short statement.
    ///   - confidence: How sure the assistant is. `nil` when it is not known.
    ///   - confidenceReason: What the confidence rests on.
    ///   - option: The suggested option.
    ///   - alternatives: Other options, shown on request.
    ///   - decision: The decision, when you keep it. Without it the card remembers its own.
    ///   - acceptedOption: The option that was accepted, when you keep the decision.
    ///   - defaultOpen: Whether the alternatives are open at first.
    ///   - labels: Replaces built-in strings.
    ///   - onDismiss: Shows Dismiss.
    ///   - onAccept: Called with the id of the chosen option.
    ///   - message: Why, in a sentence or two.
    public init(
        _ title: String,
        confidence: MonarchAiConfidenceLevel? = nil,
        confidenceReason: String? = nil,
        option: MonarchAiRecommendationOption? = nil,
        alternatives: [MonarchAiRecommendationOption] = [],
        decision: Binding<MonarchAiRecommendationDecision>? = nil,
        acceptedOption: String? = nil,
        defaultOpen: Bool = false,
        labels: MonarchAiRecommendationLabels = MonarchAiRecommendationLabels(),
        onDismiss: (@MainActor () -> Void)? = nil,
        onAccept: @escaping @MainActor (String?) -> Void,
        @ViewBuilder message: () -> Message
    ) {
        self.title = title
        self.confidence = confidence
        self.confidenceReason = confidenceReason
        self.option = option
        self.alternatives = alternatives
        self.decision = decision
        self.acceptedOption = acceptedOption
        self.labels = labels
        self.onDismiss = onDismiss
        self.onAccept = onAccept
        self.message = message()
        _isOpen = State(initialValue: defaultOpen)
    }

    /// The card.
    public var body: some View {
        MonarchCard {
            VStack(alignment: .leading, spacing: MonarchTokens.Space.space3) {
                VStack(alignment: .leading, spacing: MonarchTokens.Space.space1) {
                    Text(title)
                        .monarchTextStyle(.bodyStrong)
                        .foregroundStyle(theme.colors.textDefault)
                        .accessibilityAddTraits(.isHeader)
                    message
                        .monarchTextStyle(.body)
                        .foregroundStyle(theme.colors.textMuted)
                }
                if current == .pending {
                    if isOpen && !alternatives.isEmpty { choices }
                    if confidence != nil { confidenceLine }
                    actions
                } else {
                    outcome
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .accessibilityElement(children: .contain)
    }

    private var current: MonarchAiRecommendationDecision { decision?.wrappedValue ?? ownDecision }
    private var all: [MonarchAiRecommendationOption] { MonarchAiRecommendationTokens.all(option, alternatives) }
    private var chosen: String? { picked ?? option?.id }

    private func word(_ override: String?, _ key: String) -> String {
        override ?? MonarchAiRecommendationStrings.string(key)
    }

    private func decide(_ next: MonarchAiRecommendationDecision) {
        if let decision { decision.wrappedValue = next } else { ownDecision = next }
        if next == .accepted { onAccept(chosen) } else { onDismiss?() }
    }

    private var choices: some View {
        VStack(alignment: .leading, spacing: MonarchTokens.Space.space1) {
            MonarchDivider()
            ForEach(all) { item in
                Toggle(isOn: Binding(get: { chosen == item.id }, set: { if $0 { picked = item.id } })) {
                    VStack(alignment: .leading, spacing: 0) {
                        MonarchFlowLayout(spacing: MonarchTokens.Space.space2) {
                            Text(item.label)
                                .monarchTextStyle(.body)
                                .foregroundStyle(theme.colors.textDefault)
                            if item.id == option?.id {
                                Text(word(labels.suggested, "suggested"))
                                    .monarchTextStyle(.caption)
                                    .foregroundStyle(theme.colors.textMuted)
                            }
                        }
                        if let detail = item.detail {
                            Text(detail)
                                .monarchTextStyle(.caption)
                                .foregroundStyle(theme.colors.textMuted)
                        }
                    }
                }
                .toggleStyle(.monarchRadio)
            }
        }
    }

    @ViewBuilder private var confidenceLine: some View {
        if let confidence {
            HStack(alignment: .firstTextBaseline, spacing: MonarchTokens.Space.space2) {
                HStack(alignment: .bottom, spacing: 2) {
                    ForEach(1...3, id: \.self) { bar in
                        RoundedRectangle(cornerRadius: 1)
                            .fill(
                                bar <= MonarchAiRecommendationTokens.bars(confidence)
                                    ? theme.colors.textDefault : theme.colors.borderDefault
                            )
                            .frame(width: 3, height: CGFloat(3 + bar * 3))
                    }
                }
                .accessibilityHidden(true)
                Text(confidenceText(confidence))
                    .monarchTextStyle(.caption)
                    .foregroundStyle(theme.colors.textDefault)
            }
        }
    }

    private func confidenceText(_ level: MonarchAiConfidenceLevel) -> String {
        let words = labels.confidence[level] ?? MonarchAiRecommendationStrings.confidence(level)
        return confidenceReason.map { "\(words) · \($0)" } ?? words
    }

    private var actions: some View {
        MonarchFlowLayout(
            spacing: MonarchTokens.Space.space2,
            rowSpacing: MonarchTokens.Space.space2,
            justification: .trailing
        ) {
            if onDismiss != nil {
                MonarchButton(word(labels.dismiss, "dismiss"), variant: .ghost, size: .sm) { decide(.dismissed) }
            }
            if !alternatives.isEmpty {
                Button {
                    isOpen.toggle()
                } label: {
                    HStack(spacing: MonarchTokens.Space.space1) {
                        Text(word(labels.alternatives, "alternatives"))
                        MonarchIcon(systemName: isOpen ? "chevron.up" : "chevron.down", size: .sm)
                    }
                }
                .buttonStyle(.monarch(.secondary, size: .sm))
                .accessibilityAddTraits(isOpen ? .isSelected : [])
            }
            MonarchButton(word(labels.accept, "accept"), variant: .primary, size: .sm) { decide(.accepted) }
                .disabled(
                    !MonarchAiRecommendationTokens.canAccept(
                        option: option,
                        alternatives: alternatives.count,
                        chosen: chosen
                    )
                )
        }
        .frame(maxWidth: .infinity, alignment: .trailing)
    }

    private var outcome: some View {
        let taken = all.first { $0.id == (acceptedOption ?? chosen) }?.label
        return HStack(alignment: .firstTextBaseline, spacing: MonarchTokens.Space.space2) {
            MonarchIcon(systemName: current == .accepted ? "checkmark" : "minus", size: .sm)
                .foregroundStyle(current == .accepted ? theme.colors.successStrong : theme.colors.textMuted)
                .accessibilityHidden(true)
            Text(
                MonarchAiRecommendationTokens.outcome(
                    current,
                    accepted: word(labels.accepted, "accepted"),
                    dismissed: word(labels.dismissed, "dismissed"),
                    taken: taken
                )
            )
            .monarchTextStyle(.caption)
            .foregroundStyle(theme.colors.textMuted)
        }
        .accessibilityElement(children: .combine)
    }
}

extension MonarchAiRecommendation where Message == EmptyView {
    /// A recommendation whose title says it all.
    @_spi(Experimental) public init(
        _ title: String,
        confidence: MonarchAiConfidenceLevel? = nil,
        confidenceReason: String? = nil,
        option: MonarchAiRecommendationOption? = nil,
        alternatives: [MonarchAiRecommendationOption] = [],
        decision: Binding<MonarchAiRecommendationDecision>? = nil,
        acceptedOption: String? = nil,
        defaultOpen: Bool = false,
        labels: MonarchAiRecommendationLabels = MonarchAiRecommendationLabels(),
        onDismiss: (@MainActor () -> Void)? = nil,
        onAccept: @escaping @MainActor (String?) -> Void
    ) {
        self.init(
            title,
            confidence: confidence,
            confidenceReason: confidenceReason,
            option: option,
            alternatives: alternatives,
            decision: decision,
            acceptedOption: acceptedOption,
            defaultOpen: defaultOpen,
            labels: labels,
            onDismiss: onDismiss,
            onAccept: onAccept
        ) { EmptyView() }
    }
}

#if DEBUG
    #Preview("MonarchAiRecommendation") {
        MonarchPreviewMatrix {
            MonarchAiRecommendation(
                "Book Harbour Hall for 12 May?",
                confidence: .high,
                option: MonarchAiRecommendationOption(id: "hall", label: "Harbour Hall", detail: "Seats 80"),
                alternatives: [MonarchAiRecommendationOption(id: "loft", label: "The Loft", detail: "Seats 45")],
                defaultOpen: true,
                onDismiss: {},
                onAccept: { _ in }
            ) {
                Text("Harbour Hall is step-free and free all day.")
            }
        }
    }
#endif
