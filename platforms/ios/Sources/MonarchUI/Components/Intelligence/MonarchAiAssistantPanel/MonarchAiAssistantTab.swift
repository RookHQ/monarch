import Foundation

/// One open conversation, shown as a tab of `MonarchAiAssistantPanel`.
@_spi(Experimental) public struct MonarchAiAssistantTab: Identifiable, Sendable, Hashable {
    /// What a conversation in the background is doing.
    public enum State: Sendable, Hashable, CaseIterable {
        /// The assistant is working.
        case working
        /// It waits for the person.
        case waiting
        /// There is a new reply.
        case unread
    }

    /// The id of the conversation.
    public var id: String
    /// A few words, for example `Venue options`.
    public var title: String
    /// Marks a conversation that works, waits or has a new reply.
    public var state: State?

    /// A tab.
    public init(id: String, title: String, state: State? = nil) {
        self.id = id
        self.title = title
        self.state = state
    }
}
