/// What a tool call did to a file.
public enum MonarchAiToolFileAction: String, Sendable, Hashable, CaseIterable {
    /// The file is new.
    case created
    /// The file changed.
    case edited
    /// The file is gone.
    case deleted
    /// The file has another name.
    case renamed
}
