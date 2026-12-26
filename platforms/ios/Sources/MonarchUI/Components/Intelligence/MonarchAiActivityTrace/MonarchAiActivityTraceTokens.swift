import Foundation
import MonarchTokens
import SwiftUI

/// Component tokens and pure logic of ``MonarchAiActivityTrace``.
enum MonarchAiActivityTraceTokens {
    /// Padding inside the trace.
    static let padding: CGFloat = MonarchTokens.Space.space3
    /// The gap between lines.
    static let lineSpacing: CGFloat = MonarchTokens.Space.space2
    /// The gap between the icon and the text of a line, and between the pieces of a line.
    static let itemSpacing: CGFloat = MonarchTokens.Space.space2
    /// The width of the border.
    static let borderWidth: CGFloat = MonarchTokens.Space.px
    /// The symbol of the summary once done, and of a reasoning line.
    static let assistantSymbol = "cpu"
    /// The symbol of a failed trace and of a failed line.
    static let failedSymbol = "xmark.circle"
    /// The symbol of the summary and of a line while it runs.
    static let runningSymbol = "arrow.triangle.2.circlepath"
    /// The fill.
    static var fill: MonarchColorRole { \.bgSubtle }
    /// The border.
    static var border: MonarchColorRole { \.borderSubtle }
    /// The counts, the durations, the details and the state of a running line.
    static var secondaryText: MonarchColorRole { \.textMuted }
    /// The failures.
    static var failedText: MonarchColorRole { \.dangerStrong }
    /// The lines a file edit added.
    static var addedText: MonarchColorRole { \.successStrong }
    /// The lines a file edit removed.
    static var removedText: MonarchColorRole { \.dangerStrong }

    // MARK: Lines

    /// The symbol of a kind of work.
    static func symbol(_ kind: MonarchAiActivityItem.Kind) -> String {
        switch kind {
        case .reasoning: assistantSymbol
        case .step: "checkmark"
        case .search: "magnifyingglass"
        case .edit: "pencil"
        case .tool: "wrench"
        }
    }

    /// The symbol of a line: its state while it runs or after it failed, else its kind.
    static func symbol(_ item: MonarchAiActivityItem) -> String {
        switch item.state {
        case .running: runningSymbol
        case .failed: failedSymbol
        case .done: symbol(item.kind)
        }
    }

    /// The colour of a line's symbol.
    static func symbolColor(_ item: MonarchAiActivityItem) -> MonarchColorRole {
        switch item.state {
        case .failed: return \.dangerStrong
        case .running: return \.textMuted
        case .done:
            if case .reasoning = item.kind { return \.aiStrong }
            return \.textMuted
        }
    }

    /// One line in plain words, without its state.
    static func lineText(
        _ item: MonarchAiActivityItem,
        toolLabels: [String: String],
        labels: MonarchAiActivityTraceLabels
    ) -> String {
        let isLive = item.state == .running
        switch item.kind {
        case .reasoning(_, let isRedacted):
            if isRedacted { return labels.reasoningHidden ?? MonarchAiActivityTraceStrings.reasoningHidden }
            return isLive
                ? labels.thinking ?? MonarchAiActivityTraceStrings.thinking
                : labels.thought ?? MonarchAiActivityTraceStrings.thought
        case .step(let label, _):
            return label
        case .search(let query, _):
            return isLive
                ? labels.searching?(query) ?? MonarchAiActivityTraceStrings.searching(query)
                : labels.searched?(query) ?? MonarchAiActivityTraceStrings.searched(query)
        case .edit(let edit):
            let verb = labels.fileAction?(edit.action) ?? MonarchAiToolCallStrings.fileAction(edit.action)
            // The name is isolated, so a right-to-left file name does not reorder the verb.
            return MonarchAiActivityTraceStrings.edit(
                verb,
                "\u{2068}\(MonarchAiToolCallTokens.fileBaseName(edit.path))\u{2069}"
            )
        case .tool(let name, let label):
            if let label, !label.isEmpty { return label }
            return MonarchAiToolCallTokens.toolLabel(name, toolLabels: toolLabels)
        }
    }

