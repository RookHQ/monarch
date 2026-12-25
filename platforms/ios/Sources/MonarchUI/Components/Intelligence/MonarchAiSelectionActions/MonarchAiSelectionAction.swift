import Foundation

/// Something to ask the assistant about a selected passage.
@_spi(Experimental) public struct MonarchAiSelectionAction: Identifiable, Hashable, Sendable {
    /// What the result is.
    public enum Kind: String, Hashable, Sendable {
        /// New text that replaces the selection once the person accepts it.
        case edit
        /// Words to read, which change nothing.
        case answer
    }

    /// A stable id.
    public let id: String
    /// The visible name.
    public let label: String
    /// Whether the result replaces the selection or is read.
    public let kind: Kind
    /// What to ask the assistant. The label by default.
    public let instruction: String
    /// The heading it is listed under in the menu, such as "Tone".
    public let group: String?

    /// An action.
    public init(id: String, label: String, kind: Kind = .edit, instruction: String? = nil, group: String? = nil) {
        self.id = id
        self.label = label
        self.kind = kind
        self.instruction = instruction ?? label
        self.group = group
    }

    /// The built-in actions: Explain, Improve, Shorten, Expand, Fix spelling and four tones.
    public static var standard: [MonarchAiSelectionAction] {
        let text = MonarchAiSelectionActionsStrings.string
        let tone = text("group.tone")
        return [
            MonarchAiSelectionAction(id: "explain", label: text("action.explain"), kind: .answer),
            MonarchAiSelectionAction(id: "improve", label: text("action.improve")),
            MonarchAiSelectionAction(id: "shorten", label: text("action.shorten")),
            MonarchAiSelectionAction(id: "expand", label: text("action.expand")),
            MonarchAiSelectionAction(id: "spelling", label: text("action.spelling")),
        ]
            + ["professional", "technical", "casual", "executive"].map { id in
                let label = text("tone.\(id)")
                return MonarchAiSelectionAction(
                    id: "tone-\(id)",
                    label: label,
                    instruction: "Rewrite in this tone: \(label). \(text("tone.\(id).description"))",
                    group: tone
                )
            }
    }
}

/// What the assistant is asked.
@_spi(Experimental) public struct MonarchAiSelectionRequest: Hashable, Sendable {
    /// The selected passage.
    public let selection: String
    /// The whole text.
    public let text: String
    /// What to do, in words.
    public let instruction: String
    /// The action chosen, or nil when the person described the change in their own words.
    public let action: MonarchAiSelectionAction?

    /// A request.
    public init(selection: String, text: String, instruction: String, action: MonarchAiSelectionAction?) {
        self.selection = selection
        self.text = text
        self.instruction = instruction
        self.action = action
    }
}

/// What the assistant came back with.
@_spi(Experimental) public enum MonarchAiSelectionResult: Hashable, Sendable {
    /// New text for the selection.
    case replacement(String)
    /// Words to read that change nothing.
    case answer(String)
}

/// A change the person accepted or rejected.
@_spi(Experimental) public struct MonarchAiSelectionChange: Hashable, Sendable {
    /// The passage as it was.
    public let selection: String
    /// What was suggested for it.
    public let replacement: String
    /// The whole text before.
    public let before: String
    /// The whole text with the change in place.
    public let after: String
}
