import Foundation
import MonarchTokens
import SwiftUI

/// Component tokens and pure logic of ``MonarchAiToolApproval``.
enum MonarchAiToolApprovalTokens {
    /// The gap between the parts of the card.
    static let spacing: CGFloat = MonarchTokens.Space.space3
    /// The gap inside a group, such as a key and its value.
    static let tightSpacing: CGFloat = MonarchTokens.Space.space1
    /// The gap between buttons.
    static let buttonSpacing: CGFloat = MonarchTokens.Space.space2
    /// The size of every button.
    static let buttonSize: MonarchButtonSize = .sm
    /// The warning symbol of the header and the consequence line.
    static let warningSymbol = "exclamationmark.triangle"
    /// The icon of a request: a question for a small risk, a warning otherwise.
    static func riskSymbol(_ risk: MonarchAiToolCallRisk) -> String {
        risk == .low ? "questionmark.circle" : warningSymbol
    }
    /// Whether nobody's answer reached the assistant, so asking again is the way on.
    static func isUnanswered(_ outcome: Outcome) -> Bool {
        outcome == .expired || outcome == .timedOut || outcome == .failed
    }
    /// The risk when neither the card nor the call names one.
    static let defaultRisk: MonarchAiToolCallRisk = .medium
    /// The eyebrow and the keys.
    static var secondaryText: MonarchColorRole { \.textMuted }

    /// The clock symbol of the countdown and of an approval that ran out of time.
    static let clockSymbol = "clock"
    /// How often the countdown is redrawn, in seconds.
    static let tick: TimeInterval = 1
    /// The countdown ticks on whole seconds counted from here.
    static let tickOrigin = Date(timeIntervalSinceReferenceDate: 0)
    /// The seconds left at which the countdown is announced.
    static let announcementMarks = [60, 30, 10]
    /// The seconds left from which the countdown is shown as urgent.
    static let urgentSeconds = 10

    /// The outcome of a call that is no longer waiting.
    enum Outcome: Hashable { case approved, denied, cancelled, expired, timedOut, failed }

    /// What approving with the editor open gives.
    enum EditedInput: Equatable {
        /// The arguments were not changed: approve without new input.
        case unchanged
        /// The arguments were changed into this value.
        case changed(MonarchAiJSON)
        /// The edited text is not JSON.
        case invalid
    }

    /// One argument as a readable pair.
    struct Argument: Hashable {
        let key: String
        let label: String
        let value: String
    }

    // MARK: Risk

    /// The risk used: the card's, else the call's, else medium.
    static func risk(_ risk: MonarchAiToolCallRisk?, part: MonarchAiToolCallPart) -> MonarchAiToolCallRisk {
        risk ?? part.risk ?? defaultRisk
    }

    /// The tone of the risk badge and the header icon.
    static func tone(_ risk: MonarchAiToolCallRisk) -> MonarchTone {
        switch risk {
        case .low: .neutral
        case .medium, .high: .warning
        case .destructive: .danger
        }
    }

    /// The colour of the header icon and the consequence line.
    static func accent(_ risk: MonarchAiToolCallRisk) -> MonarchColorRole {
        switch risk {
        case .low: \.textMuted
        case .medium, .high: \.warningStrong
        case .destructive: \.dangerStrong
        }
    }

    /// The small label above the title, or `nil` when it is replaced by an empty string.
    static func eyebrow(_ labels: MonarchAiToolApprovalLabels) -> String? {
        let text = labels.eyebrow ?? MonarchAiToolApprovalStrings.eyebrow
        return text.isEmpty ? nil : text
    }

    /// The risk badge text, or `nil` when the badge is hidden or its text is replaced by an empty string.
    static func shownRisk(_ risk: MonarchAiToolCallRisk, isShown: Bool, labels: MonarchAiToolApprovalLabels) -> String?
    {
        guard isShown else { return nil }
        let text = riskName(risk, labels: labels)
        return text.isEmpty ? nil : text
    }

    /// Whether Edit arguments is offered: without the arguments on screen there is nothing to edit.
    static func offersEditing(isEditable: Bool, showsArguments: Bool) -> Bool {
        isEditable && showsArguments
    }

    /// What stands in for an argument that has no value.
    static func emptyValue(_ labels: MonarchAiToolApprovalLabels) -> String {
        labels.emptyValue ?? MonarchAiToolApprovalStrings.emptyValue
    }

    /// The badge text of a risk.
    static func riskName(_ risk: MonarchAiToolCallRisk, labels: MonarchAiToolApprovalLabels) -> String {
        labels.risk?(risk) ?? MonarchAiToolApprovalStrings.risk(risk)
    }

