import MonarchTokens
import SwiftUI

/// A question the assistant asks before it goes on: pick one option, pick
/// several, or type an answer.
///
/// ```swift
/// MonarchAiQuestion(
///     part,
///     onSkip: { conversation.skipQuestion(part.id) },
///     onAnswer: { answers in conversation.answerQuestion(part.id, answers) }
/// )
/// ```
///
/// It shows a ``MonarchAiQuestionPart`` from the message model. Several
/// questions show one at a time with their position ("1 of 3"), Back and
/// Next. A question that is not required can be skipped. Nothing is chosen
/// for the person: every question starts empty. "Something else" opens a
/// field for the person's own answer. Once answered, skipped or cancelled,
/// and with `isReadOnly`, the card is a record of the questions and what
/// the person said. A new part (another `part.id`) starts over.
///
/// Accessibility: the card is a container named by its title. It is
/// announced once when it appears ("The assistant has a question: Who is the
/// update for?"). Each option is a standard toggle in the radio or checkbox
/// style, so VoiceOver reads its label, its description and whether it is
/// chosen. With several questions the prompt is read as "Question 2 of 3:
/// …", and VoiceOver focus moves to it after Back, Next and Skip. A required
/// question without an answer shows an error with an icon and announces it.
/// The outcome is a word with a symbol, not colour alone. Buttons are at
/// least 44 points.
@_spi(Experimental) public struct MonarchAiQuestion: View {
    private let part: MonarchAiQuestionPart
    private let titleOverride: String?
    private let isReadOnly: Bool
    private let focusesOnAppear: Bool
    private let labels: MonarchAiQuestionLabels
    private let onSkip: (@MainActor () -> Void)?
    private let onAnswer: @MainActor ([MonarchAiQuestionAnswer]) -> Void

    @Environment(\.monarchTheme) private var theme
    @State private var page = 0
    @State private var drafts: [String: MonarchAiQuestionTokens.Draft] = [:]
    @State private var error: String?
    @State private var sent: MonarchAiQuestionTokens.Sent?
    @AccessibilityFocusState private var isPromptFocused: Bool

    private typealias Tokens = MonarchAiQuestionTokens

    /// A question card.
    ///
    /// - Parameters:
    ///   - part: The question part from the message model.
    ///   - title: Replaces the title (the part's, else "A question for you").
    ///   - isReadOnly: Shows the questions without any way to answer, for example in a shared or
    ///     archived conversation.
    ///   - focusesOnAppear: Moves VoiceOver focus to the first question when the card appears.
    ///   - labels: Replacements for the built-in strings.
    ///   - onSkip: Called when the person skipped every question. Without it `onAnswer` receives the
    ///     skipped answers.
    ///   - onAnswer: Called with one answer per question when the person sends them; a question they
    ///     skipped has `isSkipped`.
    public init(
        _ part: MonarchAiQuestionPart,
        title: String? = nil,
        isReadOnly: Bool = false,
        focusesOnAppear: Bool = false,
        labels: MonarchAiQuestionLabels = MonarchAiQuestionLabels(),
        onSkip: (@MainActor () -> Void)? = nil,
        onAnswer: @escaping @MainActor ([MonarchAiQuestionAnswer]) -> Void
    ) {
        self.part = part
        self.titleOverride = title
        self.isReadOnly = isReadOnly
        self.focusesOnAppear = focusesOnAppear
        self.labels = labels
        self.onSkip = onSkip
        self.onAnswer = onAnswer
    }

    private var count: Int { part.questions.count }
    private var index: Int { Tokens.index(page: page, count: count) }
    private var isOpen: Bool { Tokens.isOpen(part, sent: sent) }
    private var title: String { Tokens.title(titleOverride, part: part, labels: labels) }

