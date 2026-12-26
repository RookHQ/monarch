import Foundation

/// Replacements for the built-in strings of ``MonarchAiQuestion``.
///
/// Every property is `nil` by default, which keeps the built-in string.
@_spi(Experimental) public struct MonarchAiQuestionLabels: Sendable {
    /// The small label above the title. Built in: "The assistant asks". An empty string shows nothing.
    public var eyebrow: String?
    /// The title of the card when the part has none. Built in: "A question for you".
    public var title: String?
    /// The visible position when there are several questions, from the position counted from 1 and
    /// the count. Built in: "1 of 3".
    public var position: (@Sendable (Int, Int) -> String)?
    /// Read by VoiceOver before the question when there are several. Built in: "Question 2 of 3".
    public var questionOf: (@Sendable (Int, Int) -> String)?
    /// The button that goes to the question before. Built in: "Back".
    public var back: String?
    /// The button that goes to the next question. Built in: "Next".
    public var next: String?
    /// The button that sends the answers, from the number of questions. Built in: "Send answer" for
    /// one question, "Send answers" for several.
    public var submit: (@Sendable (Int) -> String)?
    /// The button that skips the question in view. Built in: "Skip".
    public var skip: String?
    /// The choice that opens a field for the person's own answer. Built in: "Something else".
    public var other: String?
    /// The name of that field, and of a text question's field. Built in: "Your answer".
    public var answer: String?
    /// Shown when a required choice question has no choice yet. Built in: "Choose an option to continue."
    public var requiredChoice: String?
    /// Shown when a required text question is empty. Built in: "Write an answer to continue."
    public var requiredText: String?
    /// Shown once answered. Built in: "Answered".
    public var answered: String?
    /// Shown once skipped, and for a skipped question in the summary. Built in: "Skipped".
    public var skipped: String?
    /// Shown when the reply ended before the person answered. Built in: "No longer needed".
    public var cancelled: String?
    /// Shown on a read-only card whose question is still open. Built in: "Waiting for an answer".
    public var waiting: String?
    /// Announced when the card appears, from the first question. Built in: "The assistant has a
    /// question: Who is the update for?"
    public var announce: (@Sendable (String) -> String)?

    /// Replacements for built-in strings. Pass only the ones to replace.
    ///
    /// - Parameters:
    ///   - eyebrow: The small label above the title.
    ///   - title: The title of the card when the part has none.
    ///   - position: The visible position when there are several questions.
    ///   - questionOf: Read by VoiceOver before the question when there are several.
    ///   - back: The button that goes to the question before.
    ///   - next: The button that goes to the next question.
    ///   - submit: The button that sends the answers.
    ///   - skip: The button that skips the question in view.
    ///   - other: The choice that opens a field for the person's own answer.
    ///   - answer: The name of that field, and of a text question's field.
    ///   - requiredChoice: Shown when a required choice question has no choice yet.
    ///   - requiredText: Shown when a required text question is empty.
    ///   - answered: Shown once answered.
    ///   - skipped: Shown once skipped.
    ///   - cancelled: Shown when the reply ended before the person answered.
    ///   - waiting: Shown on a read-only card whose question is still open.
    ///   - announce: Announced when the card appears.
    public init(
        eyebrow: String? = nil,
        title: String? = nil,
        position: (@Sendable (Int, Int) -> String)? = nil,
        questionOf: (@Sendable (Int, Int) -> String)? = nil,
        back: String? = nil,
        next: String? = nil,
        submit: (@Sendable (Int) -> String)? = nil,
        skip: String? = nil,
        other: String? = nil,
        answer: String? = nil,
        requiredChoice: String? = nil,
        requiredText: String? = nil,
        answered: String? = nil,
        skipped: String? = nil,
        cancelled: String? = nil,
        waiting: String? = nil,
        announce: (@Sendable (String) -> String)? = nil
    ) {
        self.eyebrow = eyebrow
        self.title = title
        self.position = position
        self.questionOf = questionOf
        self.back = back
        self.next = next
        self.submit = submit
        self.skip = skip
        self.other = other
        self.answer = answer
        self.requiredChoice = requiredChoice
        self.requiredText = requiredText
        self.answered = answered
        self.skipped = skipped
        self.cancelled = cancelled
        self.waiting = waiting
        self.announce = announce
    }
}