    /// The consequence line: the card's, else the labels', else the built-in one (destructive only).
    static func consequence(
        _ consequence: String?,
        risk: MonarchAiToolCallRisk,
        labels: MonarchAiToolApprovalLabels
    ) -> String? {
        if let consequence, !consequence.isEmpty { return consequence }
        let text = labels.consequence.map { $0(risk) } ?? MonarchAiToolApprovalStrings.consequence(risk)
        return text?.isEmpty == false ? text : nil
    }

    /// Whether "Always allow this tool" is offered: never for a destructive call, and not next to a scope choice.
    static func offersAlwaysAllow(hasCallback: Bool, risk: MonarchAiToolCallRisk, offersScopes: Bool = false) -> Bool {
        hasCallback && risk != .destructive && !offersScopes
    }

    // MARK: Scope

    /// The scopes offered: none for a destructive call, which is always approved once.
    static func offeredScopes(
        _ scopes: [MonarchAiToolApprovalScope],
        risk: MonarchAiToolCallRisk
    ) -> [MonarchAiToolApprovalScope] {
        risk == .destructive ? [] : scopes
    }

    /// The scope in effect: the one chosen when it is offered, else the first offered, else once.
    static func scope(
        chosen: MonarchAiToolApprovalScope,
        offered: [MonarchAiToolApprovalScope]
    ) -> MonarchAiToolApprovalScope {
        if offered.contains(chosen) { return chosen }
        return offered.first ?? .once
    }

    /// Whether approving also calls `onAlwaysAllow`: the ticked checkbox, or the scope "always".
    static func callsAlwaysAllow(
        isTicked: Bool,
        offersAlwaysAllow: Bool,
        offersScopes: Bool,
        scope: MonarchAiToolApprovalScope
    ) -> Bool {
        (isTicked && offersAlwaysAllow) || (offersScopes && scope == .always)
    }

    /// The name of a scope choice.
    static func scopeName(_ scope: MonarchAiToolApprovalScope, labels: MonarchAiToolApprovalLabels) -> String {
        labels.scopeName?(scope) ?? MonarchAiToolApprovalStrings.scopeName(scope)
    }

    /// The help text of a scope choice, or `nil` when it has none.
    static func scopeDescription(_ scope: MonarchAiToolApprovalScope, labels: MonarchAiToolApprovalLabels) -> String? {
        guard let text = labels.scopeDescription?(scope), !text.isEmpty else { return nil }
        return text
    }

    /// Whether Command-Return approves: only when asked for, and never a call that can do real harm.
    static func offersShortcut(_ isAllowed: Bool, risk: MonarchAiToolCallRisk) -> Bool {
        isAllowed && (risk == .low || risk == .medium)
    }

    // MARK: Deadline

    /// How the approval ended without a decision: the card's value, else the call's.
    static func ended(
        _ outcome: MonarchAiToolApprovalOutcome?,
        part: MonarchAiToolCallPart
    ) -> MonarchAiToolApprovalOutcome? {
        outcome ?? part.approvalOutcome
    }

    /// Until when the person can decide: the card's date, else the call's `approvalExpiresAt`.
    static func deadline(_ expiresAt: Date?, part: MonarchAiToolCallPart) -> Date? {
        expiresAt ?? MonarchAiToolCallTokens.date(part.approvalExpiresAt)
    }

    /// Whole seconds until the deadline, rounded up; 0 once it has passed.
    static func secondsLeft(until deadline: Date, now: Date) -> Int {
        max(0, Int(deadline.timeIntervalSince(now).rounded(.up)))
    }

    /// The time left as `m:ss`, or `h:mm:ss` from an hour up.
    static func timeLeft(_ seconds: Int, labels: MonarchAiToolApprovalLabels) -> String {
        if let format = labels.timeLeft { return format(seconds) }
        let hours = seconds / 3600
        let minutes = (seconds % 3600) / 60
        let rest = seconds % 60
        let two = { (value: Int) in value < 10 ? "0\(value)" : "\(value)" }
        return hours > 0 ? "\(hours):\(two(minutes)):\(two(rest))" : "\(minutes):\(two(rest))"
    }

    /// The visible countdown: "Expires in 0:42".
    static func expiresIn(_ seconds: Int, labels: MonarchAiToolApprovalLabels) -> String {
        let time = timeLeft(seconds, labels: labels)
        return labels.expiresIn?(time) ?? MonarchAiToolApprovalStrings.expiresIn(time)
    }

