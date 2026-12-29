import Foundation

/// One key a service needs.
@_spi(Experimental) public struct MonarchAiCredentialField: Identifiable, Hashable, Sendable {
    /// Where to find the key in the service.
    public struct Place: Hashable, Sendable {
        /// The name of the page.
        public let label: String
        /// Its address.
        public let url: URL

        /// A place.
        public init(label: String, url: URL) {
            self.label = label
            self.url = url
        }
    }

    /// The key of the value.
    public let id: String
    /// What the service calls it, such as "Signing key".
    public let label: String
    /// A regular expression a complete key matches, such as `demo-bot-[a-z-]{6,}`. It is used to recognise a
    /// pasted key and to check its format; without it the key is never moved or checked.
    public let pattern: String?
    /// The format in plain words, such as "Starts with demo-bot-".
    public let format: String?
    /// Where the key is found.
    public let place: Place?
    /// Whether the service works without it.
    public let isOptional: Bool

    /// A key.
    public init(
        id: String,
        label: String,
        pattern: String? = nil,
        format: String? = nil,
        place: Place? = nil,
        isOptional: Bool = false
    ) {
        self.id = id
        self.label = label
        self.pattern = pattern
        self.format = format
        self.place = place
        self.isOptional = isOptional
    }

    /// Whether the whole text looks like this key, or nil when there is no pattern to check.
    public func matches(_ text: String) -> Bool? {
        guard let pattern, let expression = try? NSRegularExpression(pattern: pattern) else { return nil }
        let whole = NSRange(text.startIndex..., in: text)
        return expression.firstMatch(in: text, range: whole)?.range == whole
    }

    /// Finds keys in pasted text by what they look like: one key, several on lines of their own, `NAME=value`
    /// lines or JSON, in any order. Returns the text for each field it recognised. When a key fits more than one
    /// field, a name beside it decides, then the field pasted into, then the first one free.
    public static func credentials(
        in text: String,
        fields: [MonarchAiCredentialField],
        pastedInto: String? = nil,
        filled: Set<String> = []
    ) -> [String: String] {
        var found: [String: String] = [:]
        func plain(_ text: String) -> String {
            text.lowercased().filter { $0.isLetter || $0.isNumber }
        }
        func unquote(_ text: Substring) -> String {
            text.trimmingCharacters(in: CharacterSet(charactersIn: "\"'`"))
        }
        func place(_ value: String, _ name: String) -> Bool {
            let fits = fields.filter { found[$0.id] == nil && $0.matches(value) == true }
            let named = plain(name)
            let field =
                (named.isEmpty
                    ? nil
                    : fits.first { field in
                        [field.id, field.label].contains { !plain($0).isEmpty && named.contains(plain($0)) }
                    })
                ?? fits.first { $0.id == pastedInto }
                ?? fits.first { !filled.contains($0.id) }
                ?? fits.first
            guard let field else { return false }
            found[field.id] = value
            return true
        }

        let whole = text.trimmingCharacters(in: .whitespacesAndNewlines)
        if whole.isEmpty || place(whole, "") { return found }
        var before = ""
        for piece in whole.split(whereSeparator: { $0.isWhitespace || ",;{}".contains($0) }) {
            let value = unquote(piece)
            if value.isEmpty { continue }
            if place(value, before) {
                before = ""
                continue
            }
            if let at = value.firstIndex(where: { $0 == ":" || $0 == "=" }), at != value.startIndex,
                place(unquote(value[value.index(after: at)...]), String(value[..<at]))
            {
                before = ""
            } else {
                // Words that are no key may be the name of the next one: "Signing secret: …".
                before += value
            }
        }
        return found
    }
}

/// Where a connection stands.
@_spi(Experimental) public enum MonarchAiCredentialSetupState: String, Hashable, Sendable, CaseIterable {
    case idle, verifying, failed, connected
}
