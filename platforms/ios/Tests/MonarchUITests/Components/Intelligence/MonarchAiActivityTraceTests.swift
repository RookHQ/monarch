import Foundation
import SwiftUI
import Testing

@_spi(Experimental) @testable import MonarchUI

enum MonarchAiActivityTraceFixtures: ComponentFixtures {
    static let id = "ai-activity-trace"

    static let finished: [MonarchAiActivityItem] = [
        .reasoning(
            id: "r1",
            text: "The question is about last quarter, so start with the report and the forecast.",
            durationMs: 4_000
        ),
        .search(id: "s1", query: "Q3 revenue report", sourceCount: 8, durationMs: 6_000),
        .step(id: "p1", label: "Read the two newest reports", detail: "14 pages", durationMs: 18_000),
        .edit(id: "e1", path: "docs/launch/summary.md", additions: 12, deletions: 3, durationMs: 9_000),
        .tool(id: "t1", name: "send_summary", label: "Sent the summary to the team", durationMs: 5_000),
    ]

    static let working: [MonarchAiActivityItem] = [
        .reasoning(id: "r1", text: "", isRedacted: true, durationMs: 2_000),
        .search(id: "s1", query: "Q3 report", state: .running),
    ]

    static let failed: [MonarchAiActivityItem] = [
        .search(id: "s1", query: "Q3 report", sourceCount: 1, durationMs: 3_000),
        .tool(id: "t1", name: "send_summary", state: .failed, durationMs: 1_000),
        .edit(id: "e1", path: "notes/old.md", action: .deleted),
    ]

    static let fixtures: [Fixture] = [
        Fixture("finished, closed") {
            MonarchAiActivityTrace(finished).environment(\.locale, Locale(identifier: "en_US"))
        },
        Fixture("finished, open") {
            MonarchAiActivityTrace(finished, isExpanded: .constant(true))
        },
        Fixture("working, closed and open") {
            VStack {
                MonarchAiActivityTrace(working)
                MonarchAiActivityTrace(working, isExpanded: .constant(true))
                MonarchAiActivityTrace([.reasoning(id: "r", text: "Checking the numbers", state: .running)])
            }
        },
        Fixture("failed, open, with tool labels and a given total") {
            MonarchAiActivityTrace(
                failed,
                durationMs: 75_000,
                toolLabels: ["send_summary": "Send the summary"],
                isExpanded: .constant(true)
            )
        },
        Fixture("empty, and right-to-left text") {
            VStack {
                MonarchAiActivityTrace([])
                MonarchAiActivityTrace(
                    [
                        .reasoning(id: "r", text: "ابدأ بالتقرير ثم التوقعات."),
                        .search(id: "s", query: "تقرير الربع الثالث", sourceCount: 3),
                        .edit(id: "e", path: "ملاحظات/خطة.md", additions: 2),
                    ],
                    isExpanded: .constant(true)
                )
            }
        },
    ]
}

@Suite("MonarchAiActivityTrace")
struct MonarchAiActivityTraceTests {
    private typealias Tokens = MonarchAiActivityTraceTokens
    private typealias F = MonarchAiActivityTraceFixtures
    private let none = MonarchAiActivityTraceLabels()
    private let us = Locale(identifier: "en_US")

