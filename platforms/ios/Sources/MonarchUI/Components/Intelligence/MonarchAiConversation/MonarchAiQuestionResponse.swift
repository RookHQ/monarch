/// The person's answer to a question part, as a transport or the app gets it.
public struct MonarchAiQuestionResponse: Sendable, Hashable {
    /// The id of the question part.
    public var questionId: String
    /// One entry per question. Empty when the whole part was skipped.
    public var answers: [MonarchAiQuestionAnswer]
    /// Whether the person skipped instead of answering.
    public var isSkipped: Bool
    /// The visible conversation.
    public var messages: [MonarchAiConversationMessage]
    /// The id of the conversation on the service, once known.
    public var conversationId: String?

    /// A question response.
    ///
    /// - Parameters:
    ///   - questionId: The id of the question part.
    ///   - answers: One entry per question.
    ///   - isSkipped: Whether the person skipped instead of answering.
    ///   - messages: The visible conversation.
    ///   - conversationId: The id of the conversation on the service.
    public init(
        questionId: String,
        answers: [MonarchAiQuestionAnswer],
        isSkipped: Bool = false,
        messages: [MonarchAiConversationMessage] = [],
        conversationId: String? = nil
    ) {
        self.questionId = questionId
        self.answers = answers
        self.isSkipped = isSkipped
        self.messages = messages
        self.conversationId = conversationId
    }
}
