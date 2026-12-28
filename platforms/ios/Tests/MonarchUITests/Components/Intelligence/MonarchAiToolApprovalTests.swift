import Foundation
import SwiftUI
import Testing

@_spi(Experimental) @testable import MonarchUI

enum MonarchAiToolApprovalFixtures: ComponentFixtures {
    static let id = "ai-tool-approval"

    static let email = MonarchAiToolCallPart(
        id: "call-1",
        name: "send_email",
        input: ["to": ["ada@example.com", "sam@example.com"], "subject": "Q3 plan", "bodyText": "See attached."],
        state: .pendingApproval
    )

    /// 42 seconds before the deadline of the fixture with a deadline.
    static let deadlineNow = Date(timeIntervalSince1970: 1_772_446_500)

    static let fixtures: [Fixture] =
        [
            Fixture("pending, medium, always allow") {
                MonarchAiToolApproval(
                    email,
                    summary: "Send email to 2 people",
                    argumentLabels: ["to": "Recipients"],
                    onAlwaysAllow: { _ in },
                    onDeny: { _ in },
                    onApprove: { _ in }
                )
            },
            Fixture("destructive with consequence") {
                MonarchAiToolApproval(
                    MonarchAiToolCallPart(
                        id: "call-2",
                        name: "delete_records",
                        input: ["count": 12, "table": "invoices"],
                        state: .pendingApproval,
                        risk: .destructive
                    ),
                    summary: "Delete 12 records",
                    onAlwaysAllow: { _ in },
                    onDeny: { _ in },
                    onApprove: { _ in }
                )
            },
            Fixture("no arguments, not editable") {
                MonarchAiToolApproval(
                    MonarchAiToolCallPart(id: "call-3", name: "refresh_cache", state: .pendingApproval),
                    risk: .low,
                    isEditable: false,
                    onDeny: { _ in },
                    onApprove: { _ in }
                )
            },
            Fixture("raw string input, high risk, custom consequence") {
                MonarchAiToolApproval(
                    MonarchAiToolCallPart(
                        id: "call-4",
                        name: "run_sql",
                        input: "DROP TABLE drafts;",
                        state: .pendingApproval
                    ),
                    consequence: "Every draft is removed for all users.",
                    risk: .high,
                    onDeny: { _ in },
                    onApprove: { _ in }
                )
            },
            Fixture("a plain yes or no: no arguments, reason, risk or eyebrow") {
                MonarchAiToolApproval(
                    email,
                    summary: "Send the weekly report now?",
                    showsArguments: false,
                    allowsReason: false,
                    showsRisk: false,
                    labels: MonarchAiToolApprovalLabels(eyebrow: "", approve: "Yes", deny: "No"),
                    onDeny: { _ in },
                    onApprove: { _ in }
                )
            },
            Fixture("an argument without a value, custom stand-in") {
                MonarchAiToolApproval(
                    MonarchAiToolCallPart(
                        id: "call-6",
                        name: "create_event",
                        input: ["title": "Review", "room": .null],
                        state: .pendingApproval
                    ),
                    labels: MonarchAiToolApprovalLabels(emptyValue: "Not set"),
                    onDeny: { _ in },
                    onApprove: { _ in }
                )
            },
            Fixture("asks why, with evidence") {
                MonarchAiToolApproval(
                    MonarchAiToolCallPart(id: "connect", name: "connect_calendar", state: .pendingApproval),
                    summary: "Let the assistant read your calendar",
                    description: "Three people asked for a time this week. The assistant can’t see when you are free.",
                    evidence: [
                        MonarchAiToolApprovalEvidence(
                            id: "a",
                            text: "Can we move our review to Thursday?",
                            source: "Ines, Monday"
                        ),
                        MonarchAiToolApprovalEvidence(
                            id: "b",
                            text: "Any gap before the board call?",
                            source: "Tomás, Tuesday"
                        ),
                    ],
                    risk: .low,
                    showsArguments: false,
                    allowsReason: false,
                    showsRisk: false,
                    labels: MonarchAiToolApprovalLabels(eyebrow: "", approve: "Connect calendar", deny: "Not now"),
                    onDeny: { _ in },
                    onApprove: { _ in }
                )
            },
            Fixture("expired, ask again") {
                MonarchAiToolApproval(
                    email,
                    outcome: .expired,
                    onAskAgain: { _ in },
                    onDeny: { _ in },
                    onApprove: { _ in }
                )
            },
            Fixture("a deadline and a scope choice") {
                MonarchAiToolApproval(
                    MonarchAiToolCallPart(
                        id: "call-7",
                        name: "share_file",
                        input: ["file": "plan.pdf"],
                        state: .pendingApproval,
                        approvalExpiresAt: "2026-03-02T10:15:42.000Z"
                    ),
                    scopes: [.once, .session, .always],
                    allowsApproveShortcut: true,
                    labels: MonarchAiToolApprovalLabels(scopeDescription: {
                        $0 == .session ? "Until you close it." : ""
                    }),
                    onAlwaysAllow: { _ in },
                    onExpire: {},
                    onDeny: { _ in },
                    onApprove: { _, _ in }
                )
                .monarchNow(deadlineNow)
            },
            Fixture("the last ten seconds, over an hour") {
                VStack {
                    MonarchAiToolApproval(
                        email,
                        expiresAt: deadlineNow.addingTimeInterval(7),
                        onDeny: { _ in },
                        onApprove: { _ in }
                    )
                    MonarchAiToolApproval(
                        email,
                        expiresAt: deadlineNow.addingTimeInterval(3_723),
                        onDeny: { _ in },
                        onApprove: { _ in }
                    )
                }
                .monarchNow(deadlineNow)
            },
            Fixture("a queue of three, the second in view") {
                MonarchAiToolApprovalQueue(
                    [
                        email,
                        MonarchAiToolCallPart(id: "q2", name: "create_event", state: .pendingApproval, risk: .low),
                        MonarchAiToolCallPart(
                            id: "q3",
                            name: "delete_records",
                            state: .pendingApproval,
                            risk: .destructive
                        ),
                    ],
                    selection: .constant(1),
                    options: MonarchAiToolApprovalOptions(allowsReason: false, scopes: [.once, .session]),
                    onDeny: { _, _ in },
                    onApprove: { _, _, _ in }
                )
            },
            Fixture("a queue of one is the card; an empty queue is nothing") {
                VStack {
                    MonarchAiToolApprovalQueue([email], onDeny: { _, _ in }, onApprove: { _, _, _ in })
                    MonarchAiToolApprovalQueue([], onDeny: { _, _ in }, onApprove: { _, _, _ in })
                }
            },
            Fixture("long title and values") {
                MonarchAiToolApproval(
                    MonarchAiToolCallPart(
                        id: "call-5",
                        name: "post_message",
                        input: ["text": .string(String(repeating: "A long message body that wraps. ", count: 6))],
                        state: .pendingApproval
                    ),
                    summary: String(repeating: "Post a message to the whole company channel ", count: 2),
                    onDeny: { _ in },
                    onApprove: { _ in }
                )
            },
        ]
        + MonarchAiToolApprovalOutcome.allCases.map { outcome in
            Fixture("ended \(outcome.rawValue)") {
                MonarchAiToolApproval(
                    MonarchAiToolCallPart(
                        id: outcome.rawValue,
                        name: "send_email",
                        input: ["to": "ada@example.com"],
                        state: outcome == .failed ? .failed : .cancelled,
                        error: outcome == .failed ? "The mail service did not answer." : nil,
                        approvalOutcome: outcome
                    ),
                    onDeny: { _ in },
                    onApprove: { _ in }
                )
            }
        }
        + [MonarchAiToolCallState.succeeded, .denied, .cancelled].map { state in
            Fixture("resolved \(state.rawValue)") {
                MonarchAiToolApproval(
                    MonarchAiToolCallPart(
                        id: state.rawValue,
                        name: "send_email",
                        input: ["to": "ada@example.com"],
                        state: state
                    ),
                    onDeny: { _ in },
                    onApprove: { _ in }
                )
            }
        }
}

