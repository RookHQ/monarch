import MonarchTokens
import SwiftUI

/// Component tokens and pure logic of ``MonarchAiFlow``.
enum MonarchAiFlowTokens {
    /// The gap inside a card.
    static let spacing: CGFloat = MonarchTokens.Space.space3
    /// The gap between lines of a card.
    static let tightSpacing: CGFloat = MonarchTokens.Space.space1
    /// The side of the icon tile.
    static let tile: CGFloat = 36
    /// The height of a connector without a button.
    static let connector: CGFloat = 24
    /// The connector above and below an add button.
    static let connectorStub: CGFloat = 4
    /// The visible add button.
    static let addButton: CGFloat = 28
    /// The width of connector lines.
    static let line: CGFloat = 1
    /// How far the steps of a branch are indented.
    static let branchIndent: CGFloat = MonarchTokens.Space.space5
    /// Half the height of a branch label, where the rail turns.
    static let labelMiddle: CGFloat = 14

    static let menuSymbol = "ellipsis"
    static let addSymbol = "plus"
    static let conditionSymbol = "arrow.triangle.branch"
    static let triggerSymbol = "bolt"
    static let actionSymbol = "play"
    static let missingSymbol = "exclamationmark.triangle"

    static func symbol(_ state: MonarchAiAutomationRunState) -> String {
        switch state {
        case .waiting: "clock"
        case .running: "circle.dotted"
        case .done: "checkmark.circle"
        case .failed: "xmark.circle"
        case .skipped: "minus"
        }
    }

    /// The colour of the status icon. The word beside it stays neutral.
    static func color(_ state: MonarchAiAutomationRunState) -> MonarchColorRole {
        switch state {
        case .done: \.successStrong
        case .failed: \.dangerStrong
        case .waiting, .skipped: \.textMuted
        case .running: \.textDefault
        }
    }

    /// Where a step lands when it is dropped on a place counted with the step still in it, or nil when it cannot
    /// go there or would not move.
    static func drop(
        _ id: String,
        on target: MonarchAiAutomationSlot,
        in automation: MonarchAiAutomation
    ) -> MonarchAiAutomationSlot? {
        guard let now = automation.slot(of: id) else { return nil }
        var slot = target
        if slot.parent == nil { slot.branch = .then }
        if now.parent == slot.parent, now.branch == slot.branch, now.index < slot.index { slot.index -= 1 }
        guard slot != now, automation.slots(for: id).contains(slot) else { return nil }
        return slot
    }

    /// One place up or down, in and out of branches. Nil at the ends.
    static func neighbour(_ id: String, by step: Int, in automation: MonarchAiAutomation) -> MonarchAiAutomationSlot? {
        guard let now = automation.slot(of: id) else { return nil }
        let all = automation.slots(for: id)
        guard let index = all.firstIndex(of: now), all.indices.contains(index + step) else { return nil }
        return all[index + step]
    }

    /// The first free id of the form `s1`, `s2`, …
    static func freshId(_ automation: MonarchAiAutomation) -> String {
        let used = Set(automation.allIds)
        var number = used.count + 1
        while used.contains("s\(number)") { number += 1 }
        return "s\(number)"
    }

    /// A new step from a menu choice: the block's action, or a condition with one blank test.
    static func newStep(
        id: String,
        block: MonarchAiAutomationBlock?,
        fields: [MonarchConditionField]
    ) -> MonarchAiAutomationStep {
        if let block { return .action(MonarchAiAutomationAction(id: id, type: block.type)) }
        return .condition(
            MonarchAiAutomationCondition(
                id: id,
                conditions: [MonarchCondition(id: "\(id)-1", field: fields.first)]
            )
        )
    }

    /// Blocks under their headings, in the order the headings first appear.
    static func grouped(_ blocks: [MonarchAiAutomationBlock]) -> [(group: String, blocks: [MonarchAiAutomationBlock])] {
        var order: [String] = []
        var map: [String: [MonarchAiAutomationBlock]] = [:]
        for block in blocks {
            let group = block.group ?? ""
            if map[group] == nil { order.append(group) }
            map[group, default: []].append(block)
        }
        return order.map { (group: $0, blocks: map[$0] ?? []) }
    }

    /// What to announce as a run moves on.
    static func runNews(
        _ run: [String: MonarchAiAutomationStepRun],
        after before: [String: MonarchAiAutomationStepRun],
        order: [String],
        name: (String) -> String,
        word: (MonarchAiAutomationRunState) -> String
    ) -> String {
        order.compactMap { id -> String? in
            guard let now = run[id], now.state != before[id]?.state else { return nil }
            if now.state == .waiting || now.state == .skipped { return nil }
            let why = now.state == .failed ? now.detail.map { ". \($0)" } ?? "" : ""
            return "\(name(id)): \(word(now.state))\(why)"
        }
        .joined(separator: ". ")
    }
}
