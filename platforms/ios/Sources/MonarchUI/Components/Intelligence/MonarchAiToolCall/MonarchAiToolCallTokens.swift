import Foundation
import MonarchTokens
import SwiftUI

/// Component tokens and pure logic of ``MonarchAiToolCall``.
enum MonarchAiToolCallTokens {
    /// Padding inside the box of the details.
    static let padding: CGFloat = MonarchTokens.Space.space3
    /// The gap between the parts of the call and of the details.
    static let spacing: CGFloat = MonarchTokens.Space.space2
    /// The gap between the icon, the title and the state.
    static let headerSpacing: CGFloat = MonarchTokens.Space.space2
    /// The width of a border.
    static let borderWidth: CGFloat = MonarchTokens.Space.px
    /// The default tool symbol.
    static let toolSymbol = "wrench"
    /// The symbol of a call that changed a file.
    static let fileEditSymbol = "pencil"
    /// The tool name of a file-edit chip that stands for no tool call.
    static let fileEditToolName = "edit_file"
    /// Padding inside a chip, across.
    static let chipPaddingHorizontal: CGFloat = MonarchTokens.Space.space2
    /// Padding inside a chip, down.
    static let chipPaddingVertical: CGFloat = MonarchTokens.Space.space1
    /// The lines a file edit added.
    static var addedText: MonarchColorRole { \.successStrong }
    /// The lines a file edit removed.
    static var removedText: MonarchColorRole { \.dangerStrong }
    /// The symbol before the error line.
    static let errorSymbol = "exclamationmark.octagon"
    /// The fill of a chip.
    static var fill: MonarchColorRole { \.bgSubtle }
    /// The border of a chip.
    static var border: MonarchColorRole { \.borderSubtle }
    /// The border of the box of the details.
    static var detailsBorder: MonarchColorRole { \.borderDefault }
    /// The tool icon.
    static var toolIcon: MonarchColorRole { \.aiTool }
    /// The error text and icon.
    static var errorText: MonarchColorRole { \.dangerStrong }
    /// Secondary text: the duration, the tool line, the empty and truncation notes.
    static var secondaryText: MonarchColorRole { \.textMuted }

    // MARK: State

    /// The tone and symbol of a state, so it is never told by colour alone.
    static func stateLook(_ state: MonarchAiToolCallState) -> (tone: MonarchTone, symbol: String) {
        switch state {
        case .pendingApproval: (.warning, "exclamationmark.triangle")
        case .awaitingResult: (.neutral, "clock")
        case .running: (.info, "arrow.triangle.2.circlepath")
        case .succeeded: (.success, "checkmark")
        case .failed: (.danger, "xmark.octagon")
        case .denied: (.neutral, "xmark.circle")
        case .cancelled: (.neutral, "minus.circle")
        }
    }

    /// The name of a state.
    static func stateName(_ state: MonarchAiToolCallState, labels: MonarchAiToolCallLabels) -> String {
        labels.state?(state) ?? MonarchAiToolCallStrings.state(state)
    }

    /// The clock symbol of a call whose approval ended without a decision.
    static let approvalEndedSymbol = "clock"

    /// How the approval of a call ended without a decision, once the call no longer waits. `nil` otherwise.
    static func approvalEnded(_ part: MonarchAiToolCallPart) -> MonarchAiToolApprovalOutcome? {
        part.state == .pendingApproval ? nil : part.approvalOutcome
    }

    /// The tone and symbol of a call: a clock when its approval ended without a decision, else its state's.
    static func stateLook(_ part: MonarchAiToolCallPart) -> (tone: MonarchTone, symbol: String) {
        approvalEnded(part) == nil ? stateLook(part.state) : (.neutral, approvalEndedSymbol)
    }

    /// The state of a call in words: "Approval expired" for an approval nobody decided, instead of a
    /// bare "Cancelled"; else the name of its state.
    static func stateName(_ part: MonarchAiToolCallPart, labels: MonarchAiToolCallLabels) -> String {
        guard let ended = approvalEnded(part) else { return stateName(part.state, labels: labels) }
        return labels.approvalOutcome?(ended) ?? MonarchAiToolCallStrings.approvalOutcome(ended)
    }

    // MARK: Names

    /// A tool name as words: `search_documents`, `searchDocuments` and
    /// `search-documents` all become "Search documents".
    static func humanizedName(_ name: String) -> String {
        var spaced = ""
        var previous: Character?
        for character in name {
            if let previous, character.isUppercase, previous.isLowercase || previous.isNumber {
                spaced.append(" ")
            }
            spaced.append("_-.:/".contains(character) ? " " : character)
            previous = character
        }
        let words = spaced.split(separator: " ").joined(separator: " ").lowercased()
        guard let first = words.first else { return name }
        return first.uppercased() + words.dropFirst()
    }

