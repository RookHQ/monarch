import Foundation
import MonarchTokens
import SwiftUI

/// Component tokens and pure logic of ``MonarchAiMessage``.
enum MonarchAiMessageTokens {
    /// The gap between the parts of a message.
    static let spacing: CGFloat = MonarchTokens.Space.space2
    /// The gap between the items of the header and the footer.
    static let rowSpacing: CGFloat = MonarchTokens.Space.space2
    /// The gap between citation markers.
    static let citationSpacing: CGFloat = MonarchTokens.Space.space1
    /// The padding inside the person's bubble, across.
    static let bubblePaddingHorizontal: CGFloat = MonarchTokens.Space.space3
    /// The padding inside the person's bubble, down.
    static let bubblePaddingVertical: CGFloat = MonarchTokens.Space.space2
    /// The large corner radius of the person's bubble.
    static let bubbleRadius: CGFloat = MonarchTokens.Radius.xl
    /// The small corner radius of the bubble, at the bottom trailing corner, towards the person.
    static let bubbleTailRadius: CGFloat = MonarchTokens.Radius.sm
    /// The least room kept before the person's bubble, so it reads as theirs.
    static let bubbleLeadingInset: CGFloat = MonarchTokens.Space.space12
    /// The padding of the finish notice and the queued line.
    static let noticePadding: CGFloat = MonarchTokens.Space.space2
    /// The fill of the person's bubble.
    static var bubbleFill: MonarchColorRole { \.bgMuted }
    /// The colour of the agent's role and the time.
    static var metaText: MonarchColorRole { \.textMuted }
    /// The colour of a system or tool message.
    static var systemText: MonarchColorRole { \.textMuted }
    /// The colour of the finish notice symbol: it is a warning.
    static var finishSymbolColor: MonarchColorRole { \.warningStrong }
    /// The SF Symbol of the finish notice.
    static let finishSymbol = "exclamationmark.triangle"
    /// The SF Symbol of a message queued while offline.
    static let queuedSymbol = "clock"
    /// The SF Symbol of the resume button of a dropped reply.
    static let resumeSymbol = "play"

    // MARK: - Order of the parts

    /// One block of the message body, in the order of the parts.
    enum Block: Hashable {
        /// The part at this index, drawn by its component.
        case part(Int)
        /// Citations of one text, by part index, drawn as one row of markers under it.
        case citations([Int])
        /// The list of every source, where the first source part stands.
        case sources
        /// Every tool call that waits for approval, by part index, as one queue where the first one stands.
        case approvalQueue([Int])
        /// Tool calls in a row, by part index, folded into one line.
        case toolGroup([Int])
        /// All of the reply's reasoning and tool calls, by part index, as one activity trace where the
        /// first of them stands.
        case activity([Int])
    }

