import Foundation
import MonarchTokens
import SwiftUI
import Testing

@testable import MonarchUI

enum MonarchAiToolCallFixtures: ComponentFixtures {
    static let id = "ai-tool-call"

    static let search = MonarchAiToolCallPart(
        id: "call-1",
        name: "search_documents",
        input: ["query": "Q3 plan", "limit": 5],
        state: .succeeded,
        output: ["results": [["title": "Q3 plan.pdf", "score": 0.92]]],
        startedAt: "2026-03-02T09:00:00Z",
        endedAt: "2026-03-02T09:00:01.400Z"
    )

    /// Calls in a row with these states, each one second long once it ended.
    static func group(_ states: MonarchAiToolCallState...) -> [MonarchAiToolCallPart] {
        states.enumerated().map { index, state in
            let ended = state == .succeeded || state == .failed
            return MonarchAiToolCallPart(
                id: "g\(index)",
                name: index == 1 ? "search_documents" : "read_file",
                state: state,
                error: state == .failed ? "Not found" : nil,
                startedAt: ended ? "2026-03-02T09:00:00Z" : nil,
                endedAt: ended ? "2026-03-02T09:00:01Z" : nil
            )
        }
    }

    static let fixtures: [Fixture] =
        [
            Fixture("open with input and output") {
                MonarchAiToolCall(search, isExpanded: .constant(true)) { part in
                    part.input["query"]?.stringValue.map { "Searched documents for “\($0)”" }
                }
            },
            Fixture("failed with error") {
                MonarchAiToolCall(
                    MonarchAiToolCallPart(
                        id: "call-2",
                        name: "sendEmail",
                        input: ["to": "ada@example.com"],
                        state: .failed,
                        error: "The mail server did not answer in 30 seconds."
                    )
                )
            },
            Fixture("open, empty") {
                MonarchAiToolCall(
                    MonarchAiToolCallPart(id: "call-3", name: "fetch-weather", state: .running),
                    isExpanded: .constant(true)
                )
            },
            Fixture("truncated output") {
                MonarchAiToolCall(
                    MonarchAiToolCallPart(
                        id: "call-4",
                        name: "read_file",
                        input: ["path": "/logs/today.txt"],
                        state: .succeeded,
                        output: .string(String(repeating: "A line of a long log file.\n", count: 40))
                    ),
                    summary: "Read today's log",
                    systemImage: "doc.text",
                    isExpanded: .constant(true),
                    maxValueLength: 200
                )
            },
            Fixture("long title") {
                MonarchAiToolCall(
                    MonarchAiToolCallPart(id: "call-5", name: "x", state: .awaitingResult),
                    summary: String(repeating: "A summary that wraps across several lines. ", count: 4)
                )
            },
        ]
        + [
            Fixture("chips: running, done with a duration, failed") {
                VStack(alignment: .leading) {
                    MonarchAiToolCall(
                        MonarchAiToolCallPart(id: "chip-1", name: "search_documents", state: .running),
                        variant: .chip
                    )
                    MonarchAiToolCall(search, variant: .chip)
                    MonarchAiToolCall(
                        MonarchAiToolCallPart(id: "chip-3", name: "send_email", state: .failed, error: "No answer"),
                        variant: .chip
                    )
                }
            },
            Fixture("file edits: a card, a chip and the standalone chips") {
                VStack(alignment: .leading) {
                    MonarchAiToolCall(
                        MonarchAiToolCallPart(id: "edit-1", name: "edit_file", state: .succeeded),
                        fileEdit: MonarchAiToolFileEdit(path: "docs/plan.md", additions: 12, deletions: 3)
                    )
                    MonarchAiToolCall(
                        MonarchAiToolCallPart(id: "edit-2", name: "edit_file", state: .running),
                        variant: .chip,
                        fileEdit: MonarchAiToolFileEdit(path: "docs/plan.md", action: .renamed)
                    )
                    MonarchAiFileEditChip("docs/launch/summary.md", additions: 1_200, deletions: 1)
                    MonarchAiFileEditChip("notes/old.md", action: .deleted)
                    MonarchAiFileEditChip("ملاحظات/خطة.md", action: .created, additions: 4)
                }
            },
            Fixture("a group: done, running and open, waiting, failed") {
                VStack(alignment: .leading) {
                    MonarchAiToolCallGroup(group(.succeeded, .succeeded, .succeeded, .succeeded))
                    MonarchAiToolCallGroup(
                        group(.succeeded, .running, .awaitingResult),
                        itemVariant: .chip,
                        isExpanded: .constant(true),
                        fileEdit: { $0.id == "g0" ? MonarchAiToolFileEdit(path: "plan.md", additions: 2) : nil }
                    )
                    MonarchAiToolCallGroup(group(.succeeded, .pendingApproval))
                    MonarchAiToolCallGroup(group(.succeeded, .failed, .succeeded), isExpanded: .constant(true))
                    MonarchAiToolCallGroup(group(.succeeded, .succeeded), summary: "Checked the ledger")
                }
            },
        ]
        + MonarchAiToolApprovalOutcome.allCases.map { outcome in
            Fixture("approval \(outcome.rawValue)") {
                MonarchAiToolCall(
                    MonarchAiToolCallPart(
                        id: outcome.rawValue,
                        name: "send_email",
                        state: .cancelled,
                        approvalOutcome: outcome
                    )
                )
            }
        }
        + MonarchAiToolCallState.allCases.map { state in
            Fixture("state \(state.rawValue)") {
                MonarchAiToolCall(MonarchAiToolCallPart(id: state.rawValue, name: "create_invoice", state: state))
            }
        }
}