@Suite("MonarchAiToolApproval")
struct MonarchAiToolApprovalTests {
    private typealias Tokens = MonarchAiToolApprovalTokens

    @Test("A small risk asks, the rest warn, and only unanswered outcomes offer to ask again")
    func riskAndOutcome() {
        #expect(MonarchAiToolApprovalTokens.riskSymbol(.low) == "questionmark.circle")
        #expect(MonarchAiToolApprovalTokens.riskSymbol(.destructive) == MonarchAiToolApprovalTokens.warningSymbol)
        #expect(MonarchAiToolApprovalTokens.isUnanswered(.timedOut))
        #expect(!MonarchAiToolApprovalTokens.isUnanswered(.denied))
    }

    @Test("The risk is the card's, else the call's, else medium")
    func risk() {
        let plain = MonarchAiToolCallPart(id: "1", name: "x", state: .pendingApproval)
        let risky = MonarchAiToolCallPart(id: "2", name: "x", state: .pendingApproval, risk: .high)
        #expect(Tokens.risk(nil, part: plain) == .medium)
        #expect(Tokens.risk(nil, part: risky) == .high)
        #expect(Tokens.risk(.low, part: risky) == .low)
    }

    @Test("Each risk has a tone and colour; destructive is danger")
    func riskLook() {
        #expect(Tokens.tone(.low) == .neutral)
        #expect(Tokens.tone(.medium) == .warning)
        #expect(Tokens.tone(.high) == .warning)
        #expect(Tokens.tone(.destructive) == .danger)
        #expect(Tokens.accent(.destructive) == \.dangerStrong)
        #expect(Tokens.accent(.high) == \.warningStrong)
        #expect(Tokens.accent(.low) == \.textMuted)
        #expect(Tokens.approveVariant(.destructive) == .danger)
        #expect(Tokens.approveVariant(.high) == .primary)
    }

