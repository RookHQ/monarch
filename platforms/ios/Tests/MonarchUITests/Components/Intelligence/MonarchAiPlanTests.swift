import MonarchTokens
import SwiftUI
import Testing

@_spi(Experimental) @testable import MonarchUI

enum MonarchAiPlanFixtures: ComponentFixtures {
    static let id = "ai-plan"
    static let steps = [
        MonarchAiPlanStep(id: "find", label: "Find the three open invoices"),
        MonarchAiPlanStep(id: "draft", label: "Draft a reminder for each customer"),
        MonarchAiPlanStep(id: "send", label: "Send the reminders"),
    ]
    static let running = [
        MonarchAiPlanStep(id: "find", label: "Find the three open invoices", state: .done),
        MonarchAiPlanStep(id: "draft", label: "Draft a reminder for each customer", state: .active),
        MonarchAiPlanStep(id: "send", label: "Send the reminders"),
    ]

    /// 65 seconds after the first step of the running plans started.
    static let runNow = Date(timeIntervalSince1970: 1_772_446_565)

    static let runningPart = MonarchAiPlanPart(
        id: "run",
        steps: [
            MonarchAiPlanStep(
                id: "find",
                label: "Find the three open invoices",
                state: .done,
                startedAt: "2026-03-02T10:15:00.000Z",
                endedAt: "2026-03-02T10:15:23.000Z",
                detail: "3 invoices"
            ),
            MonarchAiPlanStep(
                id: "draft",
                label: "Draft a reminder for each customer",
                state: .active,
                startedAt: "2026-03-02T10:15:23.000Z"
            ),
            MonarchAiPlanStep(id: "send", label: "Send the reminders"),
        ]
    )

    static var waitingPart: MonarchAiPlanPart {
        var part = runningPart
        part.steps[1].state = .done
        part.steps[1].endedAt = "2026-03-02T10:15:50.000Z"
        part.steps[2].isAwaitingApproval = true
        return part
    }

    static func finishedPart(failed: Bool) -> MonarchAiPlanPart {
        var part = runningPart
        part.steps[1].state = failed ? .failed : .done
        part.steps[1].endedAt = "2026-03-02T10:16:40.000Z"
        part.steps[2].state = .skipped
        return part
    }

    static let fixtures = [
        Fixture("pending, editable") {
            MonarchAiPlan(MonarchAiPlanPart(steps: steps))
        },
        Fixture("pending, read-only") {
            MonarchAiPlan(MonarchAiPlanPart(steps: steps), isEditable: false)
        },
        Fixture("approved, running") {
            MonarchAiPlan(MonarchAiPlanPart(steps: running), decision: .approved)
        },
        Fixture("approved, running with times, a detail and Pause and Stop") {
            MonarchAiPlan(runningPart, decision: .approved, onPause: {}, onStop: {})
                .monarchNow(runNow)
        },
        Fixture("approved, a step waits for the go-ahead") {
            MonarchAiPlan(waitingPart, decision: .approved, onStop: {}, onApproveStep: { _ in }, onRejectStep: { _ in })
                .monarchNow(runNow)
        },
        Fixture("approved, paused, stopped, finished and finished with a problem") {
            VStack {
                MonarchAiPlan(runningPart, decision: .approved, runState: .paused, onResume: {}, onStop: {})
                MonarchAiPlan(runningPart, decision: .approved, runState: .stopped, onResume: {}, onStop: {})
                MonarchAiPlan(finishedPart(failed: false), decision: .approved, onPause: {})
                MonarchAiPlan(finishedPart(failed: true), decision: .approved)
            }
            .monarchNow(runNow)
        },
        Fixture("rejected") {
            MonarchAiPlan(MonarchAiPlanPart(steps: steps), decision: .rejected)
        },
        Fixture("empty step, approve disabled") {
            MonarchAiPlan(MonarchAiPlanPart(steps: [MonarchAiPlanStep(id: "x", label: "  ")]))
        },
        Fixture("long step") {
            MonarchAiPlan(
                MonarchAiPlanPart(steps: [
                    MonarchAiPlanStep(
                        id: "long",
                        label:
                            "Compare every clause of the supplier agreement with the standard terms and list each difference"
                    )
                ]),
                labels: MonarchAiPlanLabels(title: "Contract review")
            )
        },
    ]
}

