/// Replacements for the built-in strings of ``MonarchAiCredentialSetup``.
///
/// Every property is `nil` by default, which keeps the built-in string.
@_spi(Experimental) public struct MonarchAiCredentialSetupLabels: Sendable {
    /// The title of the card, from the service. Built in: "Connect Harbour Desk".
    public var title: (@Sendable (String) -> String)?
    /// The link to the service. Built in: "Open Harbour Desk".
    public var open: (@Sendable (String) -> String)?
    /// Built in: "Optional".
    public var optional: String?
    /// Built in: "Connect".
    public var connect: String?
    /// Built in: "Checking".
    public var verifying: String?
    /// Built in: "Cancel".
    public var cancel: String?
    /// Shown when it failed and there is no message. Built in: "Harbour Desk didn’t accept these keys."
    public var failed: (@Sendable (String) -> String)?
    /// Built in: "Connected".
    public var connected: String?
    /// Built in: "Saved".
    public var saved: String?
    /// Built in: "Replace keys".
    public var replace: String?
    /// Built in: "Disconnect".
    public var disconnect: String?

    /// Replacements for built-in strings. Pass only the ones to replace.
    public init(
        title: (@Sendable (String) -> String)? = nil,
        open: (@Sendable (String) -> String)? = nil,
        optional: String? = nil,
        connect: String? = nil,
        verifying: String? = nil,
        cancel: String? = nil,
        failed: (@Sendable (String) -> String)? = nil,
        connected: String? = nil,
        saved: String? = nil,
        replace: String? = nil,
        disconnect: String? = nil
    ) {
        self.title = title
        self.open = open
        self.optional = optional
        self.connect = connect
        self.verifying = verifying
        self.cancel = cancel
        self.failed = failed
        self.connected = connected
        self.saved = saved
        self.replace = replace
        self.disconnect = disconnect
    }
}

/// Built-in strings, from the `MonarchAiCredentialSetup` strings table.
enum MonarchAiCredentialSetupStrings {
    private static let table = "MonarchAiCredentialSetup"

    static func string(_ key: String) -> String {
        MonarchStrings.string("monarch.aiCredentialSetup.\(key)", table: table)
    }

    static func string(_ key: String, _ argument: String) -> String {
        MonarchStrings.string("monarch.aiCredentialSetup.\(key)", table: table, argument)
    }

    static func invalid(_ label: String, format: String?) -> String {
        let base = string("invalid", label)
        return format.map { "\(base) \($0)." } ?? base
    }

    static func place(_ label: String, _ place: String) -> String {
        MonarchStrings.string("monarch.aiCredentialSetup.where", table: table, label, place)
    }
}
