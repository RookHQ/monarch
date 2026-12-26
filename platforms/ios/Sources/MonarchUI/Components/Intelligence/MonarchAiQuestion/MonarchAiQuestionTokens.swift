import Foundation
import MonarchTokens
import SwiftUI

/// Component tokens and pure logic of ``MonarchAiQuestion``.
enum MonarchAiQuestionTokens {
    /// The gap between the parts of the card.
    static let spacing: CGFloat = MonarchTokens.Space.space3
    /// The gap inside a group, such as the eyebrow and the title.
    static let tightSpacing: CGFloat = MonarchTokens.Space.space1
    /// The gap between buttons, and between the icon and the heading.
    static let buttonSpacing: CGFloat = MonarchTokens.Space.space2
    /// The size of every button.
    static let buttonSize: MonarchButtonSize = .sm
    /// The lines of a text answer before it scrolls.
    static let textLines = 3...6
    /// The question symbol of the header.
    static let questionSymbol = "questionmark.circle"
    /// The symbol of an answered question.
    static let answeredSymbol = "checkmark"
    /// The symbol of a skipped or cancelled question.
    static let unansweredSymbol = "minus"
    /// The symbol before a required error.
    static let errorSymbol = "exclamationmark.circle"
    /// The header icon.
    static var icon: MonarchColorRole { \.aiStrong }
    /// The eyebrow, the position, the descriptions and the summary's questions.
    static var secondaryText: MonarchColorRole { \.textMuted }
    /// The required error.
    static var errorText: MonarchColorRole { \.dangerStrong }

    /// What the person has entered for one question so far.
    struct Draft: Hashable {
        var optionIds: [String] = []
        var text = ""
        var isOther = false
        var isSkipped = false
    }

    /// What the person sent, shown until the part itself says so.
    struct Sent: Hashable {
        var state: MonarchAiQuestionState
        var answers: [MonarchAiQuestionAnswer]
    }

    // MARK: Answers

    /// The answer a draft gives. An empty draft is a skipped answer.
    static func answer(to question: MonarchAiQuestionItem, draft: Draft) -> MonarchAiQuestionAnswer {
        let skipped = MonarchAiQuestionAnswer(questionId: question.id, isSkipped: true)
        if draft.isSkipped { return skipped }
        let text = draft.text.trimmingCharacters(in: .whitespacesAndNewlines)
        if question.kind == .text {
            return text.isEmpty ? skipped : MonarchAiQuestionAnswer(questionId: question.id, text: text)
        }
        let typed = draft.isOther && !text.isEmpty ? text : nil
        if draft.optionIds.isEmpty, typed == nil { return skipped }
        return MonarchAiQuestionAnswer(questionId: question.id, optionIds: draft.optionIds, text: typed)
    }

    /// The answers to every question, in order.
    static func answers(to questions: [MonarchAiQuestionItem], drafts: [String: Draft]) -> [MonarchAiQuestionAnswer] {
        questions.map { answer(to: $0, draft: drafts[$0.id] ?? Draft()) }
    }

    /// The error that stops Next on a required question without an answer, or `nil`.
    static func requiredError(
        _ question: MonarchAiQuestionItem,
        draft: Draft,
        labels: MonarchAiQuestionLabels
    ) -> String? {
        guard question.isRequired, answer(to: question, draft: draft).isSkipped else { return nil }
        return question.kind == .text
            ? labels.requiredText ?? MonarchAiQuestionStrings.requiredText
            : labels.requiredChoice ?? MonarchAiQuestionStrings.requiredChoice
    }

    /// A draft after an option of a single-choice question is picked.
    static func picking(_ optionId: String, in draft: Draft) -> Draft {
        var next = draft
        next.optionIds = [optionId]
        next.isOther = false
        next.isSkipped = false
        return next
    }

    /// A draft after an option of a multiple-choice question is ticked or unticked.
    static func toggling(_ optionId: String, isOn: Bool, in draft: Draft, order: [MonarchAiQuestionOption]) -> Draft {
        var next = draft
        var chosen = Set(draft.optionIds)
        if isOn { chosen.insert(optionId) } else { chosen.remove(optionId) }
        // In the order the options are listed, whatever order they were ticked in.
        next.optionIds = order.map(\.id).filter { chosen.contains($0) }
        next.isSkipped = false
        return next
    }

    /// A draft after "Something else" is chosen or left. For one choice it replaces the option.
    static func choosingOther(_ isOn: Bool, kind: MonarchAiQuestionKind, in draft: Draft) -> Draft {
        var next = draft
        next.isOther = isOn
        if isOn, kind == .single { next.optionIds = [] }
        next.isSkipped = false
        return next
    }

    // MARK: State

