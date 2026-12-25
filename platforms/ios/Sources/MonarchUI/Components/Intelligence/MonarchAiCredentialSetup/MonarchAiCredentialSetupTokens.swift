import MonarchTokens
import SwiftUI

/// Component tokens and pure logic of ``MonarchAiCredentialSetup``.
enum MonarchAiCredentialSetupTokens {
    static let spacing: CGFloat = MonarchTokens.Space.space4
    static let tightSpacing: CGFloat = MonarchTokens.Space.space2
    static let showSymbol = "eye"
    static let hideSymbol = "eye.slash"
    static let serviceSymbol = "link"
    static let errorSymbol = "exclamationmark.triangle"
    static let connectedSymbol = "checkmark"

    /// The keys to connect with: trimmed, without the empty optional ones.
    static func values(_ entered: [String: String], fields: [MonarchAiCredentialField]) -> [String: String] {
        var result: [String: String] = [:]
        for field in fields {
            let value = (entered[field.id] ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
            if !value.isEmpty { result[field.id] = value }
        }
        return result
    }

    /// The fields that stop a connection: a required one that is empty, or a key in the wrong format.
    static func problems(_ entered: [String: String], fields: [MonarchAiCredentialField]) -> [String] {
        let values = values(entered, fields: fields)
        return fields.filter { field in
            guard let value = values[field.id] else { return !field.isOptional }
            return field.matches(value) == false
        }
        .map(\.id)
    }

    /// What one change of a field means. A jump of several characters is a paste, whose keys go where they belong.
    static func changed(
        _ id: String,
        to new: String,
        from entered: [String: String],
        fields: [MonarchAiCredentialField]
    ) -> (values: [String: String], moved: Set<String>) {
        var values = entered
        let old = entered[id] ?? ""
        values[id] = new
        guard new.count - old.count > 1 else { return (values, []) }
        let filled = Set(entered.filter { !$0.value.isEmpty && $0.key != id }.keys)
        let found = MonarchAiCredentialField.credentials(in: new, fields: fields, pastedInto: id, filled: filled)
        guard !found.isEmpty else { return (values, []) }
        values[id] = found[id] ?? old
        for (key, value) in found { values[key] = value }
        let single = found.count == 1 && found[id] != nil
        return (values, single ? [] : Set(found.keys.filter { $0 != id || found.count > 1 }))
    }
}