    @Test("Risk names and consequences: built in, overridden, and only destructive by default")
    func riskText() {
        let none = MonarchAiToolApprovalLabels()
        #expect(Tokens.riskName(.low, labels: none) == "Low risk")
        #expect(Tokens.riskName(.destructive, labels: none) == "Can’t be undone")
        #expect(Tokens.consequence(nil, risk: .destructive, labels: none) == "This can’t be undone once it runs.")
        #expect(Tokens.consequence(nil, risk: .high, labels: none) == nil)
        #expect(Tokens.consequence("Mail goes out now.", risk: .low, labels: none) == "Mail goes out now.")
        let custom = MonarchAiToolApprovalLabels(risk: { _ in "Risk" }, consequence: { $0 == .high ? "Careful" : "" })
        #expect(Tokens.riskName(.medium, labels: custom) == "Risk")
        #expect(Tokens.consequence(nil, risk: .high, labels: custom) == "Careful")
        #expect(Tokens.consequence(nil, risk: .destructive, labels: custom) == nil)
    }

    @Test("Always allow is never offered for destructive calls; focus goes to Deny when cautious")
    func caution() {
        #expect(Tokens.offersAlwaysAllow(hasCallback: true, risk: .high))
        #expect(!Tokens.offersAlwaysAllow(hasCallback: true, risk: .destructive))
        #expect(!Tokens.offersAlwaysAllow(hasCallback: false, risk: .low))
        #expect(Tokens.focusesDeny(.destructive))
        #expect(Tokens.focusesDeny(.high))
        #expect(!Tokens.focusesDeny(.medium))
    }

