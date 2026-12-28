import Foundation

/// One thing the assistant points to when it explains why it asks.
@_spi(Experimental) public struct MonarchAiToolApprovalEvidence: Identifiable, Sendable, Hashable {
    /// The id of the item.
    public var id: String
    /// What it says, for example a line of a message.
    public var text: String
    /// Where it is from, for example `Support, Tuesday`.
    public var source: String?

    /// A piece of evidence.
    public init(id: String, text: String, source: String? = nil) {
        self.id = id
        self.text = text
        self.source = source
    }
}