    /// The blocks of a message: every part in order, with the sources as one
    /// list where the first source stands, the citations of known sources as
    /// one row right after the last text before them, even with other parts
    /// between, empty finished text left out, artifacts only when
    /// they can be opened, and generative UI and edit proposals only when
    /// the app draws them. With `queuesApprovals`, two or more tool calls
    /// that wait for approval form one queue where the first one stands.
    static func blocks(
        _ parts: [MonarchAiPart],
        showsArtifacts: Bool,
        drawsCustomParts: Bool,
        queuesApprovals: Bool = false,
        handlesApproval: Bool = false,
        toolGroupMinimum: Int = 0,
        tracesActivity: Bool = false
    ) -> [Block] {
        let traced = tracesActivity ? tracedParts(parts) : []
        // What is in the trace is not also folded into a group.
        let folded = tracesActivity ? [] : toolRuns(parts, handlesApproval: handlesApproval, minimum: toolGroupMinimum)
        // A queue is for several calls that wait; one call is its own card.
        let waiting = parts.indices.filter { index in
            if case .toolCall(let call) = parts[index] { return call.state == .pendingApproval }
            return false
        }
        let queued = queuesApprovals && waiting.count > 1 ? waiting : []
        let sourceIds = Set(
            parts.compactMap { part -> String? in
                if case .source(let source) = part { return source.id }
                return nil
            }
        )
        var blocks: [Block] = []
        var sourcesShown = false
        // The last text drawn: the citations after it belong to it.
        var citedText: Int?
        for (index, part) in parts.enumerated() {
            if traced.contains(index) {
                if traced.first == index { blocks.append(.activity(traced)) }
                continue
            }
            switch part {
            case .text(let text):
                if !text.text.isEmpty || text.state == .streaming {
                    blocks.append(.part(index))
                    citedText = index
                }
            case .source:
                if !sourcesShown {
                    sourcesShown = true
                    blocks.append(.sources)
                }
            case .citation(let citation):
                guard sourceIds.contains(citation.sourceId) else { continue }
                let place = citedText.flatMap { blocks.firstIndex(of: .part($0)) }.map { $0 + 1 } ?? blocks.count
                if place < blocks.count, case .citations(let previous) = blocks[place] {
                    blocks[place] = .citations(previous + [index])
                } else if citedText == nil, case .citations(let previous) = blocks.last {
                    blocks[blocks.count - 1] = .citations(previous + [index])
                } else {
                    blocks.insert(.citations([index]), at: place)
                }
            case .artifact:
                if showsArtifacts { blocks.append(.part(index)) }
            case .ui, .editProposal:
                if drawsCustomParts { blocks.append(.part(index)) }
            case .toolCall:
                if let run = folded.first(where: { $0.contains(index) }) {
                    if run.first == index { blocks.append(.toolGroup(run)) }
                } else if queued.first == index {
                    blocks.append(.approvalQueue(queued))
                } else if !queued.contains(index) {
                    blocks.append(.part(index))
                }
            case .reasoning, .file, .plan, .memory, .error, .question:
                blocks.append(.part(index))
            }
        }
        return blocks
    }

    /// The parts an activity trace gathers: every reasoning part and every tool call that does not wait
    /// for approval, which keeps its own card.
    static func tracedParts(_ parts: [MonarchAiPart]) -> [Int] {
        parts.indices.filter { index in
            switch parts[index] {
            case .reasoning: true
            case .toolCall(let call): call.state != .pendingApproval
            default: false
            }
        }
    }

    /// The runs of tool calls in a row that fold into one line: `minimum` or more (never fewer than two),
    /// none when `minimum` is 0. A call that waits for a decision the app handles ends a run and stays out.
    static func toolRuns(_ parts: [MonarchAiPart], handlesApproval: Bool, minimum: Int) -> [[Int]] {
        guard minimum > 0 else { return [] }
        var runs: [[Int]] = []
        var run: [Int] = []
        func close() {
            if run.count >= max(2, minimum) { runs.append(run) }
            run = []
        }
        for (index, part) in parts.enumerated() {
            if case .toolCall(let call) = part, !(call.state == .pendingApproval && handlesApproval) {
                run.append(index)
            } else {
                close()
            }
        }
        close()
        return runs
    }

    /// Whether the reply as a whole is finished: no text or reasoning
    /// streams and no tool call is running or waiting.
    static func isReplyDone(_ message: MonarchAiConversationMessage) -> Bool {
        guard !message.isStreaming else { return false }
        return !message.toolCalls.contains { call in
            call.state == .running || call.state == .pendingApproval || call.state == .awaitingResult
        }
    }

    /// The index of the last text part, which announces the end of the reply.
    static func lastTextIndex(_ parts: [MonarchAiPart]) -> Int? {
        parts.lastIndex { part in
            if case .text = part { return true }
            return false
        }
    }

    /// Whether a tool call is drawn as an approval: it waits for approval and the app handles the decision.
    static func showsApproval(_ call: MonarchAiToolCallPart, handlesApproval: Bool) -> Bool {
        handlesApproval && call.state == .pendingApproval
    }

    /// Whether a plan is drawn as a plan to review: in the rich variant, when the app handles the decision.
    static func reviewsPlan(variant: MonarchAiMessagePartsVariant, handlesPlan: Bool) -> Bool {
        variant == .rich && handlesPlan
    }

    /// The decision a plan is shown with: the part's own, else approved once a
    /// step has moved (history), else `nil`, which lets the plan keep its own.
    static func planDecision(_ plan: MonarchAiPlanPart) -> MonarchAiPlanDecision? {
        if let decision = plan.decision { return decision }
        return plan.steps.contains { $0.state != .todo } ? .approved : nil
    }