    /// The second line of a reasoning line (its text, unless redacted) or of a step (its detail).
    static func detail(_ item: MonarchAiActivityItem) -> String? {
        switch item.kind {
        case .reasoning(let text, let isRedacted): return isRedacted || text.isEmpty ? nil : text
        case .step(_, let detail): return detail.flatMap { $0.isEmpty ? nil : $0 }
        case .search, .edit, .tool: return nil
        }
    }

    /// How many sources a search found: "8 sources". `nil` for other lines and without a count.
    static func sources(_ item: MonarchAiActivityItem, locale: Locale, labels: MonarchAiActivityTraceLabels) -> String?
    {
        guard case .search(_, let count?) = item.kind else { return nil }
        return labels.sources?(count)
            ?? MonarchAiActivityTraceStrings.sources(count, count.formatted(.number.locale(locale)))
    }

    /// The name of a state.
    static func stateName(_ state: MonarchAiActivityState, labels: MonarchAiActivityTraceLabels) -> String {
        labels.state?(state) ?? MonarchAiActivityTraceStrings.state(state)
    }

    /// A duration in milliseconds as text: "42s", "1m 5s". At least one second.
    static func durationText(_ ms: Int, locale: Locale, labels: MonarchAiActivityTraceLabels) -> String {
        let seconds = MonarchAiReasoningTokens.seconds(ms: ms)
        return labels.duration?(seconds)
            ?? MonarchAiThinkingIndicatorTokens.elapsedText(seconds: seconds, locale: locale)
    }

    /// The duration of a line as shown: once it no longer runs.
    static func duration(_ item: MonarchAiActivityItem, locale: Locale, labels: MonarchAiActivityTraceLabels) -> String?
    {
        guard item.state != .running, let ms = item.durationMs else { return nil }
        return durationText(ms, locale: locale, labels: labels)
    }

    /// What VoiceOver reads for a line: the text, the sources, the lines added and removed, the state,
    /// the duration, then the detail.
    static func lineLabel(
        _ item: MonarchAiActivityItem,
        toolLabels: [String: String],
        locale: Locale,
        labels: MonarchAiActivityTraceLabels
    ) -> String {
        var pieces = [lineText(item, toolLabels: toolLabels, labels: labels)]
        if let sources = sources(item, locale: locale, labels: labels) { pieces.append(sources) }
        if case .edit(let edit) = item.kind {
            if let additions = edit.additions {
                pieces.append(
                    labels.linesAdded?(additions)
                        ?? MonarchAiToolCallStrings.linesAdded(additions, additions.formatted(.number.locale(locale)))
                )
            }
            if let deletions = edit.deletions {
                pieces.append(
                    labels.linesRemoved?(deletions)
                        ?? MonarchAiToolCallStrings.linesRemoved(deletions, deletions.formatted(.number.locale(locale)))
                )
            }
        }
        pieces.append(stateName(item.state, labels: labels))
        if let duration = duration(item, locale: locale, labels: labels) { pieces.append(duration) }
        if let detail = detail(item) { pieces.append(detail) }
        return pieces.joined(separator: ", ")
    }

    // MARK: Summary

    /// Whether any line still runs.
    static func isWorking(_ items: [MonarchAiActivityItem]) -> Bool {
        items.contains { $0.state == .running }
    }

    /// How many lines failed.
    static func failedCount(_ items: [MonarchAiActivityItem]) -> Int {
        items.filter { $0.state == .failed }.count
    }

    /// The total time: the given one, else the sum of the lines that have one, else `nil`.
    static func totalMs(_ items: [MonarchAiActivityItem], durationMs: Int?) -> Int? {
        if let durationMs { return durationMs }
        let known = items.compactMap(\.durationMs)
        return known.isEmpty ? nil : known.reduce(0, +)
    }