    /// The mark to announce at this many seconds left: within five seconds under one minute, 30 or 10
    /// seconds, so a missed tick still announces. `nil` at any other moment.
    static func announcementMark(secondsLeft: Int) -> Int? {
        announcementMarks.first { secondsLeft <= $0 && secondsLeft > $0 - 5 }
    }

    /// The announcement at a mark: "Expires in 1 minute", "Expires in 30 seconds".
    static func expiresSoon(_ mark: Int, labels: MonarchAiToolApprovalLabels) -> String {
        labels.expiresSoon?(mark) ?? MonarchAiToolApprovalStrings.expiresSoon(mark)
    }

    /// The colour of the countdown: the danger colour in the last ten seconds.
    static func countdownColor(secondsLeft: Int) -> MonarchColorRole {
        secondsLeft <= urgentSeconds ? \.dangerStrong : \.textMuted
    }

    /// The announcement when the deadline passes: the outcome and what it means.
    static func expiredAnnouncement(_ labels: MonarchAiToolApprovalLabels) -> String {
        [outcomeText(.expired, labels: labels), outcomeDetail(.expired, labels: labels)]
            .compactMap { $0 }
            .joined(separator: ". ")
    }

    /// The approve button's variant: danger for a destructive call.
    static func approveVariant(_ risk: MonarchAiToolCallRisk) -> MonarchButtonVariant {
        risk == .destructive ? .danger : .primary
    }

    /// Whether VoiceOver focus goes to Deny rather than Approve.
    static func focusesDeny(_ risk: MonarchAiToolCallRisk) -> Bool {
        risk == .high || risk == .destructive
    }

    // MARK: Title and state

    /// The title: the summary, else the tool's label.
    static func title(summary: String?, part: MonarchAiToolCallPart, toolLabels: [String: String]) -> String {
        if let summary, !summary.isEmpty { return summary }
        return MonarchAiToolCallTokens.toolLabel(part.name, toolLabels: toolLabels)
    }

    /// Whether the decision is made: the call no longer waits, someone decided here, or the approval ended.
    static func isResolved(
        _ state: MonarchAiToolCallState,
        decision: Outcome?,
        ended: MonarchAiToolApprovalOutcome? = nil
    ) -> Bool {
        state != .pendingApproval || decision != nil || ended != nil
    }

    /// The outcome shown once resolved: how the approval ended, else the decision made here, else what
    /// the state says.
    static func outcome(
        _ state: MonarchAiToolCallState,
        decision: Outcome?,
        ended: MonarchAiToolApprovalOutcome? = nil
    ) -> Outcome {
        switch ended {
        case .expired: return .expired
        case .timedOut: return .timedOut
        case .failed: return .failed
        case nil: break
        }
        if let decision { return decision }
        switch state {
        case .denied: return .denied
        case .cancelled: return .cancelled
        default: return .approved
        }
    }

    /// The text of an outcome.
    static func outcomeText(_ outcome: Outcome, labels: MonarchAiToolApprovalLabels) -> String {
        switch outcome {
        case .approved: labels.approved ?? MonarchAiToolApprovalStrings.approved
        case .denied: labels.denied ?? MonarchAiToolApprovalStrings.denied
        case .cancelled: labels.cancelled ?? MonarchAiToolApprovalStrings.cancelled
        case .expired: labels.expired ?? MonarchAiToolApprovalStrings.expired
        case .timedOut: labels.timedOut ?? MonarchAiToolApprovalStrings.timedOut
        case .failed: labels.failed ?? MonarchAiToolApprovalStrings.failed
        }
    }

    /// The line under an approval that ended without a decision, saying that nothing ran. `nil` for
    /// the other outcomes and when it is replaced by an empty string.
    static func outcomeDetail(_ outcome: Outcome, labels: MonarchAiToolApprovalLabels) -> String? {
        let ended: MonarchAiToolApprovalOutcome
        switch outcome {
        case .expired: ended = .expired
        case .timedOut: ended = .timedOut
        case .failed: ended = .failed
        case .approved, .denied, .cancelled: return nil
        }
        let text = labels.outcomeDetail?(ended) ?? MonarchAiToolApprovalStrings.outcomeDetail(ended)
        return text.isEmpty ? nil : text
    }

    /// The symbol of an outcome, so it is not told by colour alone.
    static func outcomeSymbol(_ outcome: Outcome) -> String {
        switch outcome {
        case .approved: "checkmark.circle"
        case .denied: "xmark.circle"
        case .cancelled: "minus.circle"
        case .expired, .timedOut: clockSymbol
        case .failed: "xmark.circle"
        }
    }

