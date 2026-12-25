import Foundation
import MonarchTokens
import SwiftUI

/// Component tokens and logic for ``MonarchAiPlan``.
enum MonarchAiPlanTokens {
    /// The gap between the header, the steps and the footer.
    static let sectionSpacing: CGFloat = MonarchTokens.Space.space3
    /// The gap between the title and the description.
    static let headerSpacing: CGFloat = MonarchTokens.Space.space1
    /// The gap between steps.
    static let stepSpacing: CGFloat = MonarchTokens.Space.space1
    /// The gap between the parts of a step row.
    static let rowSpacing: CGFloat = MonarchTokens.Space.space1
    /// The gap between the footer buttons.
    static let actionSpacing: CGFloat = MonarchTokens.Space.space2
    /// The SF Symbol of the add button.
    static let addSymbol = "plus"
    /// The SF Symbol of a step's remove button.
    static let removeSymbol = "xmark"
    /// The colour role of the title.
    static var title: MonarchColorRole { \.textDefault }
    /// The colour role of the description, the step numbers and the empty-plan note.
    static var muted: MonarchColorRole { \.textMuted }
    /// The colour role of a step row's background while it is dragged over.
    static var dropTarget: MonarchColorRole { \.aiSubtle }

    /// The clock symbol of the run bar.
    static let clockSymbol = "clock"
    /// The symbol of a run, and of a step, that waits for the person.
    static let waitingSymbol = "exclamationmark.triangle"
    /// The colour of the waiting symbol.
    static var waitingColor: MonarchColorRole { \.warningStrong }
    /// How often a running plan is redrawn, in seconds.
    static let tick: TimeInterval = 1
    /// The clock ticks on whole seconds counted from here.
    static let tickOrigin = Date(timeIntervalSinceReferenceDate: 0)

    // MARK: Run

    /// What the run announcements watch: the state of the run and the step that waits.
    struct RunMoment: Equatable {
        let run: MonarchAiPlanRun
        let waiting: MonarchAiPlanStep?

        static func == (lhs: RunMoment, rhs: RunMoment) -> Bool {
            lhs.run == rhs.run && lhs.waiting?.id == rhs.waiting?.id
        }
    }

    /// Whether a step has ended: done, skipped or failed.
    static func hasEnded(_ state: MonarchAiPlanStepState) -> Bool {
        state == .done || state == .skipped || state == .failed
    }

    /// The step that waits for the person's go-ahead, if any.
    static func waitingStep(_ steps: [MonarchAiPlanStep]) -> MonarchAiPlanStep? {
        steps.first { $0.isAwaitingApproval && !hasEnded($0.state) }
    }

    /// The name of a run state: "Working", "Waiting for you", "Paused", "Stopped", "Finished",
    /// "Finished with a problem".
    static func runName(_ run: MonarchAiPlanRun, labels: MonarchAiPlanLabels) -> String {
        labels.runState?(run) ?? MonarchAiPlanStrings.runState(run)
    }

    /// The symbol of the run bar, one per state. A running plan shows a
    /// spinner in its place.
    static func runSymbol(_ run: MonarchAiPlanRun) -> String {
        switch run {
        case .waiting: waitingSymbol
        case .running, .paused: clockSymbol
        case .stopped: "minus"
        case .done: "checkmark.circle"
        case .failed: "xmark.circle"
        }
    }

    /// The colour of the run bar's symbol.
    static func runColor(_ run: MonarchAiPlanRun) -> MonarchColorRole {
        switch run {
        case .waiting: \.warningStrong
        case .failed: \.dangerStrong
        case .done: \.successStrong
        case .running, .paused, .stopped: \.textMuted
        }
    }

    /// The step the run is at, counted from 1: the ended steps and one, at most the number of steps.
    static func position(_ steps: [MonarchAiPlanStep]) -> Int {
        min(steps.count, steps.filter { hasEnded($0.state) }.count + 1)
    }

    /// "Step 2 of 4".
    static func progressText(_ steps: [MonarchAiPlanStep], labels: MonarchAiPlanLabels) -> String {
        let position = position(steps)
        return labels.progress?(position, steps.count) ?? MonarchAiPlanStrings.progress(position, steps.count)
    }