    @Test("The title is the summary, else the tool's label")
    func title() {
        let part = MonarchAiToolCallPart(id: "1", name: "send_email", state: .pendingApproval)
        #expect(
            Tokens.title(summary: "Send email to 3 people", part: part, toolLabels: [:]) == "Send email to 3 people"
        )
        #expect(Tokens.title(summary: nil, part: part, toolLabels: [:]) == "Send email")
        #expect(Tokens.title(summary: "", part: part, toolLabels: ["send_email": "Email"]) == "Email")
    }

    @Test("Resolved and outcome follow the decision first, then the call's state")
    func outcome() {
        #expect(!Tokens.isResolved(.pendingApproval, decision: nil))
        #expect(Tokens.isResolved(.pendingApproval, decision: .denied))
        #expect(Tokens.isResolved(.running, decision: nil))
        #expect(Tokens.outcome(.pendingApproval, decision: .approved) == .approved)
        #expect(Tokens.outcome(.denied, decision: nil) == .denied)
        #expect(Tokens.outcome(.cancelled, decision: nil) == .cancelled)
        #expect(Tokens.outcome(.succeeded, decision: nil) == .approved)
        let none = MonarchAiToolApprovalLabels()
        #expect(Tokens.outcomeText(.approved, labels: none) == "Approved")
        #expect(Tokens.outcomeText(.denied, labels: none) == "Denied")
        #expect(Tokens.outcomeText(.cancelled, labels: MonarchAiToolApprovalLabels(cancelled: "Stopped")) == "Stopped")
        #expect(
            Set([Tokens.outcomeSymbol(.approved), Tokens.outcomeSymbol(.denied), Tokens.outcomeSymbol(.cancelled)])
                .count == 3
        )
    }

    @Test("Arguments are readable pairs with humanized or given labels")
    func arguments() throws {
        let input: MonarchAiJSON = [
            "to": ["a@x.com", "b@x.com"], "bodyText": "Hi", "count": 3, "urgent": true, "meta": ["k": 1],
        ]
        let rows = try #require(Tokens.arguments(input, argumentLabels: ["to": "Recipients"]))
        #expect(rows.map(\.key) == ["bodyText", "count", "meta", "to", "urgent"])
        #expect(rows.first { $0.key == "to" }?.label == "Recipients")
        #expect(rows.first { $0.key == "to" }?.value == "a@x.com, b@x.com")
        #expect(rows.first { $0.key == "bodyText" }?.label == "Body text")
        #expect(rows.first { $0.key == "count" }?.value == "3")
        #expect(rows.first { $0.key == "urgent" }?.value == "true")
        #expect(rows.first { $0.key == "meta" }?.value.contains("\"k\": 1") == true)
        #expect(Tokens.arguments("text", argumentLabels: [:]) == nil)
        #expect(Tokens.readable(.null) == "—")
        #expect(Tokens.readable(0.5) == "0.5")
        #expect(Tokens.hasNoArguments(.null))
        #expect(Tokens.hasNoArguments([:]))
        #expect(!Tokens.hasNoArguments("x"))
    }

    @Test("Edited arguments: unchanged, changed into JSON, or invalid")
    func edited() {
        let original = Tokens.editorText(["to": "a@x.com"])
        #expect(Tokens.edited(original + "\n", original: original) == .unchanged)
        #expect(Tokens.edited("{\"to\": \"b@x.com\"}", original: original) == .changed(["to": "b@x.com"]))
        #expect(Tokens.edited("{to: b}", original: original) == .invalid)
    }

    @Test("Announcement and header label")
    func spoken() {
        #expect(
            Tokens.announcement("Send email", labels: MonarchAiToolApprovalLabels()) == "Approval needed: Send email"
        )
        #expect(Tokens.announcement("X", labels: MonarchAiToolApprovalLabels(announce: { "Check \($0)" })) == "Check X")
        #expect(
            Tokens.headerLabel(eyebrow: "Approval needed", title: "Send email", risk: "Low risk")
                == "Approval needed, Send email, Low risk"
        )
    }

    @Test("An empty eyebrow or risk text shows nothing; the hidden risk badge is not read")
    func hiddenParts() {
        let none = MonarchAiToolApprovalLabels()
        #expect(Tokens.eyebrow(none) == "Approval needed")
        #expect(Tokens.eyebrow(MonarchAiToolApprovalLabels(eyebrow: "")) == nil)
        #expect(Tokens.eyebrow(MonarchAiToolApprovalLabels(eyebrow: "Check")) == "Check")
        #expect(Tokens.shownRisk(.high, isShown: true, labels: none) == "High risk")
        #expect(Tokens.shownRisk(.high, isShown: false, labels: none) == nil)
        #expect(Tokens.shownRisk(.high, isShown: true, labels: MonarchAiToolApprovalLabels(risk: { _ in "" })) == nil)
        #expect(Tokens.headerLabel(eyebrow: nil, title: "Send email", risk: nil) == "Send email")
        #expect(Tokens.headerLabel(eyebrow: nil, title: "Send email", risk: "Low risk") == "Send email, Low risk")
    }

    @Test("Edit arguments needs the arguments on screen")
    func editing() {
        #expect(Tokens.offersEditing(isEditable: true, showsArguments: true))
        #expect(!Tokens.offersEditing(isEditable: true, showsArguments: false))
        #expect(!Tokens.offersEditing(isEditable: false, showsArguments: true))
    }

    @Test("The stand-in for a missing value is a dash and can be replaced")
    func emptyValue() {
        let custom = MonarchAiToolApprovalLabels(emptyValue: "Not set")
        #expect(Tokens.emptyValue(MonarchAiToolApprovalLabels()) == "—")
        #expect(Tokens.emptyValue(custom) == "Not set")
        #expect(Tokens.readable(.null) == "—")
        #expect(Tokens.readable(.null, empty: "Not set") == "Not set")
        #expect(Tokens.readable(["a", .null], empty: "none") == "a, none")
        let pairs = Tokens.arguments(["room": .null], argumentLabels: [:], empty: Tokens.emptyValue(custom))
        #expect(pairs?.first?.value == "Not set")
    }

    @Test("The deadline is the card's, else the call's; the seconds left round up and stop at zero")
    func deadline() {
        let now = MonarchAiToolApprovalFixtures.deadlineNow
        let call = MonarchAiToolCallPart(
            id: "t",
            name: "x",
            state: .pendingApproval,
            approvalExpiresAt: "2026-03-02T10:15:42.000Z"
        )
        let own = Tokens.deadline(nil, part: call)
        #expect(own == now.addingTimeInterval(42))
        #expect(Tokens.deadline(now, part: call) == now)
        #expect(Tokens.deadline(nil, part: MonarchAiToolCallPart(id: "t", name: "x", state: .pendingApproval)) == nil)
        #expect(Tokens.secondsLeft(until: now.addingTimeInterval(42), now: now) == 42)
        #expect(Tokens.secondsLeft(until: now.addingTimeInterval(41.2), now: now) == 42)
        #expect(Tokens.secondsLeft(until: now, now: now) == 0)
        #expect(Tokens.secondsLeft(until: now.addingTimeInterval(-5), now: now) == 0)
    }

    @Test("The countdown reads m:ss, and h:mm:ss from an hour")
    func countdownText() {
        let none = MonarchAiToolApprovalLabels()
        #expect(Tokens.timeLeft(42, labels: none) == "0:42")
        #expect(Tokens.timeLeft(5, labels: none) == "0:05")
        #expect(Tokens.timeLeft(125, labels: none) == "2:05")
        #expect(Tokens.timeLeft(3_723, labels: none) == "1:02:03")
        #expect(Tokens.expiresIn(42, labels: none) == "Expires in 0:42")
        let custom = MonarchAiToolApprovalLabels(expiresIn: { "Noch \($0)" }, timeLeft: { "\($0) s" })
        #expect(Tokens.expiresIn(42, labels: custom) == "Noch 42 s")
        #expect(Tokens.countdownColor(secondsLeft: 11) == Tokens.secondaryText)
        #expect(Tokens.countdownColor(secondsLeft: 10) == Tokens.accent(.destructive))
    }

    @Test("The countdown is announced at 60, 30 and 10 seconds only, never every second")
    func countdownAnnouncements() {
        let none = MonarchAiToolApprovalLabels()
        let marks = (0...120).compactMap { Tokens.announcementMark(secondsLeft: $0) }
        #expect(Set(marks) == [60, 30, 10])
        #expect(Tokens.announcementMark(secondsLeft: 61) == nil)
        #expect(Tokens.announcementMark(secondsLeft: 60) == 60)
        #expect(Tokens.announcementMark(secondsLeft: 56) == 60)
        #expect(Tokens.announcementMark(secondsLeft: 55) == nil)
        #expect(Tokens.announcementMark(secondsLeft: 30) == 30)
        #expect(Tokens.announcementMark(secondsLeft: 10) == 10)
        #expect(Tokens.announcementMark(secondsLeft: 5) == nil)
        #expect(Tokens.announcementMark(secondsLeft: 0) == nil)
        #expect(Tokens.expiresSoon(60, labels: none) == "Expires in 1 minute")
        #expect(Tokens.expiresSoon(30, labels: none) == "Expires in 30 seconds")
        #expect(Tokens.expiresSoon(10, labels: none) == "Expires in 10 seconds")
        #expect(Tokens.expiresSoon(10, labels: MonarchAiToolApprovalLabels(expiresSoon: { "\($0) left" })) == "10 left")
    }

    @Test("An approval that ended without a decision is resolved, says why and that nothing ran")
    func endedOutcomes() {
        let none = MonarchAiToolApprovalLabels()
        let call = MonarchAiToolCallPart(id: "t", name: "x", state: .pendingApproval, approvalOutcome: .timedOut)
        #expect(Tokens.ended(nil, part: call) == .timedOut)
        #expect(Tokens.ended(.failed, part: call) == .failed)
        #expect(Tokens.isResolved(.pendingApproval, decision: nil, ended: .expired))
        #expect(Tokens.isResolved(.pendingApproval, decision: .expired))
        #expect(Tokens.outcome(.cancelled, decision: nil, ended: .expired) == .expired)
        #expect(Tokens.outcome(.cancelled, decision: nil, ended: .timedOut) == .timedOut)
        #expect(Tokens.outcome(.failed, decision: .approved, ended: .failed) == .failed)
        #expect(Tokens.outcomeText(.expired, labels: none) == "Expired")
        #expect(Tokens.outcomeText(.timedOut, labels: none) == "Timed out")
        #expect(Tokens.outcomeText(.failed, labels: none) == "Couldn’t be completed")
        #expect(
            Tokens.outcomeDetail(.expired, labels: none)
                == "Nobody decided in time, so nothing ran. Ask again to get a new request."
        )
        #expect(
            Tokens.outcomeDetail(.timedOut, labels: none)
                == "The assistant stopped waiting for a decision, so nothing ran."
        )
        #expect(
            Tokens.outcomeDetail(.failed, labels: none)
                == "The decision couldn’t be carried out. Nothing more will run from this request."
        )
        #expect(Tokens.outcomeDetail(.approved, labels: none) == nil)
        #expect(Tokens.outcomeDetail(.expired, labels: MonarchAiToolApprovalLabels(outcomeDetail: { _ in "" })) == nil)
        #expect(Tokens.outcomeSymbol(.expired) == "clock")
        #expect(Tokens.outcomeSymbol(.timedOut) == "clock")
        #expect(Tokens.outcomeSymbol(.failed) == "xmark.circle")
        #expect(
            Tokens.expiredAnnouncement(none)
                == "Expired. Nobody decided in time, so nothing ran. Ask again to get a new request."
        )
    }

    @Test("A scope is never offered for a destructive call and replaces Always allow")
    func scopes() {
        let none = MonarchAiToolApprovalLabels()
        let all: [MonarchAiToolApprovalScope] = [.once, .session, .always]
        #expect(Tokens.offeredScopes(all, risk: .medium) == all)
        #expect(Tokens.offeredScopes(all, risk: .destructive).isEmpty)
        #expect(Tokens.scope(chosen: .session, offered: all) == .session)
        #expect(Tokens.scope(chosen: .always, offered: [.once, .session]) == .once)
        #expect(Tokens.scope(chosen: .session, offered: []) == .once)
        #expect(!Tokens.offersAlwaysAllow(hasCallback: true, risk: .low, offersScopes: true))
        #expect(Tokens.offersAlwaysAllow(hasCallback: true, risk: .low, offersScopes: false))
        #expect(Tokens.callsAlwaysAllow(isTicked: true, offersAlwaysAllow: true, offersScopes: false, scope: .once))
        #expect(!Tokens.callsAlwaysAllow(isTicked: true, offersAlwaysAllow: false, offersScopes: false, scope: .once))
        #expect(Tokens.callsAlwaysAllow(isTicked: false, offersAlwaysAllow: false, offersScopes: true, scope: .always))
        #expect(
            !Tokens.callsAlwaysAllow(isTicked: false, offersAlwaysAllow: false, offersScopes: true, scope: .session)
        )
        #expect(
            MonarchAiToolApprovalScope.allCases.map { Tokens.scopeName($0, labels: none) } == [
                "Just this once", "For this session", "Always",
            ]
        )
        #expect(Tokens.scopeDescription(.once, labels: none) == nil)
        #expect(
            Tokens.scopeDescription(.once, labels: MonarchAiToolApprovalLabels(scopeDescription: { _ in "Now" }))
                == "Now"
        )
    }

    @Test("The approve shortcut is only for low and medium risk")
    func shortcut() {
        #expect(Tokens.offersShortcut(true, risk: .low))
        #expect(Tokens.offersShortcut(true, risk: .medium))
        #expect(!Tokens.offersShortcut(true, risk: .high))
        #expect(!Tokens.offersShortcut(true, risk: .destructive))
        #expect(!Tokens.offersShortcut(false, risk: .low))
    }

    @Test("The queue keeps its position inside the list and says where it is")
    func queue() {
        let none = MonarchAiToolApprovalQueueLabels()
        #expect(Tokens.queueIndex(0, count: 3) == 0)
        #expect(Tokens.queueIndex(5, count: 3) == 2)
        #expect(Tokens.queueIndex(-1, count: 3) == 0)
        #expect(Tokens.queueIndex(2, count: 0) == 0)
        #expect(Tokens.queueWaiting(3, labels: none) == "3 approvals waiting")
        #expect(Tokens.queueWaiting(1, labels: none) == "1 approval waiting")
        #expect(Tokens.queuePosition(1, count: 3, labels: none) == "1 of 3")
        #expect(
            Tokens.queueAnnouncement(index: 1, count: 3, title: "Send email", labels: none)
                == "Approval 2 of 3: Send email"
        )
        let custom = MonarchAiToolApprovalQueueLabels(
            waiting: { "\($0) offen" },
            position: { "\($0)/\($1)" },
            announcement: { "\($0) von \($1): \($2)" }
        )
        #expect(Tokens.queueWaiting(2, labels: custom) == "2 offen")
        #expect(Tokens.queuePosition(2, count: 3, labels: custom) == "2/3")
        #expect(Tokens.queueAnnouncement(index: 0, count: 2, title: "X", labels: custom) == "1 von 2: X")
        #expect(MonarchAiToolApprovalStrings.queueLabel == "Approvals")
        #expect(MonarchAiToolApprovalStrings.queuePrevious == "Previous approval")
        #expect(MonarchAiToolApprovalStrings.queueNext == "Next approval")
    }

    @Test("Built-in strings resolve")
    func strings() {
        let all =
            [
                MonarchAiToolApprovalStrings.eyebrow, MonarchAiToolApprovalStrings.arguments,
                MonarchAiToolApprovalStrings.noArguments, MonarchAiToolApprovalStrings.approve,
                MonarchAiToolApprovalStrings.deny, MonarchAiToolApprovalStrings.editArguments,
                MonarchAiToolApprovalStrings.discardEdits, MonarchAiToolApprovalStrings.argumentsJSON,
                MonarchAiToolApprovalStrings.invalidJSON, MonarchAiToolApprovalStrings.addReason,
                MonarchAiToolApprovalStrings.reason, MonarchAiToolApprovalStrings.alwaysAllow,
                MonarchAiToolApprovalStrings.approved, MonarchAiToolApprovalStrings.denied,
                MonarchAiToolApprovalStrings.cancelled, MonarchAiToolApprovalStrings.announce("x"),
                MonarchAiToolApprovalStrings.emptyValue,
            ] + MonarchAiToolCallRisk.allCases.map(MonarchAiToolApprovalStrings.risk)
        for string in all {
            #expect(!string.hasPrefix("monarch."))
        }
    }
}