@Suite("MonarchAiPlan")
struct MonarchAiPlanTests {
    private let steps = MonarchAiPlanFixtures.steps
    private let labels = MonarchAiPlanLabels()

    @Test("A decided or non-editable plan is read-only")
    func readOnly() {
        #expect(!MonarchAiPlanTokens.isReadOnly(decision: .pending, isEditable: true))
        #expect(MonarchAiPlanTokens.isReadOnly(decision: .pending, isEditable: false))
        #expect(MonarchAiPlanTokens.isReadOnly(decision: .approved, isEditable: true))
        #expect(MonarchAiPlanTokens.isReadOnly(decision: .rejected, isEditable: true))
    }

    @Test("Approve and Reject show while pending, unless the app owns the decision and listens to nothing")
    func decisionButtons() {
        #expect(MonarchAiPlanTokens.showsDecision(decision: .pending, isControlled: false, hasHandlers: false))
        #expect(MonarchAiPlanTokens.showsDecision(decision: .pending, isControlled: true, hasHandlers: true))
        #expect(!MonarchAiPlanTokens.showsDecision(decision: .pending, isControlled: true, hasHandlers: false))
        #expect(!MonarchAiPlanTokens.showsDecision(decision: .approved, isControlled: false, hasHandlers: true))
    }

    @Test("Approved steps are trimmed and empty steps dropped")
    func cleaning() {
        let messy = [
            MonarchAiPlanStep(id: "a", label: "  Find invoices "),
            MonarchAiPlanStep(id: "b", label: "   "),
            MonarchAiPlanStep(id: "c", label: "Send", state: .done),
        ]
        let cleaned = MonarchAiPlanTokens.cleaned(messy)
        #expect(cleaned.map(\.id) == ["a", "c"])
        #expect(cleaned.map(\.label) == ["Find invoices", "Send"])
        #expect(cleaned[1].state == .done)
        #expect(MonarchAiPlanTokens.shownSteps(messy, decision: .pending).count == 3)
        #expect(MonarchAiPlanTokens.shownSteps(messy, decision: .approved).count == 2)
    }