    /// The display name of a tool: its entry in `toolLabels`, else the humanized name.
    static func toolLabel(_ name: String, toolLabels: [String: String]) -> String {
        toolLabels[name] ?? humanizedName(name)
    }

    /// The summary row's title: `summary`, then `describeTool`, then the file edit ("Edited plan.md"),
    /// then the tool's label.
    static func title(summary: String?, described: String?, fileEdit: String? = nil, label: String) -> String {
        [summary, described, fileEdit].compactMap { $0 }.first { !$0.isEmpty } ?? label
    }

    // MARK: File edits

    /// The symbol before the title: a pencil for a file edit, else the wrench.
    static func leadingSymbol(isFileEdit: Bool) -> String {
        isFileEdit ? fileEditSymbol : toolSymbol
    }

    /// The last segment of a path: `docs/plan.md` gives `plan.md`.
    static func fileBaseName(_ path: String) -> String {
        var trimmed = Substring(path)
        while let last = trimmed.last, last == "/" || last == "\\" { trimmed = trimmed.dropLast() }
        guard let separator = trimmed.lastIndex(where: { $0 == "/" || $0 == "\\" }) else { return String(trimmed) }
        return String(trimmed[trimmed.index(after: separator)...])
    }

    /// The verb before a file name.
    static func fileAction(_ action: MonarchAiToolFileAction, labels: MonarchAiToolCallLabels) -> String {
        labels.fileAction?(action) ?? MonarchAiToolCallStrings.fileAction(action)
    }

    /// The title of a file edit: "Edited plan.md". The name is isolated, so a right-to-left file name
    /// does not reorder the verb.
    static func fileEditTitle(_ edit: MonarchAiToolFileEdit, labels: MonarchAiToolCallLabels) -> String {
        MonarchAiToolCallStrings.fileEditTitle(
            fileAction(edit.action, labels: labels),
            "\u{2068}\(fileBaseName(edit.path))\u{2069}"
        )
    }

    /// The lines added as shown: "+12".
    static func additionsText(_ count: Int, locale: Locale) -> String {
        "+\(count.formatted(.number.locale(locale)))"
    }

    /// The lines removed as shown, with a real minus sign: "−3".
    static func deletionsText(_ count: Int, locale: Locale) -> String {
        "\u{2212}\(count.formatted(.number.locale(locale)))"
    }

    /// The lines of a file edit as VoiceOver reads them: "12 lines added", "3 lines removed".
    static func spokenLines(
        _ edit: MonarchAiToolFileEdit,
        locale: Locale,
        labels: MonarchAiToolCallLabels
    ) -> [String] {
        var lines: [String] = []
        if let additions = edit.additions {
            lines.append(
                labels.linesAdded?(additions)
                    ?? MonarchAiToolCallStrings.linesAdded(additions, additions.formatted(.number.locale(locale)))
            )
        }
        if let deletions = edit.deletions {
            lines.append(
                labels.linesRemoved?(deletions)
                    ?? MonarchAiToolCallStrings.linesRemoved(deletions, deletions.formatted(.number.locale(locale)))
            )
        }
        return lines
    }

    /// Whether a chip shows its state as the symbol only: a finished call whose approval did not end oddly.
    static func isQuiet(_ part: MonarchAiToolCallPart) -> Bool {
        part.state == .succeeded && part.approvalOutcome == nil
    }

    // MARK: Group

    /// Where a group of tool calls stands as a whole.
    enum GroupState: Hashable { case running, waiting, failed, done }

    /// The state of a run of tool calls as a whole.
    static func groupState(_ parts: [MonarchAiToolCallPart]) -> GroupState {
        if parts.contains(where: { $0.state == .pendingApproval }) { return .waiting }
        if parts.contains(where: { $0.state == .running || $0.state == .awaitingResult }) { return .running }
        if parts.contains(where: { $0.state == .failed }) { return .failed }
        return .done
    }

    /// The tone and symbol of a group's state.
    static func groupLook(_ state: GroupState) -> (tone: MonarchTone, symbol: String) {
        switch state {
        case .running: (.info, "arrow.triangle.2.circlepath")
        case .waiting: (.warning, "exclamationmark.triangle")
        case .failed: (.danger, "xmark.circle")
        case .done: (.success, "checkmark")
        }
    }

    /// How many calls of a group failed.
    static func failedCount(_ parts: [MonarchAiToolCallPart]) -> Int {
        parts.filter { $0.state == .failed }.count
    }