@Suite("MonarchAiToolCall")
struct MonarchAiToolCallTests {
    @Test("Tool names become words")
    func humanizedName() {
        #expect(MonarchAiToolCallTokens.humanizedName("search_documents") == "Search documents")
        #expect(MonarchAiToolCallTokens.humanizedName("searchDocuments") == "Search documents")
        #expect(MonarchAiToolCallTokens.humanizedName("search-documents") == "Search documents")
        #expect(MonarchAiToolCallTokens.humanizedName("crm.contacts/find") == "Crm contacts find")
        #expect(MonarchAiToolCallTokens.humanizedName("get2FA") == "Get2 fa")
        #expect(MonarchAiToolCallTokens.humanizedName("___") == "___")
    }

    @Test("The title is the summary, then the description, then the tool's label")
    func title() {
        let labels = ["search_documents": "Search the library"]
        #expect(MonarchAiToolCallTokens.toolLabel("search_documents", toolLabels: labels) == "Search the library")
        #expect(MonarchAiToolCallTokens.toolLabel("send_email", toolLabels: labels) == "Send email")
        #expect(MonarchAiToolCallTokens.title(summary: "S", described: "D", label: "L") == "S")
        #expect(MonarchAiToolCallTokens.title(summary: nil, described: "D", label: "L") == "D")
        #expect(MonarchAiToolCallTokens.title(summary: "", described: nil, label: "L") == "L")
    }

    @Test("Values are pretty JSON, and plain strings stay as they are")
    func formatted() {
        let object = MonarchAiToolCallTokens.formatted(["b": 1, "a": "x"])
        #expect(object.isJSON)
        #expect(object.text.contains("\"a\": \"x\""))
        #expect(object.text.contains("\n"))
        let keyA = object.text.range(of: "\"a\"")?.lowerBound
        let keyB = object.text.range(of: "\"b\"")?.lowerBound
        #expect(keyA != nil && keyB != nil && keyA! < keyB!)

        let embedded = MonarchAiToolCallTokens.formatted(.string("{\"q\":\"plan\"}"))
        #expect(embedded.isJSON)
        #expect(embedded.text.contains("\"q\": \"plan\""))

        let plain = MonarchAiToolCallTokens.formatted(.string("Hello"))
        #expect(!plain.isJSON)
        #expect(plain.text == "Hello")

        let broken = MonarchAiToolCallTokens.formatted(.string("{not json"))
        #expect(!broken.isJSON)
        #expect(broken.text == "{not json")
    }

    @Test("Long text is cut at a line end near the limit")
    func truncated() {
        let short = MonarchAiToolCallTokens.truncated("short", max: 10)
        #expect(short.text == "short" && !short.isTruncated)
        let unlimited = MonarchAiToolCallTokens.truncated("anything", max: 0)
        #expect(unlimited.text == "anything" && !unlimited.isTruncated)
        let lines = String(repeating: "123456789\n", count: 5)
        let cut = MonarchAiToolCallTokens.truncated(lines, max: 23)
        #expect(cut.isTruncated)
        #expect(cut.text == "123456789\n123456789")
        let noBreak = MonarchAiToolCallTokens.truncated(String(repeating: "a", count: 50), max: 20)
        #expect(noBreak.text.count == 20)
    }

