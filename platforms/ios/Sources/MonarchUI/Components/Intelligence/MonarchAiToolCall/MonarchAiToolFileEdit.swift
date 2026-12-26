/// A file a tool call changed, for the file-edit form of ``MonarchAiToolCall``
/// and for ``MonarchAiFileEditChip``.
public struct MonarchAiToolFileEdit: Sendable, Hashable {
    /// The file's path or name. The last segment is shown.
    public var path: String
    /// What happened to the file.
    public var action: MonarchAiToolFileAction
    /// The lines added, shown as `+12`.
    public var additions: Int?
    /// The lines removed, shown as `−3`.
    public var deletions: Int?

    /// A file edit.
    ///
    /// - Parameters:
    ///   - path: The file's path or name.
    ///   - action: What happened to the file.
    ///   - additions: The lines added.
    ///   - deletions: The lines removed.
    public init(
        path: String,
        action: MonarchAiToolFileAction = .edited,
        additions: Int? = nil,
        deletions: Int? = nil
    ) {
        self.path = path
        self.action = action
        self.additions = additions
        self.deletions = deletions
    }
}