    @Test("Moving swaps one place and stops at the ends")
    func moving() {
        let down = MonarchAiPlanTokens.moving(steps, id: "find", direction: .down)
        #expect(down?.steps.map(\.id) == ["draft", "find", "send"])
        #expect(down?.index == 1)
        #expect(
            MonarchAiPlanTokens.moving(steps, id: "send", direction: .backward)?.steps.map(\.id) == [
                "find", "send", "draft",
            ]
        )
        #expect(MonarchAiPlanTokens.moving(steps, id: "find", direction: .up) == nil)
        #expect(MonarchAiPlanTokens.moving(steps, id: "send", direction: .forward) == nil)
        #expect(MonarchAiPlanTokens.moving(steps, id: "missing", direction: .down) == nil)
    }

    @Test("Dropping takes the target's place")
    func dropping() {
        let forward = MonarchAiPlanTokens.dropping(steps, id: "find", onto: "send")
        #expect(forward?.steps.map(\.id) == ["draft", "send", "find"])
        #expect(forward?.index == 2)
        let back = MonarchAiPlanTokens.dropping(steps, id: "send", onto: "find")
        #expect(back?.steps.map(\.id) == ["send", "find", "draft"])
        #expect(MonarchAiPlanTokens.dropping(steps, id: "find", onto: "find") == nil)
        #expect(MonarchAiPlanTokens.dropping(steps, id: "x", onto: "find") == nil)
    }

    @Test("New steps are empty, inserted after an index, with unused ids")
    func inserting() {
        let added = MonarchAiPlanTokens.inserting(steps, newID: "new-1", after: 2)
        #expect(added.map(\.id) == ["find", "draft", "send", "new-1"])
        #expect(added[3].label.isEmpty && added[3].state == .todo)
        #expect(MonarchAiPlanTokens.inserting([], newID: "n", after: -1).map(\.id) == ["n"])
        let taken = steps + [MonarchAiPlanStep(id: "new-1", label: "x")]
        #expect(MonarchAiPlanTokens.newID(counter: 1, existing: taken) == "new-2")
    }

    @Test("Spoken names and announcements")
    func accessibility() {
        #expect(MonarchAiPlanTokens.name(of: steps[0], at: 0, labels: labels) == "Find the three open invoices")
        #expect(MonarchAiPlanTokens.name(of: MonarchAiPlanStep(id: "e", label: " "), at: 1, labels: labels) == "step 2")
        #expect(MonarchAiPlanStrings.stepLabel(2) == "Step 2")
        #expect(MonarchAiPlanStrings.reorder("Send") == "Reorder Send")
        #expect(MonarchAiPlanStrings.moved("Send", position: 1, total: 3) == "Send, position 1 of 3")
        #expect(MonarchAiPlanStrings.remove("Send") == "Remove Send")
        #expect(MonarchAiPlanStrings.removed("Send") == "Removed Send")
        #expect(MonarchAiPlanTokens.announcement(for: .pending, labels: labels) == nil)
        #expect(
            MonarchAiPlanTokens.announcement(for: .approved, labels: labels)
                == "Plan approved. The assistant is working through it."
        )
        let custom = MonarchAiPlanLabels(rejectedNotice: "Refusé")
        #expect(MonarchAiPlanTokens.announcement(for: .rejected, labels: custom) == "Refusé")
    }

    @Test("The description follows the decision and whether the plan can be edited")
    func description() {
        let base = "The assistant will take these steps after you approve. Nothing runs until then."
        #expect(MonarchAiPlanTokens.description(decision: .pending, isReadOnly: true, labels: labels) == base)
        #expect(
            MonarchAiPlanTokens.description(decision: .pending, isReadOnly: false, labels: labels)
                == "\(base) You can edit, reorder, add or remove steps first."
        )
        #expect(
            MonarchAiPlanTokens.description(decision: .rejected, isReadOnly: true, labels: labels)
                == "Plan rejected. The assistant will not take these steps."
        )
    }

    private typealias Tokens = MonarchAiPlanTokens

    @Test("The run of an approved plan comes from its steps and its run state")
    func run() {
        typealias F = MonarchAiPlanFixtures
        #expect(MonarchAiPlanRun(F.runningPart) == .running)
        #expect(MonarchAiPlanRun(F.waitingPart) == .waiting)
        #expect(MonarchAiPlanRun(F.finishedPart(failed: false)) == .done)
        #expect(MonarchAiPlanRun(F.finishedPart(failed: true)) == .failed)
        #expect(MonarchAiPlanRun(F.runningPart, runState: .paused) == .paused)
        #expect(MonarchAiPlanRun(F.runningPart, runState: .stopped) == .stopped)
        // Stopped wins over everything; waiting wins over paused; finished wins over paused.
        #expect(MonarchAiPlanRun(F.finishedPart(failed: false), runState: .stopped) == .stopped)
        #expect(MonarchAiPlanRun(F.waitingPart, runState: .paused) == .waiting)
        #expect(MonarchAiPlanRun(F.finishedPart(failed: false), runState: .paused) == .done)
        var own = F.runningPart
        own.runState = .paused
        #expect(MonarchAiPlanRun(own) == .paused)
        #expect(MonarchAiPlanRun(own, runState: .running) == .running)
        #expect(MonarchAiPlanRun(MonarchAiPlanPart(steps: [])) == .running)
        #expect(MonarchAiPlanRun.allCases.filter(\.hasEnded) == [.stopped, .done, .failed])
        // A step that waits but has ended no longer waits.
        var skipped = F.waitingPart
        skipped.steps[2].state = .skipped
        #expect(MonarchAiPlanRun(skipped) == .done)
        #expect(Tokens.waitingStep(skipped.steps) == nil)
        #expect(Tokens.waitingStep(F.waitingPart.steps)?.id == "send")
    }

    @Test("The run bar says the state in words, the step and the time, word for word")
    func runBar() {
        typealias F = MonarchAiPlanFixtures
        let none = MonarchAiPlanLabels()
        let names = MonarchAiPlanRun.allCases.map { Tokens.runName($0, labels: none) }
        #expect(names == ["Working", "Waiting for you", "Paused", "Stopped", "Finished", "Finished with a problem"])
        #expect(Tokens.progressText(F.runningPart.steps, labels: none) == "Step 2 of 3")
        #expect(Tokens.position(F.waitingPart.steps) == 3)
        #expect(Tokens.position(F.finishedPart(failed: false).steps) == 3)
        #expect(Tokens.elapsedText(65, labels: none) == "1:05")
        #expect(Tokens.elapsedText(5.9, labels: none) == "0:05")
        #expect(Tokens.elapsedText(3_723, labels: none) == "1:02:03")
        #expect(Tokens.elapsedText(-4, labels: none) == "0:00")
        #expect(Tokens.totalElapsed(F.runningPart.steps, run: .running, now: F.runNow) == 65)
        #expect(Tokens.totalElapsed(F.runningPart.steps, run: .running, now: nil) == nil)
        #expect(Tokens.totalElapsed(F.finishedPart(failed: false).steps, run: .done, now: F.runNow) == 100)
        #expect(Tokens.totalElapsed([MonarchAiPlanStep(id: "a", label: "A")], run: .running, now: F.runNow) == nil)
        #expect(Tokens.runSymbol(.waiting) == "exclamationmark.triangle")
        #expect(Tokens.runSymbol(.running) == "clock")
        #expect(
            Tokens.runLabel(state: "Working", position: "Step 2 of 3", elapsed: "1:05") == "Working, Step 2 of 3, 1:05"
        )
        #expect(Tokens.runLabel(state: "Finished", position: nil, elapsed: nil) == "Finished")
        #expect(Tokens.ticks(.running, steps: F.runningPart.steps))
        #expect(!Tokens.ticks(.done, steps: F.runningPart.steps))
        #expect(!Tokens.ticks(.running, steps: [MonarchAiPlanStep(id: "a", label: "A")]))
        let custom = MonarchAiPlanLabels(
            runState: { $0 == .running ? "Läuft" : "Anders" },
            progress: { "\($0)/\($1)" },
            elapsed: { "\(Int($0)) s" }
        )
        #expect(Tokens.runName(.running, labels: custom) == "Läuft")
        #expect(Tokens.progressText(F.runningPart.steps, labels: custom) == "2/3")
        #expect(Tokens.elapsedText(65, labels: custom) == "65 s")
    }

    @Test("Each step shows its time and its detail; the approved labels keep the live progress")
    func stepProgress() {
        typealias F = MonarchAiPlanFixtures
        let none = MonarchAiPlanLabels()
        #expect(Tokens.stepElapsed(F.runningPart.steps[0], now: F.runNow) == 23)
        #expect(Tokens.stepElapsed(F.runningPart.steps[1], now: F.runNow) == 42)
        #expect(Tokens.stepElapsed(F.runningPart.steps[1], now: nil) == nil)
        #expect(Tokens.stepElapsed(F.runningPart.steps[2], now: F.runNow) == nil)
        let details = Tokens.details(F.runningPart.steps, now: F.runNow, labels: none)
        #expect(details == ["find": "0:23 · 3 invoices", "draft": "0:42"])
        var only = F.runningPart.steps[2]
        only.detail = "Waiting for the list"
        #expect(Tokens.details([only], now: nil, labels: none) == ["send": "Waiting for the list"])
        // The person renamed a step before approving; the live part still has the old label.
        var draft = F.runningPart.steps
        draft[1].label = "  Draft the reminders  "
        draft[1].state = .todo
        draft.append(MonarchAiPlanStep(id: "new-1", label: " "))
        let live = Tokens.liveSteps(draft, part: F.runningPart)
        #expect(live.map(\.label) == ["Find the three open invoices", "Draft the reminders", "Send the reminders"])
        #expect(live[1].state == .active)
        #expect(live[1].startedAt == "2026-03-02T10:15:23.000Z")
    }

    @Test("Waiting for you is announced once with the step; paused and stopped by name; clocks never")
    func runAnnouncements() {
        typealias F = MonarchAiPlanFixtures
        let none = MonarchAiPlanLabels()
        let running = Tokens.RunMoment(run: .running, waiting: nil)
        let waiting = Tokens.RunMoment(run: .waiting, waiting: F.waitingPart.steps[2])
        #expect(
            Tokens.runAnnouncement(from: running, to: waiting, labels: none) == "Waiting for you: Send the reminders"
        )
        #expect(Tokens.runAnnouncement(from: waiting, to: waiting, labels: none) == nil)
        #expect(Tokens.runAnnouncement(from: running, to: running, labels: none) == nil)
        #expect(
            Tokens.runAnnouncement(from: running, to: Tokens.RunMoment(run: .paused, waiting: nil), labels: none)
                == "Paused"
        )
        #expect(
            Tokens.runAnnouncement(from: running, to: Tokens.RunMoment(run: .stopped, waiting: nil), labels: none)
                == "Stopped"
        )
        #expect(Tokens.runAnnouncement(from: waiting, to: running, labels: none) == nil)
        #expect(
            Tokens.runAnnouncement(from: running, to: Tokens.RunMoment(run: .done, waiting: nil), labels: none) == nil
        )
        let custom = MonarchAiPlanLabels(waitingFor: { "Wartet: \($0)" })
        #expect(Tokens.runAnnouncement(from: running, to: waiting, labels: custom) == "Wartet: Send the reminders")
        #expect(MonarchAiPlanStrings.stepWaiting == "Needs your go-ahead")
        #expect(MonarchAiPlanStrings.approveStep == "Continue")
        #expect(MonarchAiPlanStrings.rejectStep == "Skip this step")
        #expect(MonarchAiPlanStrings.pause == "Pause")
        #expect(MonarchAiPlanStrings.resume == "Resume")
        #expect(MonarchAiPlanStrings.stop == "Stop")
    }

    @Test("A plan step and part keep the web JSON shape")
    func runJSON() throws {
        let json =
            #"{"type":"plan","id":"p1","runState":"paused","decision":"approved","steps":[{"id":"a","label":"A","#
            + #""state":"active","startedAt":"2026-03-02T10:15:00.000Z","detail":"3 files","awaitingApproval":true},"#
            + #"{"id":"b","label":"B","state":"todo"}]}"#
        let part = try JSONDecoder().decode(MonarchAiPart.self, from: Data(json.utf8))
        guard case .plan(let plan) = part else {
            Issue.record("not a plan")
            return
        }
        #expect(plan.runState == .paused)
        #expect(plan.steps[0].isAwaitingApproval)
        #expect(plan.steps[0].detail == "3 files")
        #expect(!plan.steps[1].isAwaitingApproval)
        #expect(plan.steps[1].startedAt == nil)
        #expect(try JSONDecoder().decode(MonarchAiPart.self, from: JSONEncoder().encode(part)) == part)
        let plain = String(decoding: try JSONEncoder().encode(plan.steps[1]), as: UTF8.self)
        #expect(!plain.contains("awaitingApproval"))
    }

    @Test("Built-in strings resolve")
    func strings() {
        #expect(MonarchAiPlanStrings.title == "Proposed plan")
        #expect(MonarchAiPlanStrings.title(.approved) == "Plan")
        #expect(MonarchAiPlanStrings.title(.rejected) == "Rejected plan")
        #expect(Tokens.runSymbol(.done) == "checkmark.circle")
        #expect(MonarchAiPlanStrings.addStep == "Add step")
        #expect(MonarchAiPlanStrings.approve == "Approve plan")
        #expect(MonarchAiPlanStrings.reject == "Reject")
        #expect(MonarchAiPlanStrings.stepPlaceholder == "Describe this step")
        #expect(MonarchAiPlanStrings.emptyPlan == "Add at least one step to approve the plan.")
    }

    @Test("Colours are text and AI roles")
    func appearance() {
        #expect(MonarchAiPlanTokens.title == \MonarchColorTokens.textDefault)
        #expect(MonarchAiPlanTokens.muted == \MonarchColorTokens.textMuted)
        #expect(MonarchAiPlanTokens.dropTarget == \MonarchColorTokens.aiSubtle)
    }
}