    @Test("Closed: the current line while it works, then Worked for 42s, and the failures")
    func summary() {
        #expect(
            Tokens.summary(F.finished, durationMs: nil, toolLabels: [:], locale: us, labels: none) == "Worked for 42s"
        )
        #expect(
            Tokens.summary(F.finished, durationMs: 65_000, toolLabels: [:], locale: us, labels: none)
                == "Worked for 1m 5s"
        )
        #expect(Tokens.summary([], durationMs: nil, toolLabels: [:], locale: us, labels: none) == "Worked")
        #expect(
            Tokens.summary(F.working, durationMs: nil, toolLabels: [:], locale: us, labels: none)
                == "Searching for “Q3 report”…"
        )
        #expect(Tokens.failedText(F.failed, labels: none) == "1 failed")
        #expect(Tokens.failedText(F.finished, labels: none) == nil)
        // No count of failures while it still works.
        #expect(Tokens.failedText(F.failed + F.working, labels: none) == nil)
        #expect(Tokens.summarySymbol(F.finished) == "cpu")
        #expect(Tokens.summarySymbol(F.failed) == "xmark.circle")
        #expect(Tokens.summarySymbol(F.working) == "arrow.triangle.2.circlepath")
        #expect(
            Tokens.summaryLabel(summary: "Worked for 42s", failed: "1 failed", labels: none)
                == "Assistant activity: Worked for 42s, 1 failed"
        )
        #expect(MonarchAiActivityTraceStrings.working == "Working…")
        #expect(MonarchAiActivityTraceStrings.list == "Activity")
    }

    @Test("Open: each line in plain words with its counts, state and duration, word for word")
    func lines() {
        func text(_ item: MonarchAiActivityItem) -> String { Tokens.lineText(item, toolLabels: [:], labels: none) }
        #expect(text(F.finished[0]) == "Thought")
        #expect(text(.reasoning(id: "r", text: "x", state: .running)) == "Thinking")
        #expect(text(F.working[0]) == "Reasoning hidden")
        #expect(text(F.finished[1]) == "Searched for “Q3 revenue report”")
        #expect(text(F.working[1]) == "Searching for “Q3 report”")
        #expect(text(F.finished[2]) == "Read the two newest reports")
        #expect(text(F.finished[3]) == "Edited \u{2068}summary.md\u{2069}")
        #expect(text(F.failed[2]) == "Deleted \u{2068}old.md\u{2069}")
        #expect(text(F.finished[4]) == "Sent the summary to the team")
        #expect(text(F.failed[1]) == "Send summary")
        #expect(Tokens.lineText(F.failed[1], toolLabels: ["send_summary": "Send it"], labels: none) == "Send it")
        #expect(Tokens.sources(F.finished[1], locale: us, labels: none) == "8 sources")
        #expect(Tokens.sources(F.failed[0], locale: us, labels: none) == "1 source")
        #expect(Tokens.sources(F.working[1], locale: us, labels: none) == nil)
        #expect(
            Tokens.detail(F.finished[0])
                == "The question is about last quarter, so start with the report and the forecast."
        )
        #expect(Tokens.detail(F.working[0]) == nil)
        #expect(Tokens.detail(F.finished[2]) == "14 pages")
        #expect(Tokens.detail(F.finished[1]) == nil)
        #expect(Tokens.duration(F.finished[2], locale: us, labels: none) == "18s")
        #expect(
            Tokens.duration(.search(id: "s", query: "q", state: .running, durationMs: 4_000), locale: us, labels: none)
                == nil
        )
        #expect(
            MonarchAiActivityState.allCases.map { Tokens.stateName($0, labels: none) } == [
                "In progress", "Done", "Failed",
            ]
        )
        #expect(
            Tokens.lineLabel(F.finished[3], toolLabels: [:], locale: us, labels: none)
                == "Edited \u{2068}summary.md\u{2069}, 12 lines added, 3 lines removed, Done, 9s"
        )
        #expect(
            Tokens.lineLabel(F.finished[1], toolLabels: [:], locale: us, labels: none)
                == "Searched for “Q3 revenue report”, 8 sources, Done, 6s"
        )
        #expect(Tokens.lineLabel(F.failed[1], toolLabels: [:], locale: us, labels: none) == "Send summary, Failed, 1s")
    }

    @Test("Each kind has the mapped symbol; a running or failed line shows its state instead")
    func symbols() {
        #expect(Tokens.symbol(F.finished[0]) == "cpu")
        #expect(Tokens.symbol(F.finished[1]) == "magnifyingglass")
        #expect(Tokens.symbol(F.finished[2]) == "checkmark")
        #expect(Tokens.symbol(F.finished[3]) == "pencil")
        #expect(Tokens.symbol(F.finished[4]) == "wrench")
        #expect(Tokens.symbol(F.failed[1]) == "xmark.circle")
        #expect(Tokens.symbol(F.working[1]) == "arrow.triangle.2.circlepath")
    }

    @Test("The outcome is announced once, when the work ends, never line by line")
    func announcement() {
        func said(_ wasWorking: Bool, _ items: [MonarchAiActivityItem]) -> String? {
            Tokens.announcement(wasWorking: wasWorking, items: items, durationMs: nil, locale: us, labels: none)
        }
        #expect(said(true, F.finished) == "Worked for 42s")
        #expect(said(true, F.failed) == "Worked for 4s, 1 failed")
        #expect(said(false, F.finished) == nil)
        #expect(said(true, F.working) == nil)
        #expect(said(false, F.working) == nil)
    }

    @Test("Every string can be replaced")
    func labels() {
        let custom = MonarchAiActivityTraceLabels(
            prefix: "",
            working: "Arbeitet…",
            workedFor: { "Fertig nach \($0)" },
            worked: "Fertig",
            failedCount: { "\($0) Fehler" },
            duration: { "\($0) Sek." },
            thought: "Gedacht",
            searched: { "Gesucht: \($0)" },
            sources: { "\($0) Quellen" },
            fileAction: { _ in "Geändert" },
            linesAdded: { "\($0) neu" },
            state: { $0 == .done ? "Fertig" : "Offen" }
        )
        #expect(
            Tokens.summary(F.finished, durationMs: nil, toolLabels: [:], locale: us, labels: custom)
                == "Fertig nach 42 Sek."
        )
        #expect(Tokens.summary([], durationMs: nil, toolLabels: [:], locale: us, labels: custom) == "Fertig")
        #expect(Tokens.failedText(F.failed, labels: custom) == "1 Fehler")
        #expect(Tokens.lineText(F.finished[0], toolLabels: [:], labels: custom) == "Gedacht")
        #expect(Tokens.lineText(F.finished[1], toolLabels: [:], labels: custom) == "Gesucht: Q3 revenue report")
        #expect(Tokens.sources(F.finished[1], locale: us, labels: custom) == "8 Quellen")
        #expect(
            Tokens.lineText(F.finished[3], toolLabels: [:], labels: custom) == "Geändert \u{2068}summary.md\u{2069}"
        )
        #expect(Tokens.summaryLabel(summary: "Fertig", failed: nil, labels: custom) == "Fertig")
        #expect(
            Tokens.lineLabel(F.finished[3], toolLabels: [:], locale: us, labels: custom)
                == "Geändert \u{2068}summary.md\u{2069}, 12 neu, 3 lines removed, Fertig, 9 Sek."
        )
    }

    @Test("A message's reasoning, tool calls and plan steps become lines; a call that waits for approval stays out")
    func fromParts() {
        let parts: [MonarchAiPart] = [
            .reasoning(MonarchAiReasoningPart(text: "Check the ledger.", durationMs: 2_000)),
            .text(MonarchAiTextPart(text: "Looking.")),
            .toolCall(
                MonarchAiToolCallPart(
                    id: "t1",
                    name: "search_documents",
                    input: ["query": "invoices"],
                    state: .succeeded,
                    startedAt: "2026-03-02T10:15:00.000Z",
                    endedAt: "2026-03-02T10:15:01.600Z"
                )
            ),
            .toolCall(MonarchAiToolCallPart(id: "t2", name: "send_email", state: .pendingApproval)),
            .toolCall(MonarchAiToolCallPart(id: "t3", name: "read_file", state: .running)),
            .toolCall(MonarchAiToolCallPart(id: "t4", name: "edit_file", state: .failed)),
            .plan(
                MonarchAiPlanPart(
                    id: "p",
                    steps: [
                        MonarchAiPlanStep(
                            id: "a",
                            label: "Find invoices",
                            state: .done,
                            startedAt: "2026-03-02T10:15:00.000Z",
                            endedAt: "2026-03-02T10:15:23.000Z",
                            detail: "3 invoices"
                        ),
                        MonarchAiPlanStep(id: "b", label: "Draft reminders", state: .active),
                        MonarchAiPlanStep(id: "c", label: "Send", state: .todo),
                        MonarchAiPlanStep(id: "d", label: "Archive", state: .skipped),
                    ]
                )
            ),
        ]
        let items = MonarchAiActivityItem.items(
            from: parts,
            toolLabels: ["read_file": "Read a file"],
            classifyTool: { call in
                call.name == "search_documents"
                    ? .search(id: call.id, query: call.input["query"]?.stringValue ?? "", sourceCount: 2)
                    : nil
            }
        )
        #expect(items.map(\.id) == ["reasoning-0", "t1", "t3", "t4", "plan-p-a", "plan-p-b"])
        #expect(items[0] == .reasoning(id: "reasoning-0", text: "Check the ledger.", durationMs: 2_000))
        #expect(items[1] == .search(id: "t1", query: "invoices", sourceCount: 2))
        #expect(items[2] == .tool(id: "t3", name: "read_file", label: "Read a file", state: .running))
        #expect(items[3] == .tool(id: "t4", name: "edit_file", state: .failed))
        #expect(items[4] == .step(id: "plan-p-a", label: "Find invoices", detail: "3 invoices", durationMs: 23_000))
        #expect(items[5].state == .running)
        // Without a classifier a tool call is a tool line with its duration.
        let plain = MonarchAiActivityItem.items(from: parts)
        #expect(plain[1] == .tool(id: "t1", name: "search_documents", durationMs: 1_600))
        #expect(Tokens.durationMs(from: "2026-03-02T10:15:01.000Z", to: "2026-03-02T10:15:00.000Z") == nil)
        #expect(Tokens.durationMs(from: nil, to: "2026-03-02T10:15:00.000Z") == nil)
    }

    @Test("Built-in strings resolve")
    func strings() {
        let all =
            [
                MonarchAiActivityTraceStrings.prefix, MonarchAiActivityTraceStrings.working,
                MonarchAiActivityTraceStrings.worked, MonarchAiActivityTraceStrings.list,
                MonarchAiActivityTraceStrings.thinking, MonarchAiActivityTraceStrings.thought,
                MonarchAiActivityTraceStrings.reasoningHidden, MonarchAiActivityTraceStrings.workedFor("1s"),
                MonarchAiActivityTraceStrings.failedCount(1), MonarchAiActivityTraceStrings.current("x"),
                MonarchAiActivityTraceStrings.searching("x"), MonarchAiActivityTraceStrings.searched("x"),
                MonarchAiActivityTraceStrings.sources(1, "1"), MonarchAiActivityTraceStrings.sources(2, "2"),
                MonarchAiActivityTraceStrings.edit("Edited", "a"),
            ] + MonarchAiActivityState.allCases.map(MonarchAiActivityTraceStrings.state)
        for string in all {
            #expect(!string.hasPrefix("monarch."))
        }
    }
}
