import Foundation

/// One line of a ``MonarchAiActivityTrace``: something the assistant did for an answer.
@_spi(Experimental) public struct MonarchAiActivityItem: Identifiable, Sendable, Hashable {
    /// What kind of work a line is, with what it needs to be shown.
    public enum Kind: Sendable, Hashable {
        /// The model thought. Redacted reasoning shows that it happened, not its text.
        case reasoning(text: String, isRedacted: Bool)
        /// A step in plain words, such as "Read the attached contract", with one more line: a result,
        /// a count, why it failed.
        case step(label: String, detail: String?)
        /// A search: what was looked for and how many sources came back.
        case search(query: String, sourceCount: Int?)
        /// A change to a file.
        case edit(MonarchAiToolFileEdit)
        /// Any other tool call, by the tool's name as the model called it, or by a label in plain words.
        case tool(name: String, label: String?)
    }

    /// A stable id.
    public var id: String
    /// What kind of work it is.
    public var kind: Kind
    /// Where it stands.
    public var state: MonarchAiActivityState
    /// How long it took, in milliseconds, once known.
    public var durationMs: Int?

    /// A line of a trace.
    ///
    /// - Parameters:
    ///   - id: A stable id.
    ///   - kind: What kind of work it is.
    ///   - state: Where it stands.
    ///   - durationMs: How long it took, in milliseconds, once known.
    public init(id: String, kind: Kind, state: MonarchAiActivityState = .done, durationMs: Int? = nil) {
        self.id = id
        self.kind = kind
        self.state = state
        self.durationMs = durationMs
    }

    /// The model thought.
    public static func reasoning(
        id: String,
        text: String,
        isRedacted: Bool = false,
        state: MonarchAiActivityState = .done,
        durationMs: Int? = nil
    ) -> MonarchAiActivityItem {
        MonarchAiActivityItem(
            id: id,
            kind: .reasoning(text: text, isRedacted: isRedacted),
            state: state,
            durationMs: durationMs
        )
    }

    /// A step in plain words.
    public static func step(
        id: String,
        label: String,
        detail: String? = nil,
        state: MonarchAiActivityState = .done,
        durationMs: Int? = nil
    ) -> MonarchAiActivityItem {
        MonarchAiActivityItem(id: id, kind: .step(label: label, detail: detail), state: state, durationMs: durationMs)
    }

    /// A search.
    public static func search(
        id: String,
        query: String,
        sourceCount: Int? = nil,
        state: MonarchAiActivityState = .done,
        durationMs: Int? = nil
    ) -> MonarchAiActivityItem {
        MonarchAiActivityItem(
            id: id,
            kind: .search(query: query, sourceCount: sourceCount),
            state: state,
            durationMs: durationMs
        )
    }

    /// A change to a file.
    public static func edit(
        id: String,
        path: String,
        action: MonarchAiToolFileAction = .edited,
        additions: Int? = nil,
        deletions: Int? = nil,
        state: MonarchAiActivityState = .done,
        durationMs: Int? = nil
    ) -> MonarchAiActivityItem {
        MonarchAiActivityItem(
            id: id,
            kind: .edit(MonarchAiToolFileEdit(path: path, action: action, additions: additions, deletions: deletions)),
            state: state,
            durationMs: durationMs
        )
    }

    /// Any other tool call.
    public static func tool(
        id: String,
        name: String,
        label: String? = nil,
        state: MonarchAiActivityState = .done,
        durationMs: Int? = nil
    ) -> MonarchAiActivityItem {
        MonarchAiActivityItem(id: id, kind: .tool(name: name, label: label), state: state, durationMs: durationMs)
    }

    /// The reasoning, tool calls and plan steps of a message as activity lines, in order. Text,
    /// sources and everything else are left out; a tool call that waits for approval is left out too,
    /// because it needs its own card.
    ///
    /// - Parameters:
    ///   - parts: The parts of a message.
    ///   - toolLabels: Display names by tool name.
    ///   - classifyTool: Turns a tool call into a typed line: return a search or an edit (or any other
    ///     line) for the tools you know, `nil` for the rest, which become tool lines.
    /// - Returns: The lines, in the order of the parts.
    public static func items(
        from parts: [MonarchAiPart],
        toolLabels: [String: String] = [:],
        classifyTool: ((MonarchAiToolCallPart) -> MonarchAiActivityItem?)? = nil
    ) -> [MonarchAiActivityItem] {
        var items: [MonarchAiActivityItem] = []
        for (index, part) in parts.enumerated() {
            switch part {
            case .reasoning(let reasoning):
                items.append(
                    .reasoning(
                        id: "reasoning-\(index)",
                        text: reasoning.text,
                        isRedacted: reasoning.isRedacted,
                        state: reasoning.state == .streaming ? .running : .done,
                        durationMs: reasoning.durationMs
                    )
                )
            case .toolCall(let call):
                guard call.state != .pendingApproval else { continue }
                if let typed = classifyTool?(call) {
                    items.append(typed)
                    continue
                }
                items.append(
                    .tool(
                        id: call.id,
                        name: call.name,
                        label: toolLabels[call.name],
                        state: MonarchAiActivityTraceTokens.state(of: call),
                        durationMs: MonarchAiToolCallTokens.duration(call).map { Int(($0 * 1000).rounded()) }
                    )
                )
            case .plan(let plan):
                for step in plan.steps where step.state != .todo && step.state != .skipped {
                    items.append(
                        .step(
                            id: "plan-\(plan.id ?? String(index))-\(step.id)",
                            label: step.label,
                            detail: step.detail.flatMap { $0.isEmpty ? nil : $0 },
                            state: step.state == .failed ? .failed : step.state == .active ? .running : .done,
                            durationMs: MonarchAiActivityTraceTokens.durationMs(from: step.startedAt, to: step.endedAt)
                        )
                    )
                }
            default:
                continue
            }
        }
        return items
    }
}