    /// The colour of an outcome.
    static func outcomeColor(_ outcome: Outcome) -> MonarchColorRole {
        switch outcome {
        case .approved: \.successStrong
        case .denied: \.dangerStrong
        case .cancelled, .expired, .timedOut: \.textMuted
        case .failed: \.dangerStrong
        }
    }

    /// The announcement when the card appears.
    static func announcement(_ title: String, labels: MonarchAiToolApprovalLabels) -> String {
        labels.announce?(title) ?? MonarchAiToolApprovalStrings.announce(title)
    }

    /// What VoiceOver reads for the header: the eyebrow, the title and the risk, without the ones not shown.
    static func headerLabel(eyebrow: String?, title: String, risk: String?) -> String {
        [eyebrow, title, risk].compactMap { $0 }.joined(separator: ", ")
    }

    // MARK: Queue

    /// The call in view: the selection kept inside the queue, so a decided last call shows the one before it.
    static func queueIndex(_ selection: Int, count: Int) -> Int {
        min(max(0, selection), max(0, count - 1))
    }

    /// The visible count of a queue: "3 approvals waiting".
    static func queueWaiting(_ count: Int, labels: MonarchAiToolApprovalQueueLabels) -> String {
        labels.waiting?(count) ?? MonarchAiToolApprovalStrings.queueWaiting(count)
    }

    /// The visible position in a queue, counted from 1: "1 of 3".
    static func queuePosition(_ position: Int, count: Int, labels: MonarchAiToolApprovalQueueLabels) -> String {
        labels.position?(position, count) ?? MonarchAiToolApprovalStrings.queuePosition(position, of: count)
    }

    /// The announcement when another request comes into view: "Approval 2 of 3: Send email".
    static func queueAnnouncement(
        index: Int,
        count: Int,
        title: String,
        labels: MonarchAiToolApprovalQueueLabels
    ) -> String {
        labels.announcement?(index + 1, count, title)
            ?? MonarchAiToolApprovalStrings.queueAnnouncement(index + 1, of: count, title: title)
    }

    // MARK: Arguments

    /// A value as readable text: strings as they are, numbers and booleans
    /// as text, flat arrays joined with commas, anything else as JSON, null as `empty` (a dash by default).
    static func readable(_ value: MonarchAiJSON, empty: String = MonarchAiToolApprovalStrings.emptyValue) -> String {
        switch value {
        case .null: return empty
        case .string(let text): return text
        case .bool(let flag): return flag ? "true" : "false"
        case .number(let number):
            return number.formatted(.number.grouping(.never).locale(Locale(identifier: "en_US_POSIX")))
        case .array(let items):
            let isFlat = items.allSatisfy {
                switch $0 {
                case .array, .object: false
                default: true
                }
            }
            if isFlat { return items.map { readable($0, empty: empty) }.joined(separator: ", ") }
            return MonarchAiToolCallTokens.formatted(value).text
        case .object: return MonarchAiToolCallTokens.formatted(value).text
        }
    }

    /// The arguments as readable pairs, when the input is an object; `nil` when it is not. The keys in `order`
    /// come first in that order, the others follow sorted by key.
    static func arguments(
        _ input: MonarchAiJSON,
        argumentLabels: [String: String],
        order: [String] = [],
        empty: String = MonarchAiToolApprovalStrings.emptyValue
    ) -> [Argument]? {
        guard case .object(let members) = input else { return nil }
        let first = order.filter { members[$0] != nil }
        let rest = members.keys.filter { !first.contains($0) }.sorted()
        return (first + rest).map { key in
            Argument(
                key: key,
                label: argumentLabels[key] ?? MonarchAiToolCallTokens.humanizedName(key),
                value: readable(members[key] ?? .null, empty: empty)
            )
        }
    }

    /// Whether there is nothing to show: no input, or an empty object.
    static func hasNoArguments(_ input: MonarchAiJSON) -> Bool {
        switch input {
        case .null: true
        case .object(let members): members.isEmpty
        default: false
        }
    }

    /// The input as the editor's text: pretty JSON with sorted keys.
    static func editorText(_ input: MonarchAiJSON) -> String {
        MonarchAiToolCallTokens.formatted(input).text
    }

    /// What approving with the edited text gives.
    static func edited(_ text: String, original: String) -> EditedInput {
        let trimmed = text.trimmingCharacters(in: .whitespacesAndNewlines)
        if trimmed == original.trimmingCharacters(in: .whitespacesAndNewlines) { return .unchanged }
        guard let data = trimmed.data(using: .utf8),
            let value = try? JSONDecoder().decode(MonarchAiJSON.self, from: data)
        else { return .invalid }
        return .changed(value)
    }
}
