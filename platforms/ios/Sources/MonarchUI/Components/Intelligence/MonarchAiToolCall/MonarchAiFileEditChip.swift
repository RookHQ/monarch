import SwiftUI

/// A one-line chip for a file the assistant changed: "Edited plan.md +12 −3".
///
/// ```swift
/// MonarchAiFileEditChip("docs/plan.md", additions: 12, deletions: 3)
/// ```
///
/// For an edit that is a tool call, use ``MonarchAiToolCall`` with the
/// `chip` variant and `fileEdit` instead, so its state follows the call.
///
/// Accessibility: one element read as the verb and the file name, "12 lines
/// added", "3 lines removed" and, unless it is done, the state. The pencil
/// and the state symbol are decorative. It announces nothing by default.
public struct MonarchAiFileEditChip: View {
    private let edit: MonarchAiToolFileEdit
    private let state: MonarchAiToolCallState
    private let announcesChanges: Bool
    private let labels: MonarchAiToolCallLabels

    /// A file-edit chip.
    ///
    /// - Parameters:
    ///   - path: The file's path or name. The last segment is shown.
    ///   - action: What happened to the file.
    ///   - additions: The lines added, shown as `+12`.
    ///   - deletions: The lines removed, shown as `−3`.
    ///   - state: How the edit is going.
    ///   - announcesChanges: Whether a change of state is announced to VoiceOver.
    ///   - labels: Replacements for the built-in strings.
    public init(
        _ path: String,
        action: MonarchAiToolFileAction = .edited,
        additions: Int? = nil,
        deletions: Int? = nil,
        state: MonarchAiToolCallState = .succeeded,
        announcesChanges: Bool = false,
        labels: MonarchAiToolCallLabels = MonarchAiToolCallLabels()
    ) {
        self.edit = MonarchAiToolFileEdit(path: path, action: action, additions: additions, deletions: deletions)
        self.state = state
        self.announcesChanges = announcesChanges
        self.labels = labels
    }

    /// The content of the view.
    public var body: some View {
        MonarchAiToolCall(
            MonarchAiToolCallPart(id: edit.path, name: MonarchAiToolCallTokens.fileEditToolName, state: state),
            variant: .chip,
            fileEdit: edit,
            announcesChanges: announcesChanges,
            labels: labels
        )
    }
}

#if DEBUG
    #Preview("MonarchAiFileEditChip") {
        MonarchPreviewMatrix {
            VStack(alignment: .leading) {
                MonarchAiFileEditChip("docs/plan.md", additions: 12, deletions: 3)
                MonarchAiFileEditChip("notes/old.md", action: .deleted)
                MonarchAiFileEditChip("src/report.swift", action: .created, additions: 40, state: .running)
            }
        }
    }
#endif