    /// Whether the question is still open: the part waits and nothing was sent from here.
    static func isOpen(_ part: MonarchAiQuestionPart, sent: Sent?) -> Bool {
        part.state == .pending && sent == nil
    }

    /// The state shown: what was sent from here while the part still says pending, else the part's.
    static func shownState(_ part: MonarchAiQuestionPart, sent: Sent?) -> MonarchAiQuestionState {
        if part.state == .pending, let sent { return sent.state }
        return part.state
    }

    /// What sending gives: skipped when every answer is a skip, else answered.
    static func sent(_ answers: [MonarchAiQuestionAnswer]) -> Sent {
        Sent(state: answers.allSatisfy(\.isSkipped) ? .skipped : .answered, answers: answers)
    }

    /// The question in view: the page kept inside the list.
    static func index(page: Int, count: Int) -> Int {
        min(max(0, page), max(0, count - 1))
    }

    // MARK: Text

    /// The small label above the title, or `nil` when it is replaced by an empty string.
    static func eyebrow(_ labels: MonarchAiQuestionLabels) -> String? {
        let text = labels.eyebrow ?? MonarchAiQuestionStrings.eyebrow
        return text.isEmpty ? nil : text
    }

    /// The title: the card's, else the part's, else "A question for you".
    static func title(_ title: String?, part: MonarchAiQuestionPart, labels: MonarchAiQuestionLabels) -> String {
        if let title, !title.isEmpty { return title }
        if let title = part.title, !title.isEmpty { return title }
        return labels.title ?? MonarchAiQuestionStrings.title
    }

    /// The visible position, counted from 1: "1 of 3".
    static func position(_ index: Int, count: Int, labels: MonarchAiQuestionLabels) -> String {
        labels.position?(index + 1, count) ?? MonarchAiQuestionStrings.position(index + 1, of: count)
    }

    /// The question as VoiceOver reads it: with "Question 2 of 3" before it when there are several.
    static func spokenPrompt(_ prompt: String, index: Int, count: Int, labels: MonarchAiQuestionLabels) -> String {
        guard count > 1 else { return prompt }
        let position = labels.questionOf?(index + 1, count) ?? MonarchAiQuestionStrings.questionOf(index + 1, of: count)
        return MonarchAiQuestionStrings.spokenPrompt(position, prompt)
    }

    /// The primary button: "Next" before the last question, then "Send answer" or "Send answers".
    static func primaryTitle(index: Int, count: Int, labels: MonarchAiQuestionLabels) -> String {
        if index < count - 1 { return labels.next ?? MonarchAiQuestionStrings.next }
        return labels.submit?(count) ?? MonarchAiQuestionStrings.submit(count)
    }

    /// The word of an outcome: "Waiting for an answer" while open, else the state's.
    static func outcomeText(_ state: MonarchAiQuestionState, isOpen: Bool, labels: MonarchAiQuestionLabels) -> String {
        if isOpen { return labels.waiting ?? MonarchAiQuestionStrings.waiting }
        switch state {
        case .answered: return labels.answered ?? MonarchAiQuestionStrings.answered
        case .skipped, .pending: return labels.skipped ?? MonarchAiQuestionStrings.skipped
        case .cancelled: return labels.cancelled ?? MonarchAiQuestionStrings.cancelled
        }
    }

    /// The symbol of an outcome, so it is not told by colour alone.
    static func outcomeSymbol(_ state: MonarchAiQuestionState) -> String {
        state == .answered ? answeredSymbol : unansweredSymbol
    }

    /// The colour of an outcome.
    static func outcomeColor(_ state: MonarchAiQuestionState) -> MonarchColorRole {
        state == .answered ? \.successStrong : \.textMuted
    }

    /// The answer of one question in the read-only summary: "Waiting for an answer" while open, the
    /// chosen labels and typed text, else "Skipped" (or "No longer needed" for a cancelled part).
    static func answerLine(
        _ question: MonarchAiQuestionItem,
        part: MonarchAiQuestionPart,
        answers: [MonarchAiQuestionAnswer],
        state: MonarchAiQuestionState,
        isOpen: Bool,
        labels: MonarchAiQuestionLabels
    ) -> String {
        if isOpen { return labels.waiting ?? MonarchAiQuestionStrings.waiting }
        if let text = part.answerText(for: question, in: answers) { return text }
        return state == .cancelled
            ? labels.cancelled ?? MonarchAiQuestionStrings.cancelled
            : labels.skipped ?? MonarchAiQuestionStrings.skipped
    }

    /// The announcement when the card appears, or `nil` when the part does not wait or has no question.
    static func announcement(_ part: MonarchAiQuestionPart, labels: MonarchAiQuestionLabels) -> String? {
        guard part.state == .pending, let first = part.questions.first else { return nil }
        return labels.announce?(first.prompt) ?? MonarchAiQuestionStrings.announce(first.prompt)
    }
}