    /// The content of the view.
    public var body: some View {
        MonarchCard {
            VStack(alignment: .leading, spacing: Tokens.spacing) {
                header
                if isOpen, !isReadOnly, part.questions.indices.contains(index) {
                    form(part.questions[index])
                } else {
                    summary
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .monarchCardOverride(.aiBorder)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(title)
        .task(id: part.id) { appear() }
    }

    /// With a small label above the title the icon belongs to the label, so
    /// the title, the question, the choices and the buttons share one edge.
    @ViewBuilder private var header: some View {
        if let eyebrow = Tokens.eyebrow(labels) {
            VStack(alignment: .leading, spacing: Tokens.tightSpacing) {
                HStack(spacing: Tokens.tightSpacing) {
                    icon
                    Text(eyebrow)
                        .monarchTextStyle(.caption)
                        .foregroundStyle(theme.colors[role: Tokens.secondaryText])
                        .frame(maxWidth: .infinity, alignment: .leading)
                    position
                }
                heading
            }
        } else {
            HStack(alignment: .firstTextBaseline, spacing: Tokens.buttonSpacing) {
                icon
                heading
                position
            }
        }
    }

    private var icon: some View {
        MonarchIcon(systemName: Tokens.questionSymbol)
            .foregroundStyle(theme.colors[role: Tokens.icon])
    }

    private var heading: some View {
        Text(title)
            .monarchTextStyle(.subheading)
            .foregroundStyle(theme.colors.textDefault)
            .accessibilityAddTraits(.isHeader)
            .frame(maxWidth: .infinity, alignment: .leading)
    }

    @ViewBuilder private var position: some View {
        if isOpen, !isReadOnly, count > 1 {
            Text(Tokens.position(index, count: count, labels: labels))
                .monarchTextStyle(.caption)
                .monospacedDigit()
                .foregroundStyle(theme.colors[role: Tokens.secondaryText])
                // The position is read with the question.
                .accessibilityHidden(true)
        }
    }

    // MARK: Answering

    @ViewBuilder private func form(_ question: MonarchAiQuestionItem) -> some View {
        let draft = drafts[question.id] ?? Tokens.Draft()
        Text(question.prompt)
            .monarchTextStyle(.bodyStrong)
            .foregroundStyle(theme.colors.textDefault)
            .frame(maxWidth: .infinity, alignment: .leading)
            // The assistant's question takes its own direction.
            .monarchTextDirection(of: question.prompt)
            .accessibilityLabel(Tokens.spokenPrompt(question.prompt, index: index, count: count, labels: labels))
            .accessibilityFocused($isPromptFocused)
        switch question.kind {
        case .text:
            answerField(question, draft: draft)
        case .single, .multiple:
            VStack(alignment: .leading, spacing: 0) {
                ForEach(question.options) { option in
                    optionRow(option, question: question, draft: draft)
                }
                if question.allowsOther {
                    choice(
                        Toggle(
                            labels.other ?? MonarchAiQuestionStrings.other,
                            isOn: Binding(
                                get: { draft.isOther },
                                set: { update(question, Tokens.choosingOther($0, kind: question.kind, in: draft)) }
                            )
                        ),
                        kind: question.kind
                    )
                }
            }
            if draft.isOther {
                answerField(question, draft: draft)
            }
        }
        if let error {
            HStack(alignment: .firstTextBaseline, spacing: Tokens.tightSpacing) {
                MonarchIcon(systemName: Tokens.errorSymbol, size: .sm)
                Text(error)
                    .monarchTextStyle(.caption)
                    .frame(maxWidth: .infinity, alignment: .leading)
            }
            .foregroundStyle(theme.colors[role: Tokens.errorText])
            .accessibilityElement(children: .combine)
        }
        MonarchFlowLayout(spacing: Tokens.buttonSpacing) {
            if index > 0 {
                Button(labels.back ?? MonarchAiQuestionStrings.back) { go(to: index - 1, drafts: drafts) }
                    .buttonStyle(.monarch(.ghost, size: Tokens.buttonSize))
            }
            if !question.isRequired {
                Button(labels.skip ?? MonarchAiQuestionStrings.skip) { skip(question) }
                    .buttonStyle(.monarch(.ghost, size: Tokens.buttonSize))
            }
            Button(Tokens.primaryTitle(index: index, count: count, labels: labels)) { next(question) }
                .buttonStyle(.monarch(.primary, size: Tokens.buttonSize))
        }
        // A quiet button has no box, so its words line up with the text above.
        .padding(.leading, index > 0 || !question.isRequired ? -MonarchTokens.Space.space2 : 0)
    }

    private func optionRow(
        _ option: MonarchAiQuestionOption,
        question: MonarchAiQuestionItem,
        draft: MonarchAiQuestionTokens.Draft
    ) -> some View {
        let isOn = Binding(
            get: { draft.optionIds.contains(option.id) && !(question.kind == .single && draft.isOther) },
            set: { isOn in
                if question.kind == .single {
                    if isOn { update(question, Tokens.picking(option.id, in: draft)) }
                } else {
                    update(question, Tokens.toggling(option.id, isOn: isOn, in: draft, order: question.options))
                }
            }
        )
        return choice(
            Toggle(isOn: isOn) {
                VStack(alignment: .leading, spacing: 0) {
                    Text(option.label)
                        .monarchTextStyle(.body)
                        .foregroundStyle(theme.colors.textDefault)
                    if let description = option.description, !description.isEmpty {
                        Text(description)
                            .monarchTextStyle(.caption)
                            .foregroundStyle(theme.colors[role: Tokens.secondaryText])
                    }
                }
            },
            kind: question.kind
        )
    }

    /// The radio look for one choice, the checkbox look for several.
    @ViewBuilder private func choice<Label: View>(_ toggle: Toggle<Label>, kind: MonarchAiQuestionKind) -> some View {
        if kind == .single {
            toggle.toggleStyle(.monarchRadio)
        } else {
            toggle.toggleStyle(.monarchCheckbox)
        }
    }

    private func answerField(_ question: MonarchAiQuestionItem, draft: MonarchAiQuestionTokens.Draft) -> some View {
        MonarchTextField(
            labels.answer ?? MonarchAiQuestionStrings.answer,
            text: Binding(
                get: { draft.text },
                set: { text in
                    var next = draft
                    next.text = text
                    next.isSkipped = false
                    update(question, next)
                }
            ),
            prompt: question.placeholder,
            axis: .vertical,
            lineLimit: Tokens.textLines,
            labelVisibility: .hidden
        )
        // What the person types takes its own direction.
        .monarchTextDirection(of: draft.text)
    }

    // MARK: Record

    private var summary: some View {
        let state = Tokens.shownState(part, sent: sent)
        let answers = part.answers ?? sent?.answers ?? []
        return VStack(alignment: .leading, spacing: Tokens.spacing) {
            ForEach(part.questions) { question in
                VStack(alignment: .leading, spacing: 0) {
                    Text(question.prompt)
                        .monarchTextStyle(.caption)
                        .foregroundStyle(theme.colors[role: Tokens.secondaryText])
                    Text(
                        Tokens.answerLine(
                            question,
                            part: part,
                            answers: answers,
                            state: state,
                            isOpen: isOpen,
                            labels: labels
                        )
                    )
                    .monarchTextStyle(.body)
                    .foregroundStyle(theme.colors.textDefault)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                .monarchTextDirection(of: question.prompt)
                .accessibilityElement(children: .combine)
            }
            HStack(alignment: .firstTextBaseline, spacing: Tokens.tightSpacing) {
                MonarchIcon(systemName: Tokens.outcomeSymbol(isOpen ? .pending : state), size: .sm)
                Text(Tokens.outcomeText(state, isOpen: isOpen, labels: labels)).monarchTextStyle(.label)
            }
            .foregroundStyle(theme.colors[role: Tokens.outcomeColor(isOpen ? .pending : state)])
            .accessibilityElement(children: .combine)
        }
    }

    // MARK: Actions

    private func appear() {
        page = 0
        drafts = [:]
        error = nil
        sent = nil
        // Say that a question is waiting, once, after it is on screen.
        if let text = Tokens.announcement(part, labels: labels) {
            AccessibilityNotification.Announcement(text).post()
        }
        if focusesOnAppear, part.state == .pending, !isReadOnly {
            isPromptFocused = true
        }
    }

    private func update(_ question: MonarchAiQuestionItem, _ draft: MonarchAiQuestionTokens.Draft) {
        error = nil
        drafts[question.id] = draft
    }

    private func next(_ question: MonarchAiQuestionItem) {
        if let problem = Tokens.requiredError(question, draft: drafts[question.id] ?? Tokens.Draft(), labels: labels) {
            error = problem
            AccessibilityNotification.Announcement(problem).post()
            return
        }
        go(to: index + 1, drafts: drafts)
    }

    private func skip(_ question: MonarchAiQuestionItem) {
        var all = drafts
        all[question.id] = Tokens.Draft(isSkipped: true)
        drafts = all
        go(to: index + 1, drafts: all)
    }

    private func go(to target: Int, drafts all: [String: MonarchAiQuestionTokens.Draft]) {
        error = nil
        guard target >= count else {
            page = max(0, target)
            // The question now in view is read.
            isPromptFocused = true
            return
        }
        let given = Tokens.answers(to: part.questions, drafts: all)
        let result = Tokens.sent(given)
        sent = result
        if result.state == .skipped, let onSkip {
            onSkip()
        } else {
            onAnswer(given)
        }
    }
}

#if DEBUG
    #Preview("MonarchAiQuestion") {
        MonarchPreviewMatrix {
            VStack(alignment: .leading) {
                MonarchAiQuestion(
                    MonarchAiQuestionPart(
                        id: "q1",
                        title: "Before I draft the update",
                        questions: [
                            MonarchAiQuestionItem(
                                id: "audience",
                                prompt: "Who is the update for?",
                                kind: .single,
                                options: [
                                    MonarchAiQuestionOption(id: "team", label: "The whole team"),
                                    MonarchAiQuestionOption(id: "leads", label: "Team leads only"),
                                ],
                                allowsOther: true
                            )
                        ]
                    ),
                    onAnswer: { _ in }
                )
                MonarchAiQuestion(
                    MonarchAiQuestionPart(
                        id: "q2",
                        questions: [MonarchAiQuestionItem(id: "tone", prompt: "Which tone?", kind: .text)],
                        state: .answered,
                        answers: [MonarchAiQuestionAnswer(questionId: "tone", text: "Friendly and short")]
                    ),
                    onAnswer: { _ in }
                )
            }
        }
    }
#endif
