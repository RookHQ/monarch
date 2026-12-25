import SwiftUI

/// The value of a property.
@_spi(Experimental) public enum MonarchAiFineTuneValue: Hashable, Sendable {
    case number(Double)
    case text(String)
    case flag(Bool)
}

/// A choice of a choice or colour property.
@_spi(Experimental) public struct MonarchAiFineTuneOption: Identifiable, Hashable, Sendable {
    /// What is stored.
    public let value: String
    /// What people read.
    public let label: String
    /// With a symbol, only the symbol is drawn and the label is its name.
    public let systemImage: String?
    /// The swatch of a colour, normally a theme colour.
    public let color: Color?
    /// The stored value.
    public var id: String { value }

    /// A choice.
    public init(_ value: String, label: String, systemImage: String? = nil, color: Color? = nil) {
        self.value = value
        self.label = label
        self.systemImage = systemImage
        self.color = color
    }
}

/// One property to adjust.
@_spi(Experimental) public struct MonarchAiFineTuneField: Identifiable, Hashable, Sendable {
    /// What the property is.
    public enum Kind: Hashable, Sendable {
        /// Typed, or dragged along its name.
        case number(range: ClosedRange<Double>? = nil, step: Double = 1, unit: String? = nil)
        /// Segments for up to four options, else a menu.
        case choice([MonarchAiFineTuneOption])
        /// A menu of swatches.
        case color([MonarchAiFineTuneOption])
        case toggle
        case text(prompt: String? = nil, maxLength: Int? = nil)
    }

    /// The key of the value.
    public let id: String
    /// The visible name.
    public let label: String
    /// How it is edited.
    public let kind: Kind

    /// A property.
    public init(id: String, label: String, kind: Kind) {
        self.id = id
        self.label = label
        self.kind = kind
    }
}

/// A group of properties.
@_spi(Experimental) public struct MonarchAiFineTuneSection: Identifiable, Hashable, Sendable {
    /// Which group this is.
    public let id: String
    /// The visible heading.
    public let title: String?
    /// The properties, in order.
    public let fields: [MonarchAiFineTuneField]

    /// A group.
    public init(id: String, title: String? = nil, fields: [MonarchAiFineTuneField]) {
        self.id = id
        self.title = title
        self.fields = fields
    }
}

/// Changes the assistant suggests.
@_spi(Experimental) public struct MonarchAiFineTuneProposal: Identifiable, Hashable, Sendable {
    /// Which suggestion this is.
    public let id: String
    /// One sentence on what it did.
    public let note: String?
    /// The new values, by field id.
    public let values: [String: MonarchAiFineTuneValue]

    /// A suggestion.
    public init(id: String, note: String? = nil, values: [String: MonarchAiFineTuneValue]) {
        self.id = id
        self.note = note
        self.values = values
    }
}

/// What the person did with suggested values.
@_spi(Experimental) public enum MonarchAiFineTuneDecision: String, Hashable, Sendable {
    case accepted, reverted, replaced
}

/// Replacements for the built-in strings of ``MonarchAiFineTune``. `nil` keeps the built-in string.
@_spi(Experimental) public struct MonarchAiFineTuneLabels: Sendable {
    /// Built in: "Adjust".
    public var title: String?
    /// Built in: "Undo".
    public var undo: String?
    /// Built in: "Reset".
    public var reset: String?
    /// Built in: "Accept all".
    public var acceptAll: String?
    /// Built in: "Go back".
    public var revertAll: String?
    /// Built in: "Ask for a change".
    public var ask: String?
    /// Built in: "Ask".
    public var send: String?
    /// Built in: "Working".
    public var working: String?

    /// Replacements for built-in strings. Pass only the ones to replace.
    public init(
        title: String? = nil,
        undo: String? = nil,
        reset: String? = nil,
        acceptAll: String? = nil,
        revertAll: String? = nil,
        ask: String? = nil,
        send: String? = nil,
        working: String? = nil
    ) {
        self.title = title
        self.undo = undo
        self.reset = reset
        self.acceptAll = acceptAll
        self.revertAll = revertAll
        self.ask = ask
        self.send = send
        self.working = working
    }
}

/// Built-in strings, from the `MonarchAiFineTune` strings table.
enum MonarchAiFineTuneStrings {
    private static let table = "MonarchAiFineTune"

    static func string(_ key: String) -> String {
        MonarchStrings.string("monarch.aiFineTune.\(key)", table: table)
    }

    static func string(_ key: String, _ argument: String) -> String {
        MonarchStrings.string("monarch.aiFineTune.\(key)", table: table, argument)
    }

    static func pair(_ key: String, _ label: String, _ value: String) -> String {
        MonarchStrings.string("monarch.aiFineTune.\(key)", table: table, label, value)
    }

    static func count(_ key: String, _ count: Int) -> String {
        MonarchStrings.string("monarch.aiFineTune.\(key).\(count == 1 ? "one" : "other")", table: table, count)
    }
}
