/// The assistant asks the person something before it goes on: one question
/// or several. `pending` waits for an answer; `answered` and `skipped` carry
/// what the person did; `cancelled` means the reply ended before they
/// answered.
public struct MonarchAiQuestionPart: Identifiable, Sendable, Hashable, Codable {
    /// The id of the part.
    public var id: String
    /// A short heading above the questions.
    public var title: String?
    /// The questions, in order.
    public var questions: [MonarchAiQuestionItem]
    /// Where the question is.
    public var state: MonarchAiQuestionState
    /// One entry per question once answered or skipped.
    public var answers: [MonarchAiQuestionAnswer]?

    /// A question part.
    ///
    /// - Parameters:
    ///   - id: The id of the part.
    ///   - title: A short heading above the questions.
    ///   - questions: The questions, in order.
    ///   - state: Where the question is.
    ///   - answers: One entry per question once answered or skipped.
    public init(
        id: String,
        title: String? = nil,
        questions: [MonarchAiQuestionItem],
        state: MonarchAiQuestionState = .pending,
        answers: [MonarchAiQuestionAnswer]? = nil
    ) {
        self.id = id
        self.title = title
        self.questions = questions
        self.state = state
        self.answers = answers
    }

    /// The answer to one question as text.
    ///
    /// - Parameters:
    ///   - question: The question.
    ///   - answers: The answers of the part.
    /// - Returns: The labels of the chosen options and what the person typed, joined with commas, or
    ///   `nil` when the question has no answer or was skipped.
    public func answerText(for question: MonarchAiQuestionItem, in answers: [MonarchAiQuestionAnswer]) -> String? {
        guard let answer = answers.first(where: { $0.questionId == question.id }), !answer.isSkipped else {
            return nil
        }
        var chosen = answer.optionIds.map { id in question.options.first { $0.id == id }?.label ?? id }
        if let text = answer.text, !text.isEmpty { chosen.append(text) }
        return chosen.isEmpty ? nil : chosen.joined(separator: ", ")
    }

    /// The person's answers as plain text, one "question answer" line each, for a service that takes
    /// the answer as the next user message.
    ///
    /// - Parameters:
    ///   - answers: The answers.
    ///   - skipped: The word for a question without an answer, already localised.
    /// - Returns: One line for each question: the question, a space and its answer.
    public func answerText(_ answers: [MonarchAiQuestionAnswer], skipped: String = "Skipped") -> String {
        questions
            .map { question in "\(question.prompt) \(answerText(for: question, in: answers) ?? skipped)" }
            .joined(separator: "\n")
    }
}