    /// The total time of the calls that have a duration, in seconds.
    static func totalDuration(_ parts: [MonarchAiToolCallPart]) -> TimeInterval {
        parts.reduce(0) { $0 + (duration($1) ?? 0) }
    }

    /// The summary of a group: "Waiting for you", "Running step 2 of 4: Search documents" or "Ran 4 steps".
    static func groupSummary(
        _ parts: [MonarchAiToolCallPart],
        toolLabels: [String: String],
        labels: MonarchAiToolCallGroupLabels
    ) -> String {
        let state = groupState(parts)
        if state == .waiting { return labels.waiting ?? MonarchAiToolCallStrings.groupWaiting }
        if state == .running,
            let current = parts.firstIndex(where: { $0.state == .running || $0.state == .awaitingResult })
        {
            let name = toolLabel(parts[current].name, toolLabels: toolLabels)
            return labels.running?(current + 1, parts.count, name)
                ?? MonarchAiToolCallStrings.groupRunning(current + 1, parts.count, name)
        }
        return groupRan(parts.count, labels: labels)
    }

    /// "Ran 4 steps".
    static func groupRan(_ count: Int, labels: MonarchAiToolCallGroupLabels) -> String {
        labels.ran?(count) ?? MonarchAiToolCallStrings.groupRan(count)
    }

    /// "1 failed", or `nil` when nothing failed.
    static func groupFailed(_ count: Int, labels: MonarchAiToolCallGroupLabels) -> String? {
        guard count > 0 else { return nil }
        return labels.failed?(count) ?? MonarchAiToolCallStrings.groupFailed(count)
    }

    /// What is announced when a group stops running: the outcome, once. `nil` for any other change.
    static func groupAnnouncement(
        from old: GroupState,
        to new: GroupState,
        parts: [MonarchAiToolCallPart],
        labels: MonarchAiToolCallGroupLabels
    ) -> String? {
        guard old == .running else { return nil }
        switch new {
        case .done: return groupRan(parts.count, labels: labels)
        case .failed:
            return [groupRan(parts.count, labels: labels), groupFailed(failedCount(parts), labels: labels)]
                .compactMap { $0 }
                .joined(separator: ", ")
        case .running, .waiting: return nil
        }
    }

    /// The total time of a group as shown: hidden while it runs and when no call has a duration.
    static func groupDuration(
        _ parts: [MonarchAiToolCallPart],
        locale: Locale,
        labels: MonarchAiToolCallGroupLabels,
        callLabels: MonarchAiToolCallLabels
    ) -> String? {
        let total = totalDuration(parts)
        guard total > 0, groupState(parts) != .running else { return nil }
        if let format = labels.formatDuration { return format(total) }
        return durationText(total, locale: locale, labels: callLabels)
    }

    /// What VoiceOver reads for a group's summary row: the summary, the failures and the total time.
    static func groupLabel(summary: String, failed: String?, duration: String?) -> String {
        [summary, failed, duration].compactMap { $0 }.joined(separator: ", ")
    }

    // MARK: Values

    /// A value as display text. Objects and arrays are pretty JSON; a string
    /// that holds JSON is re-indented; any other string is shown as it is.
    static func formatted(_ value: MonarchAiJSON) -> (text: String, isJSON: Bool) {
        switch value {
        case .string(let text):
            let trimmed = text.trimmingCharacters(in: .whitespacesAndNewlines)
            if let first = trimmed.first, first == "{" || first == "[",
                let data = trimmed.data(using: .utf8),
                (try? JSONDecoder().decode(MonarchAiJSON.self, from: data)) != nil,
                let pretty = reindented(trimmed)
            {
                // Re-indented from the text itself, so the keys keep the order they were written in.
                return (pretty, true)
            }
            return (text, false)
        default:
            if let pretty = prettyJSON(value) { return (pretty, true) }
            return ("", false)
        }
    }

    /// Valid JSON text re-indented with two spaces, keeping key order and writing `"key": value`.
    static func reindented(_ json: String) -> String? {
        var output = ""
        var depth = 0
        var inString = false
        var escaped = false
        var characters = Array(json)
        func newline() { output += "\n" + String(repeating: "  ", count: depth) }
        var index = 0
        while index < characters.count {
            let character = characters[index]
            if inString {
                output.append(character)
                if escaped {
                    escaped = false
                } else if character == "\\" {
                    escaped = true
                } else if character == "\"" {
                    inString = false
                }
            } else if character == "\"" {
                inString = true
                output.append(character)
            } else if character == "{" || character == "[" {
                var next = index + 1
                while next < characters.count, characters[next].isWhitespace { next += 1 }
                let close: Character = character == "{" ? "}" : "]"
                output.append(character)
                if next < characters.count, characters[next] == close {
                    output.append(close)
                    index = next
                } else {
                    depth += 1
                    newline()
                }
            } else if character == "}" || character == "]" {
                depth -= 1
                newline()
                output.append(character)
            } else if character == "," {
                output.append(character)
                newline()
            } else if character == ":" {
                output += ": "
            } else if !character.isWhitespace {
                output.append(character)
            }
            index += 1
        }
        characters.removeAll()
        return depth == 0 && !inString ? output : nil
    }