    /// An elapsed time or a duration as `m:ss`, or `h:mm:ss` from an hour up.
    static func elapsedText(_ seconds: TimeInterval, labels: MonarchAiPlanLabels) -> String {
        if let format = labels.elapsed { return format(seconds) }
        let total = max(0, Int(seconds.rounded(.down)))
        let two = { (value: Int) in value < 10 ? "0\(value)" : "\(value)" }
        let hours = total / 3600
        let minutes = (total % 3600) / 60
        return hours > 0 ? "\(hours):\(two(minutes)):\(two(total % 60))" : "\(minutes):\(two(total % 60))"
    }

    /// Whether the clock of a run can still move: it has not ended and a step has started.
    static func ticks(_ run: MonarchAiPlanRun, steps: [MonarchAiPlanStep]) -> Bool {
        !run.hasEnded && steps.contains { MonarchAiToolCallTokens.date($0.startedAt) != nil }
    }

    /// How long the run has taken, in seconds: from the first start to the last end once it has ended,
    /// else to `now`. `nil` before any step started, and while running without a clock.
    static func totalElapsed(_ steps: [MonarchAiPlanStep], run: MonarchAiPlanRun, now: Date?) -> TimeInterval? {
        guard let first = steps.compactMap({ MonarchAiToolCallTokens.date($0.startedAt) }).min() else { return nil }
        if run.hasEnded {
            let last = steps.compactMap { MonarchAiToolCallTokens.date($0.endedAt) }.max() ?? first
            return max(0, last.timeIntervalSince(first))
        }
        return now.map { max(0, $0.timeIntervalSince(first)) }
    }

    /// How long a step has run or took, in seconds: its own times, or up to `now` while it is active.
    static func stepElapsed(_ step: MonarchAiPlanStep, now: Date?) -> TimeInterval? {
        guard let started = MonarchAiToolCallTokens.date(step.startedAt) else { return nil }
        if let ended = MonarchAiToolCallTokens.date(step.endedAt) { return max(0, ended.timeIntervalSince(started)) }
        guard step.state == .active, let now else { return nil }
        return max(0, now.timeIntervalSince(started))
    }

    /// The line under each step of a running plan, by step id: its time and its detail.
    static func details(_ steps: [MonarchAiPlanStep], now: Date?, labels: MonarchAiPlanLabels) -> [String: String] {
        var details: [String: String] = [:]
        for step in steps {
            let time = stepElapsed(step, now: now).map { elapsedText($0, labels: labels) }
            let detail = step.detail.flatMap { $0.isEmpty ? nil : $0 }
            switch (time, detail) {
            case (let time?, let detail?): details[step.id] = MonarchAiPlanStrings.stepProgress(time, detail)
            case (let time?, nil): details[step.id] = time
            case (nil, let detail?): details[step.id] = detail
            case (nil, nil): break
            }
        }
        return details
    }

    /// The approved steps as they stand now: the labels the person approved, the progress of the live part.
    static func liveSteps(_ draft: [MonarchAiPlanStep], part: MonarchAiPlanPart) -> [MonarchAiPlanStep] {
        cleaned(draft).map { approved in
            guard var live = part.steps.first(where: { $0.id == approved.id }) else { return approved }
            live.label = approved.label
            return live
        }
    }

    /// What VoiceOver reads for the run bar: the state, the position and the time.
    static func runLabel(state: String, position: String?, elapsed: String?) -> String {
        [state, position, elapsed].compactMap { $0 }.joined(separator: ", ")
    }

    /// What is announced when the run changes: "Waiting for you: Send the reminders" when a step starts
    /// waiting, "Paused" or "Stopped" when the run changes to it. `nil` for anything else: the clocks and
    /// the steps are not announced here.
    static func runAnnouncement(from old: RunMoment, to new: RunMoment, labels: MonarchAiPlanLabels) -> String? {
        guard old != new else { return nil }
        if new.run == .waiting, let step = new.waiting {
            return labels.waitingFor?(step.label) ?? MonarchAiPlanStrings.waitingFor(step.label)
        }
        if new.run != old.run, new.run == .paused || new.run == .stopped { return runName(new.run, labels: labels) }
        return nil
    }

    /// Whether the plan is read-only: once decided, or when it may not be edited.
    static func isReadOnly(decision: MonarchAiPlanDecision, isEditable: Bool) -> Bool {
        decision != .pending || !isEditable
    }