    @Test("Streamed text stands in for an input that is still empty")
    func inputValue() {
        let streaming = MonarchAiToolCallPart(id: "1", name: "t", input: [:], state: .running, inputText: "{\"q\":")
        #expect(MonarchAiToolCallTokens.inputValue(streaming) == .string("{\"q\":"))
        let none = MonarchAiToolCallPart(id: "1", name: "t", state: .running)
        #expect(MonarchAiToolCallTokens.inputValue(none) == nil)
        let parsed = MonarchAiToolCallPart(id: "1", name: "t", input: ["q": "a"], state: .running, inputText: "x")
        #expect(MonarchAiToolCallTokens.inputValue(parsed) == ["q": "a"])
    }

    @Test("The duration comes from the ISO times and is written like the web")
    func duration() {
        let us = Locale(identifier: "en_US")
        let labels = MonarchAiToolCallLabels()
        let measured = MonarchAiToolCallTokens.duration(MonarchAiToolCallFixtures.search)
        #expect(measured.map { abs($0 - 1.4) < 0.001 } == true)
        let farCut = MonarchAiToolCallTokens.truncated(String(repeating: "123456789\n", count: 5), max: 25)
        #expect(farCut.text.count == 25)
        let open = MonarchAiToolCallPart(id: "1", name: "t", state: .running, startedAt: "2026-03-02T09:00:00Z")
        #expect(MonarchAiToolCallTokens.duration(open) == nil)
        let backwards = MonarchAiToolCallPart(
            id: "1",
            name: "t",
            state: .succeeded,
            startedAt: "2026-03-02T09:00:05Z",
            endedAt: "2026-03-02T09:00:00Z"
        )
        #expect(MonarchAiToolCallTokens.duration(backwards) == nil)
        #expect(MonarchAiToolCallTokens.durationText(0.4, locale: us, labels: labels) == "0.4s")
        #expect(MonarchAiToolCallTokens.durationText(0.01, locale: us, labels: labels) == "0.1s")
        #expect(MonarchAiToolCallTokens.durationText(12.3, locale: us, labels: labels) == "12s")
        #expect(MonarchAiToolCallTokens.durationText(125, locale: us, labels: labels) == "2m 05s")
        #expect(
            MonarchAiToolCallTokens.durationText(0.4, locale: Locale(identifier: "de_DE"), labels: labels) == "0,4s"
        )
        let custom = MonarchAiToolCallLabels(formatDuration: { "\(Int($0)) sec" })
        #expect(MonarchAiToolCallTokens.durationText(3, locale: us, labels: custom) == "3 sec")
    }

    @Test("Every state has a word, a tone and a distinct symbol")
    func states() {
        let symbols = Set(MonarchAiToolCallState.allCases.map { MonarchAiToolCallTokens.stateLook($0).symbol })
        #expect(symbols.count == MonarchAiToolCallState.allCases.count)
        #expect(MonarchAiToolCallTokens.stateLook(.failed).tone == .danger)
        #expect(MonarchAiToolCallTokens.stateLook(.succeeded).tone == .success)
        #expect(MonarchAiToolCallTokens.stateLook(.pendingApproval).tone == .warning)
        #expect(MonarchAiToolCallTokens.stateName(.succeeded, labels: MonarchAiToolCallLabels()) == "Done")
        #expect(
            MonarchAiToolCallTokens.stateName(.pendingApproval, labels: MonarchAiToolCallLabels())
                == "Waiting for approval"
        )
        let custom = MonarchAiToolCallLabels(state: { $0 == .failed ? "Broke" : "Other" })
        #expect(MonarchAiToolCallTokens.stateName(.failed, labels: custom) == "Broke")
        for state in MonarchAiToolCallState.allCases {
            #expect(MonarchAiToolCallStrings.state(state) != "monarch.aiToolCall.state.\(state.rawValue)")
        }
    }

    @Test("VoiceOver reads the row, the announcement and the notes")
    func accessibility() {
        let us = Locale(identifier: "en_US")
        let labels = MonarchAiToolCallLabels()
        #expect(
            MonarchAiToolCallTokens.rowLabel(title: "Search documents", state: "Done", duration: "1s")
                == "Search documents, Done, 1s"
        )
        #expect(MonarchAiToolCallTokens.rowLabel(title: "Search", state: "Running", duration: nil) == "Search, Running")
        #expect(
            MonarchAiToolCallTokens.announcement(label: "Search documents", state: "Done", labels: labels)
                == "Search documents: Done"
        )
        #expect(
            MonarchAiToolCallTokens.truncatedNote(shown: 4000, total: 52113, locale: us, labels: labels)
                == "Showing 4,000 of 52,113 characters"
        )
        #expect(MonarchAiToolCallStrings.errorLine("Error", "Timed out") == "Error: Timed out")
        #expect(MonarchAiToolCallStrings.toolLine("Tool", "send_email") == "Tool: send_email")
    }

    @Test("A chip has the subtle fill, the details a border, and the icon the AI tool role")
    func colours() {
        #expect(MonarchAiToolCallTokens.fill == \MonarchColorTokens.bgSubtle)
        #expect(MonarchAiToolCallTokens.border == \MonarchColorTokens.borderSubtle)
        #expect(MonarchAiToolCallTokens.detailsBorder == \MonarchColorTokens.borderDefault)
        #expect(MonarchAiToolCallTokens.toolIcon == \MonarchColorTokens.aiTool)
        #expect(MonarchAiToolCallTokens.errorText == \MonarchColorTokens.dangerStrong)
    }

    @Test("A call whose approval ended without a decision says so, with a clock, instead of Cancelled")
    func approvalEnded() {
        let none = MonarchAiToolCallLabels()
        func call(_ state: MonarchAiToolCallState, _ outcome: MonarchAiToolApprovalOutcome?) -> MonarchAiToolCallPart {
            MonarchAiToolCallPart(id: "t", name: "send_email", state: state, approvalOutcome: outcome)
        }
        #expect(MonarchAiToolCallTokens.stateName(call(.cancelled, .expired), labels: none) == "Approval expired")
        #expect(MonarchAiToolCallTokens.stateName(call(.cancelled, .timedOut), labels: none) == "Approval timed out")
        #expect(MonarchAiToolCallTokens.stateName(call(.failed, .failed), labels: none) == "Approval failed")
        #expect(MonarchAiToolCallTokens.stateName(call(.cancelled, nil), labels: none) == "Cancelled")
        // Still waiting: the state, not the outcome.
        #expect(
            MonarchAiToolCallTokens.stateName(call(.pendingApproval, .expired), labels: none) == "Waiting for approval"
        )
        #expect(MonarchAiToolCallTokens.stateLook(call(.cancelled, .expired)).symbol == "clock")
        #expect(MonarchAiToolCallTokens.stateLook(call(.cancelled, nil)).symbol == "minus.circle")
        let custom = MonarchAiToolCallLabels(approvalOutcome: { "Ended: \($0.rawValue)" })
        #expect(MonarchAiToolCallTokens.stateName(call(.cancelled, .timedOut), labels: custom) == "Ended: timed-out")
    }

    @Test("A file edit reads Edited plan.md with the lines added and removed, under a pencil")
    func fileEdit() {
        let none = MonarchAiToolCallLabels()
        let us = Locale(identifier: "en_US")
        #expect(MonarchAiToolCallTokens.fileBaseName("docs/plan.md") == "plan.md")
        #expect(MonarchAiToolCallTokens.fileBaseName("plan.md") == "plan.md")
        #expect(MonarchAiToolCallTokens.fileBaseName("docs/launch/") == "launch")
        #expect(MonarchAiToolCallTokens.fileBaseName("C:\\docs\\plan.md") == "plan.md")
        let edit = MonarchAiToolFileEdit(path: "docs/plan.md", additions: 12, deletions: 3)
        #expect(edit.action == .edited)
        #expect(MonarchAiToolCallTokens.fileEditTitle(edit, labels: none) == "Edited \u{2068}plan.md\u{2069}")
        let verbs = MonarchAiToolFileAction.allCases.map { MonarchAiToolCallTokens.fileAction($0, labels: none) }
        #expect(verbs == ["Created", "Edited", "Deleted", "Renamed"])
        #expect(MonarchAiToolCallTokens.additionsText(12, locale: us) == "+12")
        #expect(MonarchAiToolCallTokens.deletionsText(3, locale: us) == "\u{2212}3")
        #expect(MonarchAiToolCallTokens.additionsText(1_200, locale: us) == "+1,200")
        #expect(
            MonarchAiToolCallTokens.spokenLines(edit, locale: us, labels: none) == [
                "12 lines added", "3 lines removed",
            ]
        )
        let one = MonarchAiToolFileEdit(path: "a", additions: 1, deletions: 1)
        #expect(
            MonarchAiToolCallTokens.spokenLines(one, locale: us, labels: none) == ["1 line added", "1 line removed"]
        )
        #expect(MonarchAiToolCallTokens.spokenLines(MonarchAiToolFileEdit(path: "a"), locale: us, labels: none).isEmpty)
        let custom = MonarchAiToolCallLabels(
            fileAction: { _ in "Geändert" },
            linesAdded: { "\($0) neu" },
            linesRemoved: { "\($0) weg" }
        )
        #expect(MonarchAiToolCallTokens.fileEditTitle(edit, labels: custom) == "Geändert \u{2068}plan.md\u{2069}")
        #expect(MonarchAiToolCallTokens.spokenLines(edit, locale: us, labels: custom) == ["12 neu", "3 weg"])
        #expect(MonarchAiToolCallTokens.leadingSymbol(isFileEdit: true) == "pencil")
        #expect(MonarchAiToolCallTokens.leadingSymbol(isFileEdit: false) == "wrench")
        // The summary and describeTool still win over the file edit.
        #expect(
            MonarchAiToolCallTokens.title(summary: nil, described: nil, fileEdit: "Edited x", label: "L") == "Edited x"
        )
        #expect(MonarchAiToolCallTokens.title(summary: "S", described: nil, fileEdit: "Edited x", label: "L") == "S")
    }

    @Test("A chip says its state in words unless it is done, and is read as one line")
    func chip() {
        let done = MonarchAiToolCallPart(id: "t", name: "x", state: .succeeded)
        #expect(MonarchAiToolCallTokens.isQuiet(done))
        #expect(!MonarchAiToolCallTokens.isQuiet(MonarchAiToolCallPart(id: "t", name: "x", state: .running)))
        #expect(
            !MonarchAiToolCallTokens.isQuiet(
                MonarchAiToolCallPart(id: "t", name: "x", state: .succeeded, approvalOutcome: .failed)
            )
        )
        #expect(
            MonarchAiToolCallTokens.rowLabel(
                title: "Edited plan.md",
                lines: ["12 lines added", "3 lines removed"],
                state: nil,
                duration: "2s"
            ) == "Edited plan.md, 12 lines added, 3 lines removed, 2s"
        )
        #expect(MonarchAiToolCallTokens.rowLabel(title: "Search", state: "Running", duration: nil) == "Search, Running")
    }

    @Test("A group folds calls into one line: ran, running, waiting, failed, total time")
    func group() {
        typealias F = MonarchAiToolCallFixtures
        let none = MonarchAiToolCallGroupLabels()
        let us = Locale(identifier: "en_US")
        let done = F.group(.succeeded, .succeeded, .succeeded, .succeeded)
        #expect(MonarchAiToolCallTokens.groupState(done) == .done)
        #expect(MonarchAiToolCallTokens.groupSummary(done, toolLabels: [:], labels: none) == "Ran 4 steps")
        #expect(MonarchAiToolCallTokens.groupRan(1, labels: none) == "Ran 1 step")
        #expect(
            MonarchAiToolCallTokens.groupDuration(done, locale: us, labels: none, callLabels: MonarchAiToolCallLabels())
                == "4s"
        )
        let running = F.group(.succeeded, .running, .awaitingResult, .running)
        #expect(MonarchAiToolCallTokens.groupState(running) == .running)
        #expect(
            MonarchAiToolCallTokens.groupSummary(running, toolLabels: [:], labels: none)
                == "Running step 2 of 4: Search documents"
        )
        #expect(
            MonarchAiToolCallTokens.groupSummary(running, toolLabels: ["search_documents": "Find"], labels: none)
                == "Running step 2 of 4: Find"
        )
        // No total while it runs.
        #expect(
            MonarchAiToolCallTokens.groupDuration(
                running,
                locale: us,
                labels: none,
                callLabels: MonarchAiToolCallLabels()
            )
                == nil
        )
        let waiting = F.group(.running, .pendingApproval)
        #expect(MonarchAiToolCallTokens.groupState(waiting) == .waiting)
        #expect(MonarchAiToolCallTokens.groupSummary(waiting, toolLabels: [:], labels: none) == "Waiting for you")
        let failed = F.group(.succeeded, .failed, .succeeded)
        #expect(MonarchAiToolCallTokens.groupState(failed) == .failed)
        #expect(MonarchAiToolCallTokens.failedCount(failed) == 1)
        #expect(MonarchAiToolCallTokens.groupFailed(1, labels: none) == "1 failed")
        #expect(MonarchAiToolCallTokens.groupFailed(0, labels: none) == nil)
        #expect(
            MonarchAiToolCallTokens.groupLabel(summary: "Ran 3 steps", failed: "1 failed", duration: "3s")
                == "Ran 3 steps, 1 failed, 3s"
        )
        let symbols = Set(
            [MonarchAiToolCallTokens.GroupState.running, .waiting, .failed, .done].map {
                MonarchAiToolCallTokens.groupLook($0).symbol
            }
        )
        #expect(symbols.count == 4)
        let custom = MonarchAiToolCallGroupLabels(
            ran: { "\($0) Schritte" },
            running: { "\($0)/\($1) \($2)" },
            waiting: "Wartet",
            failed: { "\($0) Fehler" },
            formatDuration: { "\(Int($0)) Sek." }
        )
        #expect(MonarchAiToolCallTokens.groupSummary(done, toolLabels: [:], labels: custom) == "4 Schritte")
        #expect(
            MonarchAiToolCallTokens.groupSummary(running, toolLabels: [:], labels: custom) == "2/4 Search documents"
        )
        #expect(MonarchAiToolCallTokens.groupSummary(waiting, toolLabels: [:], labels: custom) == "Wartet")
        #expect(MonarchAiToolCallTokens.groupFailed(2, labels: custom) == "2 Fehler")
        #expect(
            MonarchAiToolCallTokens.groupDuration(
                done,
                locale: us,
                labels: custom,
                callLabels: MonarchAiToolCallLabels()
            )
                == "4 Sek."
        )
        #expect(MonarchAiToolCallStrings.groupSteps == "Steps")
    }

    @Test("A group announces its outcome once, when it stops running, never the steps one by one")
    func groupAnnouncement() {
        typealias F = MonarchAiToolCallFixtures
        let none = MonarchAiToolCallGroupLabels()
        let done = F.group(.succeeded, .succeeded)
        let failed = F.group(.succeeded, .failed, .failed)
        #expect(
            MonarchAiToolCallTokens.groupAnnouncement(from: .running, to: .done, parts: done, labels: none)
                == "Ran 2 steps"
        )
        #expect(
            MonarchAiToolCallTokens.groupAnnouncement(from: .running, to: .failed, parts: failed, labels: none)
                == "Ran 3 steps, 2 failed"
        )
        #expect(
            MonarchAiToolCallTokens.groupAnnouncement(from: .running, to: .waiting, parts: done, labels: none) == nil
        )
        #expect(MonarchAiToolCallTokens.groupAnnouncement(from: .waiting, to: .done, parts: done, labels: none) == nil)
        #expect(MonarchAiToolCallTokens.groupAnnouncement(from: .done, to: .failed, parts: failed, labels: none) == nil)
    }

    @Test("The built-in strings resolve")
    func strings() {
        #expect(MonarchAiToolCallStrings.input == "Input")
        #expect(MonarchAiToolCallStrings.output == "Output")
        #expect(MonarchAiToolCallStrings.error == "Error")
        #expect(MonarchAiToolCallStrings.tool == "Tool")
        #expect(MonarchAiToolCallStrings.empty == "No details yet.")
        #expect(MonarchAiToolCallStrings.showMore == "Show all")
    }

    @Test("An open card is taller than a closed one")
    @MainActor
    func layout() {
        let closed = Host.layout(MonarchAiToolCall(MonarchAiToolCallFixtures.search))
        let open = Host.layout(MonarchAiToolCall(MonarchAiToolCallFixtures.search, isExpanded: .constant(true)))
        #expect(open.height > closed.height)
        #expect(closed.height >= MonarchAccessibility.minimumHitTarget)
    }
}