    /// The summary once done: "Worked for 42s", or "Worked" without a duration.
    static func doneText(
        _ items: [MonarchAiActivityItem],
        durationMs: Int?,
        locale: Locale,
        labels: MonarchAiActivityTraceLabels
    ) -> String {
        guard let total = totalMs(items, durationMs: durationMs) else {
            return labels.worked ?? MonarchAiActivityTraceStrings.worked
        }
        let duration = durationText(total, locale: locale, labels: labels)
        return labels.workedFor?(duration) ?? MonarchAiActivityTraceStrings.workedFor(duration)
    }

    /// The one line of the closed trace: the current line while it works ("Searching for “Q3 report”…"),
    /// then "Worked for 42s".
    static func summary(
        _ items: [MonarchAiActivityItem],
        durationMs: Int?,
        toolLabels: [String: String],
        locale: Locale,
        labels: MonarchAiActivityTraceLabels
    ) -> String {
        guard isWorking(items) else { return doneText(items, durationMs: durationMs, locale: locale, labels: labels) }
        guard let current = items.last(where: { $0.state == .running }) else {
            return labels.working ?? MonarchAiActivityTraceStrings.working
        }
        return MonarchAiActivityTraceStrings.current(lineText(current, toolLabels: toolLabels, labels: labels))
    }

    /// "1 failed" once the work ended with failures, else `nil`.
    static func failedText(_ items: [MonarchAiActivityItem], labels: MonarchAiActivityTraceLabels) -> String? {
        let count = failedCount(items)
        guard count > 0, !isWorking(items) else { return nil }
        return labels.failedCount?(count) ?? MonarchAiActivityTraceStrings.failedCount(count)
    }

    /// The symbol of the summary: running, failed, or the assistant.
    static func summarySymbol(_ items: [MonarchAiActivityItem]) -> String {
        if isWorking(items) { return runningSymbol }
        return failedCount(items) > 0 ? failedSymbol : assistantSymbol
    }

    /// The colour of the summary's symbol.
    static func summaryColor(_ items: [MonarchAiActivityItem]) -> MonarchColorRole {
        if isWorking(items) { return \.textMuted }
        return failedCount(items) > 0 ? \.dangerStrong : \.aiStrong
    }

    /// What VoiceOver reads for the summary row: "Assistant activity:", the summary and the failures.
    static func summaryLabel(summary: String, failed: String?, labels: MonarchAiActivityTraceLabels) -> String {
        let prefix = labels.prefix ?? MonarchAiActivityTraceStrings.prefix
        let spoken = [summary, failed].compactMap { $0 }.joined(separator: ", ")
        return prefix.isEmpty ? spoken : "\(prefix) \(spoken)"
    }

    /// What is announced when the work ends: the outcome, once. `nil` for any other change.
    static func announcement(
        wasWorking: Bool,
        items: [MonarchAiActivityItem],
        durationMs: Int?,
        locale: Locale,
        labels: MonarchAiActivityTraceLabels
    ) -> String? {
        guard wasWorking, !isWorking(items) else { return nil }
        let done = doneText(items, durationMs: durationMs, locale: locale, labels: labels)
        return [done, failedText(items, labels: labels)].compactMap { $0 }.joined(separator: ", ")
    }

    // MARK: From a message

    /// The state of a tool call as a line.
    static func state(of call: MonarchAiToolCallPart) -> MonarchAiActivityState {
        if call.state == .failed { return .failed }
        return call.state == .running || call.state == .awaitingResult ? .running : .done
    }

    /// The milliseconds between two ISO 8601 times, or `nil` when either is missing or the end is first.
    static func durationMs(from start: String?, to end: String?) -> Int? {
        guard let start = MonarchAiToolCallTokens.date(start), let end = MonarchAiToolCallTokens.date(end) else {
            return nil
        }
        let seconds = end.timeIntervalSince(start)
        return seconds >= 0 ? Int((seconds * 1000).rounded()) : nil
    }
}
