import Foundation

/// What ``MonarchAiMessage`` passes to the ``MonarchAiErrorMessage`` of an error part. The message
/// sets the kind from the part's code and the details from the part's message.
@_spi(Experimental) public struct MonarchAiMessageErrorOptions {
    /// Where the service's own message goes: behind "Technical details", or as the description.
    public var detailsPlacement: MonarchAiErrorDetailsPlacement
    /// Replaces the built-in title of the error's kind.
    public var title: String?
    /// Replaces the description. It wins over the service's message.
    public var message: String?
    /// Whether the error is announced. The message's own `announces` must also be on.
    public var announces: Bool
    /// Shows "Edit message".
    public var onEditPrompt: (@MainActor () -> Void)?
    /// Shows "Switch model".
    public var onSwitchModel: (@MainActor () -> Void)?
    /// Shows "New conversation".
    public var onNewConversation: (@MainActor () -> Void)?
    /// Shows "Summarize and continue", for a conversation that is too long only.
    public var onSummarize: (@MainActor () -> Void)?

    /// Options for the error card of a message. Every option has the card's own default.
    ///
    /// - Parameters:
    ///   - detailsPlacement: Where the service's own message goes.
    ///   - title: Replaces the built-in title of the error's kind.
    ///   - message: Replaces the description.
    ///   - announces: Whether the error is announced.
    ///   - onEditPrompt: Shows "Edit message".
    ///   - onSwitchModel: Shows "Switch model".
    ///   - onNewConversation: Shows "New conversation".
    ///   - onSummarize: Shows "Summarize and continue".
    public init(
        detailsPlacement: MonarchAiErrorDetailsPlacement = .disclosure,
        title: String? = nil,
        message: String? = nil,
        announces: Bool = true,
        onEditPrompt: (@MainActor () -> Void)? = nil,
        onSwitchModel: (@MainActor () -> Void)? = nil,
        onNewConversation: (@MainActor () -> Void)? = nil,
        onSummarize: (@MainActor () -> Void)? = nil
    ) {
        self.detailsPlacement = detailsPlacement
        self.title = title
        self.message = message
        self.announces = announces
        self.onEditPrompt = onEditPrompt
        self.onSwitchModel = onSwitchModel
        self.onNewConversation = onNewConversation
        self.onSummarize = onSummarize
    }
}