    /// Whether Approve and Reject are shown: while pending, when the app
    /// listens for a decision or leaves the decision to the view.
    static func showsDecision(decision: MonarchAiPlanDecision, isControlled: Bool, hasHandlers: Bool) -> Bool {
        decision == .pending && (hasHandlers || !isControlled)
    }

    /// The steps that can be approved: labels trimmed, empty steps dropped.
    static func cleaned(_ steps: [MonarchAiPlanStep]) -> [MonarchAiPlanStep] {
        steps.compactMap { step in
            let label = step.label.trimmingCharacters(in: .whitespacesAndNewlines)
            guard !label.isEmpty else { return nil }
            var copy = step
            copy.label = label
            return copy
        }
    }

    /// The name of a step in spoken names: its label, or "step 2" when empty.
    static func name(of step: MonarchAiPlanStep, at index: Int, labels: MonarchAiPlanLabels) -> String {
        let label = step.label.trimmingCharacters(in: .whitespacesAndNewlines)
        guard label.isEmpty else { return label }
        return labels.untitledStep?(index + 1) ?? MonarchAiPlanStrings.untitledStep(index + 1)
    }

    /// The text under the title for a decision.
    static func description(decision: MonarchAiPlanDecision, isReadOnly: Bool, labels: MonarchAiPlanLabels) -> String {
        switch decision {
        case .approved: return labels.approvedNotice ?? MonarchAiPlanStrings.approvedNotice
        case .rejected: return labels.rejectedNotice ?? MonarchAiPlanStrings.rejectedNotice
        case .pending:
            let base = labels.description ?? MonarchAiPlanStrings.description
            return isReadOnly ? base : "\(base) \(labels.editHint ?? MonarchAiPlanStrings.editHint)"
        }
    }

    /// The announcement for a new decision, or `nil` for pending.
    static func announcement(for decision: MonarchAiPlanDecision, labels: MonarchAiPlanLabels) -> String? {
        switch decision {
        case .pending: nil
        case .approved: labels.approvedNotice ?? MonarchAiPlanStrings.approvedNotice
        case .rejected: labels.rejectedNotice ?? MonarchAiPlanStrings.rejectedNotice
        }
    }

    /// The steps the read-only list shows: the draft while pending, the
    /// cleaned steps once decided.
    static func shownSteps(_ draft: [MonarchAiPlanStep], decision: MonarchAiPlanDecision) -> [MonarchAiPlanStep] {
        decision == .pending ? draft : cleaned(draft)
    }

    /// The steps with the step `id` moved one place up or down, and its new
    /// index. `nil` when it cannot move that way.
    static func moving(
        _ steps: [MonarchAiPlanStep],
        id: String,
        direction: MonarchDragHandleDirection
    ) -> (steps: [MonarchAiPlanStep], index: Int)? {
        guard let index = steps.firstIndex(where: { $0.id == id }) else { return nil }
        let target: Int
        switch direction {
        case .up, .backward: target = index - 1
        case .down, .forward: target = index + 1
        }
        guard steps.indices.contains(target) else { return nil }
        var next = steps
        next.swapAt(index, target)
        return (next, target)
    }

    /// The steps with the step `id` dropped onto the step `targetID`: it takes
    /// the target's place. `nil` when nothing moves.
    static func dropping(
        _ steps: [MonarchAiPlanStep],
        id: String,
        onto targetID: String
    ) -> (steps: [MonarchAiPlanStep], index: Int)? {
        guard id != targetID,
            let from = steps.firstIndex(where: { $0.id == id }),
            let to = steps.firstIndex(where: { $0.id == targetID })
        else { return nil }
        var next = steps
        let step = next.remove(at: from)
        next.insert(step, at: to)
        return (next, to)
    }

    /// The steps with an empty step inserted after `index` (at the start when
    /// `index` is -1).
    static func inserting(_ steps: [MonarchAiPlanStep], newID: String, after index: Int) -> [MonarchAiPlanStep] {
        var next = steps
        next.insert(MonarchAiPlanStep(id: newID, label: ""), at: min(max(0, index + 1), next.count))
        return next
    }

    /// A step id for a new step that no step uses yet.
    static func newID(counter: Int, existing: [MonarchAiPlanStep]) -> String {
        var number = counter
        let ids = Set(existing.map(\.id))
        while ids.contains("new-\(number)") { number += 1 }
        return "new-\(number)"
    }
}