    private static func prettyJSON(_ value: MonarchAiJSON) -> String? {
        let encoder = JSONEncoder()
        encoder.outputFormatting = [.prettyPrinted, .sortedKeys, .withoutEscapingSlashes]
        guard let data = try? encoder.encode(value), let text = String(data: data, encoding: .utf8) else { return nil }
        // `"key": value`, not the encoder's `"key" : value`, as the web writes it.
        return reindented(text) ?? text
    }

    /// Display text cut to `max` characters, at a line end when one is near
    /// the cut. `max` of 0 or less keeps everything.
    static func truncated(_ text: String, max: Int) -> (text: String, isTruncated: Bool) {
        guard max > 0, text.count > max else { return (text, false) }
        let head = text.prefix(max)
        if let newline = head.lastIndex(of: "\n") {
            let length = head.distance(from: head.startIndex, to: newline)
            if Double(length) > Double(max) * 0.8 {
                return (String(head[..<newline]), true)
            }
        }
        return (String(head), true)
    }

    /// The input to show: the raw streamed text while the parsed input is
    /// still empty, else the parsed input, else nothing.
    static func inputValue(_ part: MonarchAiToolCallPart) -> MonarchAiJSON? {
        let isEmptyInput: Bool
        switch part.input {
        case .null: isEmptyInput = true
        case .object(let members): isEmptyInput = members.isEmpty
        default: isEmptyInput = false
        }
        if let text = part.inputText, !text.isEmpty, isEmptyInput { return .string(text) }
        if case .null = part.input { return nil }
        return part.input
    }

    // MARK: Duration

    /// The seconds between `startedAt` and `endedAt`, or `nil` while either is
    /// missing or unreadable, or the end is before the start.
    static func duration(_ part: MonarchAiToolCallPart) -> TimeInterval? {
        guard let start = date(part.startedAt), let end = date(part.endedAt) else { return nil }
        let seconds = end.timeIntervalSince(start)
        return seconds >= 0 ? seconds : nil
    }

    /// An ISO 8601 time, with or without fractions of a second.
    static func date(_ text: String?) -> Date? {
        guard let text, !text.isEmpty else { return nil }
        let formatter = ISO8601DateFormatter()
        formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        if let date = formatter.date(from: text) { return date }
        formatter.formatOptions = [.withInternetDateTime]
        return formatter.date(from: text)
    }

    /// How long the call took: "0.4s" under a second (at least 0.1s), "12s"
    /// under a minute, then "2m 05s".
    static func durationText(_ seconds: TimeInterval, locale: Locale, labels: MonarchAiToolCallLabels) -> String {
        if let format = labels.formatDuration { return format(seconds) }
        if seconds < 1 {
            let value = max(seconds, 0.1)
            return MonarchAiToolCallStrings.seconds(
                value.formatted(.number.precision(.fractionLength(1)).locale(locale))
            )
        }
        let whole = Int(seconds.rounded())
        if whole < 60 {
            return MonarchAiToolCallStrings.seconds(whole.formatted(.number.locale(locale)))
        }
        return MonarchAiToolCallStrings.minutesSeconds(
            (whole / 60).formatted(.number.locale(locale)),
            (whole % 60).formatted(.number.precision(.integerLength(2)).locale(locale))
        )
    }

    // MARK: Accessibility

    /// What VoiceOver reads for the summary row: the title, the lines of a file edit, the state and the duration.
    static func rowLabel(title: String, lines: [String] = [], state: String?, duration: String?) -> String {
        ([title] + lines + [state, duration].compactMap { $0 }).joined(separator: ", ")
    }

    /// The announcement for a state change.
    static func announcement(label: String, state: String, labels: MonarchAiToolCallLabels) -> String {
        labels.stateChanged?(label, state) ?? MonarchAiToolCallStrings.stateChanged(label, state)
    }

    /// The note under a truncated value.
    static func truncatedNote(shown: Int, total: Int, locale: Locale, labels: MonarchAiToolCallLabels) -> String {
        labels.truncated?(shown, total)
            ?? MonarchAiToolCallStrings.truncated(
                shown.formatted(.number.locale(locale)),
                total.formatted(.number.locale(locale))
            )
    }
}