    /// The finish notice of a finished assistant reply that was cut short, filtered or refused, or `nil`.
    static func finishNotice(_ message: MonarchAiConversationMessage, labels: MonarchAiMessageLabels) -> String? {
        guard message.role == .assistant, isReplyDone(message), let reason = message.finishReason else { return nil }
        switch reason {
        case .length, .contentFilter, .refusal:
            return labels.finishNotice?(reason) ?? MonarchAiMessageStrings.finishNotice(reason)
        case .stop, .toolUse, .other:
            return nil
        }
    }

    /// The name of the message for VoiceOver: who said it.
    static func spokenRole(_ role: MonarchAiRole, labels: MonarchAiMessageLabels) -> String {
        switch role {
        case .user: labels.youSaid ?? MonarchAiMessageStrings.youSaid
        case .assistant: labels.assistantSaid ?? MonarchAiMessageStrings.assistantSaid
        case .system, .tool: labels.systemSaid ?? MonarchAiMessageStrings.systemSaid
        }
    }

    /// The name shown in the header: the agent's, or the built-in "Assistant".
    static func name(agent: MonarchAiAgentRef?, labels: MonarchAiMessageLabels) -> String {
        if let name = agent?.name, !name.isEmpty { return name }
        return labels.assistant ?? MonarchAiMessageStrings.assistant
    }

    /// The time of the message, such as "10:42 AM", in the given locale and
    /// time zone, or `nil` when it is hidden or `createdAt` is not a time.
    static func time(_ createdAt: String, isShown: Bool, locale: Locale, timeZone: TimeZone) -> String? {
        guard isShown, let date = MonarchAiTimestamp.date(from: createdAt) else { return nil }
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = timeZone
        let style = Date.FormatStyle(
            date: .omitted,
            time: .omitted,
            locale: locale,
            calendar: calendar,
            timeZone: timeZone
        ).monarchTime()
        return date.formatted(style)
    }

    /// The header read as one element: the name, the agent's role and the time.
    static func headerLabel(name: String, agentRole: String?, time: String?) -> String {
        [name, agentRole, time].compactMap { $0 }.filter { !$0.isEmpty }.joined(separator: ", ")
    }

    /// Whether the actions row is shown: turned on, not while editing,
    /// streaming or queued, and only for the person's and the assistant's messages.
    static func showsActions(_ message: MonarchAiConversationMessage, isShown: Bool, isEditing: Bool) -> Bool {
        guard isShown, !isEditing, !message.isStreaming, !message.isQueued else { return false }
        return message.role == .user || message.role == .assistant
    }

    /// The branch switcher is shown when the message has more than one alternative.
    static func branch(_ message: MonarchAiConversationMessage) -> MonarchAiBranchPosition? {
        guard let branch = message.branch, branch.count > 1 else { return nil }
        return branch
    }

    /// The source numbers of the message, from 1, in the order of its source parts.
    static func sourceNumbers(_ parts: [MonarchAiPart]) -> [String: Int] {
        var numbers: [String: Int] = [:]
        for part in parts {
            if case .source(let source) = part, numbers[source.id] == nil {
                numbers[source.id] = numbers.count + 1
            }
        }
        return numbers
    }

    /// The source a citation points at.
    static func source(_ id: String, in parts: [MonarchAiPart]) -> MonarchAiSourcePart? {
        for part in parts {
            if case .source(let source) = part, source.id == id { return source }
        }
        return nil
    }

    /// The address of a file part that can be opened: `http` or `https` only.
    static func fileURL(_ part: MonarchAiFilePart) -> URL? {
        guard let text = part.url, let url = URL(string: text), let scheme = url.scheme?.lowercased() else {
            return nil
        }
        return scheme == "http" || scheme == "https" ? url : nil
    }

    /// The retry delay of an error part, in seconds.
    static func retryAfter(_ part: MonarchAiErrorPart) -> TimeInterval? {
        part.retryAfterMs.map { TimeInterval($0) / 1000 }
    }
}
