import MonarchTokens
import SwiftUI

/// The approval card for a tool call the assistant wants to run, such as
/// "Send email to 3 people" or "Delete 12 records": what it will do, its
/// arguments, the risk, and Approve and Deny. Each of the arguments, the
/// risk badge, Edit arguments and Add a reason can be turned off, down to a
/// plain confirmation.
///
/// ```swift
/// MonarchAiToolApproval(
///     part,
///     summary: "Send email to 3 people",
///     onExpire: { conversation.expireTool(part.id) },
///     onDeny: { reason in conversation.denyTool(part.id, reason: reason) },
///     onApprove: { input in conversation.approveTool(part.id, input: input) }
/// )
/// ```
///
/// The card is a ``MonarchCard``. The arguments are shown as readable
/// key and value pairs. People can edit them as JSON before approving
/// (`onApprove` receives the new input, or `nil` when nothing changed), give
/// a reason when denying, and, when `onAlwaysAllow` is set, tick "Always
/// allow this tool". A destructive call uses the danger tone, states that it
/// cannot be undone, never offers Always allow or a scope and its Approve
/// button is the danger variant. Once decided, or when the call is no longer
/// waiting, the buttons give way to the outcome: Approved, Denied or
/// Cancelled. A new call (another `part.id`) starts over.
///
/// A call with a deadline (`expiresAt`, else the call's
/// `approvalExpiresAt`) shows a countdown, "Expires in 0:42". When it
/// reaches zero the card becomes Expired, calls `onExpire` once and can no
/// longer be approved. An approval the service ended (`outcome`, else the
/// call's `approvalOutcome`) shows Expired, Timed out or Couldn’t be
/// completed with a line that says nothing ran. The initialiser with
/// `scopes` offers a choice of how long the approval holds (just this once,
/// for this session, always) in place of the Always allow checkbox, and
/// reports it with the approval.
///
/// Accessibility: the card is a container read as "Approval needed", the
/// title and the risk. It is announced when it appears ("Approval needed:
/// Send email"). With `focusesOnAppear`, VoiceOver focus moves to Deny for
/// high and destructive calls and to Approve otherwise. Invalid JSON is an
/// error with an icon and text under the editor. The risk and outcome are
/// words with icons, not colour alone. The countdown is never read every
/// second: it is announced at one minute, 30 seconds and 10 seconds left,
/// and when it expires. Buttons are at least 44 points.
@_spi(Experimental) public struct MonarchAiToolApproval: View {
    private let part: MonarchAiToolCallPart
    private let summary: String?
    private let consequence: String?
    private let reasonText: String?
    private let evidence: [MonarchAiToolApprovalEvidence]
    private let onAskAgain: (@MainActor (MonarchAiToolCallPart) -> Void)?
    private let riskOverride: MonarchAiToolCallRisk?
    private let toolLabels: [String: String]
    private let argumentLabels: [String: String]
    private let argumentOrder: [String]
    private let isEditable: Bool
    private let showsArguments: Bool
    private let allowsReason: Bool
    private let showsRisk: Bool
    private let expiresAt: Date?
    private let outcomeOverride: MonarchAiToolApprovalOutcome?
    private let scopes: [MonarchAiToolApprovalScope]
    private let allowsApproveShortcut: Bool
    private let focusesOnAppear: Bool
    private let labels: MonarchAiToolApprovalLabels
    private let onAlwaysAllow: (@MainActor (String) -> Void)?
    private let onExpire: (@MainActor () -> Void)?
    private let onDeny: @MainActor (String?) -> Void
    private let onApprove: @MainActor (MonarchAiJSON?, MonarchAiToolApprovalScope) -> Void
    /// Off inside ``MonarchAiToolApprovalQueue``, which announces the request with its position.
    var announcesAppearance = true

    @Environment(\.monarchTheme) private var theme
    @Environment(\.monarchNow) private var pinnedNow
    @State private var decision: MonarchAiToolApprovalTokens.Outcome?
    @State private var isEditing = false
    @State private var json = ""
    @State private var hasJSONError = false
    @State private var isReasonOpen = false
    @State private var reason = ""
    @State private var alwaysAllows = false
    @State private var scope = MonarchAiToolApprovalScope.once
    @State private var announcedMark: Int?
    @AccessibilityFocusState private var focusedButton: MonarchAiToolApprovalTokens.Outcome?

    /// A tool approval card.
    ///
    /// - Parameters:
    ///   - part: The tool call waiting for a decision (`state` `.pendingApproval`).
    ///   - summary: The title in plain words, such as "Delete 12 records". The tool's label by default.
    ///   - consequence: What happens if this is approved. Destructive calls say they cannot be undone by default.
    ///   - description: Why the assistant asks, in a sentence, under the title.
    ///   - evidence: What the reason rests on. Keep it to two or three.
    ///   - risk: How much harm approving can do. The call's own `risk`, else medium.
    ///   - toolLabels: Display names by tool name. Unlisted tools get a humanized name.
    ///   - argumentLabels: Labels for argument keys, such as `["to": "Recipients"]`. Unlisted keys are humanized.
    ///   - argumentOrder: The argument keys to show first, in this order. The other keys follow, sorted.
    ///   - isEditable: Offers Edit arguments. Without the arguments on screen there is nothing to edit.
    ///   - showsArguments: Shows the arguments. Turn off for a plain confirmation that only asks the question
    ///     in `summary`; the editor goes with it.
    ///   - allowsReason: Offers Add a reason for a denial.
    ///   - showsRisk: Shows the risk badge.
    ///   - expiresAt: Until when the person can decide. The call's `approvalExpiresAt` by default. The card
    ///     counts down to it, then becomes expired and can no longer be approved.
    ///   - outcome: How the approval ended when nobody decided. The call's `approvalOutcome` by default.
    ///     The card shows it and offers no buttons.
    ///   - allowsApproveShortcut: Lets Command-Return on a hardware keyboard approve. Only for low and
    ///     medium risk: a high or destructive call never has an approve shortcut.
    ///   - focusesOnAppear: Moves VoiceOver focus into the card when it appears.
    ///   - labels: Replacements for the built-in strings.
    ///   - onAlwaysAllow: Shows "Always allow this tool". When ticked, called
    ///     with the tool name just before `onApprove`. Never offered for destructive calls.
    ///   - onExpire: Called once when the countdown reaches zero, for example to call
    ///     `MonarchAiConversation.expireTool(_:outcome:)`.
    ///   - onAskAgain: Shows "Ask again" once the request expired, timed out or failed.
    ///   - onDeny: Called when the person denies, with the reason they typed, if any.
    ///   - onApprove: Called when the person approves, with the edited input,
    ///     or `nil` when the arguments were not changed.
    public init(
        _ part: MonarchAiToolCallPart,
        summary: String? = nil,
        consequence: String? = nil,
        description: String? = nil,
        evidence: [MonarchAiToolApprovalEvidence] = [],
        risk: MonarchAiToolCallRisk? = nil,
        toolLabels: [String: String] = [:],
        argumentLabels: [String: String] = [:],
        argumentOrder: [String] = [],
        isEditable: Bool = true,
        showsArguments: Bool = true,
        allowsReason: Bool = true,
        showsRisk: Bool = true,
        expiresAt: Date? = nil,
        outcome: MonarchAiToolApprovalOutcome? = nil,
        allowsApproveShortcut: Bool = false,
        focusesOnAppear: Bool = false,
        labels: MonarchAiToolApprovalLabels = MonarchAiToolApprovalLabels(),
        onAlwaysAllow: (@MainActor (String) -> Void)? = nil,
        onExpire: (@MainActor () -> Void)? = nil,
        onAskAgain: (@MainActor (MonarchAiToolCallPart) -> Void)? = nil,
        onDeny: @escaping @MainActor (String?) -> Void,
        onApprove: @escaping @MainActor (MonarchAiJSON?) -> Void
    ) {
        self.part = part
        self.summary = summary
        self.consequence = consequence
        self.reasonText = description
        self.evidence = evidence
        self.onAskAgain = onAskAgain
        self.riskOverride = risk
        self.toolLabels = toolLabels
        self.argumentLabels = argumentLabels
        self.argumentOrder = argumentOrder
        self.isEditable = isEditable
        self.showsArguments = showsArguments
        self.allowsReason = allowsReason
        self.showsRisk = showsRisk
        self.expiresAt = expiresAt
        self.outcomeOverride = outcome
        self.scopes = []
        self.allowsApproveShortcut = allowsApproveShortcut
        self.focusesOnAppear = focusesOnAppear
        self.labels = labels
        self.onAlwaysAllow = onAlwaysAllow
        self.onExpire = onExpire
        self.onDeny = onDeny
        self.onApprove = { input, _ in onApprove(input) }
    }

    /// A tool approval card that offers a choice of how long the approval holds.
    ///
    /// The choice replaces the "Always allow this tool" checkbox; the first
    /// scope is selected. A destructive call is never offered a scope: it is
    /// always approved once. Choosing `always` also calls `onAlwaysAllow`.
    ///
    /// - Parameters:
    ///   - part: The tool call waiting for a decision (`state` `.pendingApproval`).
    ///   - scopes: The choices, in this order, for example `[.once, .session, .always]`. With one scope
    ///     there is nothing to choose and it is reported as it is.
    ///   - summary: The title in plain words, such as "Delete 12 records". The tool's label by default.
    ///   - consequence: What happens if this is approved. Destructive calls say they cannot be undone by default.
    ///   - description: Why the assistant asks, in a sentence, under the title.
    ///   - evidence: What the reason rests on. Keep it to two or three.
    ///   - risk: How much harm approving can do. The call's own `risk`, else medium.
    ///   - toolLabels: Display names by tool name. Unlisted tools get a humanized name.
    ///   - argumentLabels: Labels for argument keys, such as `["to": "Recipients"]`. Unlisted keys are humanized.
    ///   - argumentOrder: The argument keys to show first, in this order. The other keys follow, sorted.
    ///   - isEditable: Offers Edit arguments. Without the arguments on screen there is nothing to edit.
    ///   - showsArguments: Shows the arguments.
    ///   - allowsReason: Offers Add a reason for a denial.
    ///   - showsRisk: Shows the risk badge.
    ///   - expiresAt: Until when the person can decide. The call's `approvalExpiresAt` by default.
    ///   - outcome: How the approval ended when nobody decided. The call's `approvalOutcome` by default.
    ///   - allowsApproveShortcut: Lets Command-Return on a hardware keyboard approve, for low and medium risk only.
    ///   - focusesOnAppear: Moves VoiceOver focus into the card when it appears.
    ///   - labels: Replacements for the built-in strings.
    ///   - onAlwaysAllow: Called with the tool name just before `onApprove` when the person chose `always`.
    ///   - onExpire: Called once when the countdown reaches zero.
    ///   - onAskAgain: Shows "Ask again" once the request expired, timed out or failed.
    ///   - onDeny: Called when the person denies, with the reason they typed, if any.
    ///   - onApprove: Called when the person approves, with the edited input (or `nil` when the arguments
    ///     were not changed) and the scope they chose (`once` for a destructive call).
    public init(
        _ part: MonarchAiToolCallPart,
        scopes: [MonarchAiToolApprovalScope],
        summary: String? = nil,
        consequence: String? = nil,
        description: String? = nil,
        evidence: [MonarchAiToolApprovalEvidence] = [],
        risk: MonarchAiToolCallRisk? = nil,
        toolLabels: [String: String] = [:],
        argumentLabels: [String: String] = [:],
        argumentOrder: [String] = [],
        isEditable: Bool = true,
        showsArguments: Bool = true,
        allowsReason: Bool = true,
        showsRisk: Bool = true,
        expiresAt: Date? = nil,
        outcome: MonarchAiToolApprovalOutcome? = nil,
        allowsApproveShortcut: Bool = false,
        focusesOnAppear: Bool = false,
        labels: MonarchAiToolApprovalLabels = MonarchAiToolApprovalLabels(),
        onAlwaysAllow: (@MainActor (String) -> Void)? = nil,
        onExpire: (@MainActor () -> Void)? = nil,
        onAskAgain: (@MainActor (MonarchAiToolCallPart) -> Void)? = nil,
        onDeny: @escaping @MainActor (String?) -> Void,
        onApprove: @escaping @MainActor (MonarchAiJSON?, MonarchAiToolApprovalScope) -> Void
    ) {
        self.part = part
        self.summary = summary
        self.consequence = consequence
        self.reasonText = description
        self.evidence = evidence
        self.onAskAgain = onAskAgain
        self.riskOverride = risk
        self.toolLabels = toolLabels
        self.argumentLabels = argumentLabels
        self.argumentOrder = argumentOrder
        self.isEditable = isEditable
        self.showsArguments = showsArguments
        self.allowsReason = allowsReason
        self.showsRisk = showsRisk
        self.expiresAt = expiresAt
        self.outcomeOverride = outcome
        self.scopes = scopes
        self.allowsApproveShortcut = allowsApproveShortcut
        self.focusesOnAppear = focusesOnAppear
        self.labels = labels
        self.onAlwaysAllow = onAlwaysAllow
        self.onExpire = onExpire
        self.onDeny = onDeny
        self.onApprove = onApprove
    }

    private typealias Tokens = MonarchAiToolApprovalTokens

    private var risk: MonarchAiToolCallRisk { Tokens.risk(riskOverride, part: part) }
    private var title: String { Tokens.title(summary: summary, part: part, toolLabels: toolLabels) }
    private var ended: MonarchAiToolApprovalOutcome? { Tokens.ended(outcomeOverride, part: part) }
    private var isResolved: Bool { Tokens.isResolved(part.state, decision: decision, ended: ended) }
    private var offeredScopes: [MonarchAiToolApprovalScope] { Tokens.offeredScopes(scopes, risk: risk) }
    private var offersAlwaysAllow: Bool {
        Tokens.offersAlwaysAllow(hasCallback: onAlwaysAllow != nil, risk: risk, offersScopes: !offeredScopes.isEmpty)
    }
    private var deadline: Date? { Tokens.deadline(expiresAt, part: part) }

    /// The content of the view.
    public var body: some View {
        MonarchCard {
            VStack(alignment: .leading, spacing: Tokens.spacing) {
                header
                if let deadline, !isResolved {
                    countdown(to: deadline)
                }
                if let reasonText {
                    Text(reasonText)
                        .monarchTextStyle(.body)
                        .foregroundStyle(theme.colors.textDefault)
                        .frame(maxWidth: .infinity, alignment: .leading)
                }
                if !evidence.isEmpty {
                    evidenceList
                }
                if !isResolved, let line = Tokens.consequence(consequence, risk: risk, labels: labels) {
                    consequenceLine(line)
                }
                if showsArguments {
                    argumentsView
                }
                if isResolved {
                    outcomeView(Tokens.outcome(part.state, decision: decision, ended: ended))
                } else {
                    decisionControls
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .accessibilityElement(children: .contain)
        .task(id: part.id) { appear() }
    }

    /// Once it is over, how it ended takes the place of "Approval needed".
    private var header: some View {
        let outcome = isResolved ? Tokens.outcome(part.state, decision: decision, ended: ended) : nil
        let eyebrow = outcome.map { Tokens.outcomeText($0, labels: labels) } ?? Tokens.eyebrow(labels)
        let riskName = isResolved ? nil : Tokens.shownRisk(risk, isShown: showsRisk, labels: labels)
        return VStack(alignment: .leading, spacing: Tokens.tightSpacing) {
            if let eyebrow {
                HStack(alignment: .firstTextBaseline, spacing: Tokens.tightSpacing) {
                    if let outcome {
                        MonarchIcon(systemName: Tokens.outcomeSymbol(outcome), size: .sm)
                            .foregroundStyle(theme.colors[role: Tokens.outcomeColor(outcome)])
                    } else {
                        riskIcon
                    }
                    Text(eyebrow)
                        .monarchTextStyle(.caption)
                        .foregroundStyle(
                            theme.colors[role: outcome.map(Tokens.outcomeColor) ?? Tokens.secondaryText]
                        )
                }
            }
            HStack(alignment: .firstTextBaseline, spacing: Tokens.buttonSpacing) {
                if eyebrow == nil, !isResolved {
                    riskIcon
                }
                Text(title)
                    .monarchTextStyle(.subheading)
                    .foregroundStyle(theme.colors.textDefault)
                    .fixedSize(horizontal: false, vertical: true)
                    .frame(maxWidth: .infinity, alignment: .leading)
            }
            if let riskName {
                Text(riskName)
                    .monarchTextStyle(.caption)
                    .foregroundStyle(theme.colors[role: Tokens.accent(risk)])
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Tokens.headerLabel(eyebrow: eyebrow, title: title, risk: riskName))
        .accessibilityAddTraits(.isHeader)
    }

    private var riskIcon: some View {
        MonarchIcon(systemName: Tokens.riskSymbol(risk), size: .sm)
            .foregroundStyle(theme.colors[role: Tokens.accent(risk)])
    }

    private var evidenceList: some View {
        VStack(alignment: .leading, spacing: Tokens.buttonSpacing) {
            ForEach(evidence) { item in
                VStack(alignment: .leading, spacing: 0) {
                    Text(item.text)
                        .monarchTextStyle(.body)
                        .foregroundStyle(theme.colors.textDefault)
                    if let source = item.source {
                        Text(source)
                            .monarchTextStyle(.caption)
                            .foregroundStyle(theme.colors[role: Tokens.secondaryText])
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                .accessibilityElement(children: .combine)
            }
        }
    }

    private func countdown(to deadline: Date) -> some View {
        TimelineView(.periodic(from: Tokens.tickOrigin, by: Tokens.tick)) { context in
            let left = Tokens.secondsLeft(until: deadline, now: pinnedNow ?? context.date)
            HStack(alignment: .firstTextBaseline, spacing: Tokens.tightSpacing) {
                MonarchIcon(systemName: Tokens.clockSymbol, size: .sm)
                Text(Tokens.expiresIn(left, labels: labels))
                    .monarchTextStyle(.caption)
                    .monospacedDigit()
            }
            .foregroundStyle(theme.colors[role: Tokens.countdownColor(secondsLeft: left)])
            .accessibilityElement(children: .combine)
            // A timer is not read on every change: reading every second would drown everything else.
            .accessibilityAddTraits(.updatesFrequently)
            .onChange(of: left, initial: true) { _, seconds in
                clockMoved(to: seconds)
            }
        }
    }

    private func consequenceLine(_ text: String) -> some View {
        HStack(alignment: .firstTextBaseline, spacing: Tokens.tightSpacing) {
            MonarchIcon(systemName: Tokens.warningSymbol, size: .sm)
                .foregroundStyle(theme.colors[role: Tokens.accent(risk)])
            Text(text)
                .monarchTextStyle(.body, weight: .medium)
                .foregroundStyle(theme.colors.textDefault)
                .frame(maxWidth: .infinity, alignment: .leading)
        }
        .accessibilityElement(children: .combine)
    }

    @ViewBuilder private var argumentsView: some View {
        VStack(alignment: .leading, spacing: Tokens.tightSpacing) {
            Text(labels.arguments ?? MonarchAiToolApprovalStrings.arguments)
                .monarchTextStyle(.label)
                .foregroundStyle(theme.colors.textDefault)
                .accessibilityAddTraits(.isHeader)
            if Tokens.hasNoArguments(part.input) {
                Text(labels.noArguments ?? MonarchAiToolApprovalStrings.noArguments)
                    .monarchTextStyle(.body)
                    .foregroundStyle(theme.colors[role: Tokens.secondaryText])
            } else if let arguments = Tokens.arguments(
                part.input,
                argumentLabels: argumentLabels,
                order: argumentOrder,
                empty: Tokens.emptyValue(labels)
            ) {
                ForEach(arguments, id: \.key) { argument in
                    VStack(alignment: .leading, spacing: 0) {
                        Text(argument.label)
                            .monarchTextStyle(.caption)
                            .foregroundStyle(theme.colors[role: Tokens.secondaryText])
                        Text(argument.value)
                            .monarchTextStyle(.body)
                            .foregroundStyle(theme.colors.textDefault)
                            .textSelection(.enabled)
                    }
                    .accessibilityElement(children: .combine)
                }
            } else {
                Text(Tokens.readable(part.input, empty: Tokens.emptyValue(labels)))
                    .monarchTextStyle(.code)
                    .foregroundStyle(theme.colors.textDefault)
                    .textSelection(.enabled)
            }
        }
    }

    /// Under the card once nobody decided: why nothing ran, and one way forward.
    @ViewBuilder private func outcomeView(_ outcome: MonarchAiToolApprovalTokens.Outcome) -> some View {
        if Tokens.isUnanswered(outcome) {
            VStack(alignment: .leading, spacing: Tokens.tightSpacing) {
                if let detail = Tokens.outcomeDetail(outcome, labels: labels) {
                    Text(detail)
                        .monarchTextStyle(.caption)
                        .foregroundStyle(theme.colors[role: Tokens.secondaryText])
                }
                if outcome == .failed, let error = part.error, !error.isEmpty {
                    Text(error)
                        .monarchTextStyle(.caption)
                        .foregroundStyle(theme.colors[role: Tokens.secondaryText])
                }
                if let onAskAgain {
                    Button(labels.askAgain ?? MonarchAiToolApprovalStrings.askAgain) { onAskAgain(part) }
                        .buttonStyle(.monarch(.secondary, size: Tokens.buttonSize))
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
    }

    @ViewBuilder private var decisionControls: some View {
        if isEditing {
            MonarchFormField(
                labels.argumentsJSON ?? MonarchAiToolApprovalStrings.argumentsJSON,
                error: hasJSONError ? labels.invalidJSON ?? MonarchAiToolApprovalStrings.invalidJSON : nil
            ) {
                MonarchActionEditorMultilineField(
                    label: labels.argumentsJSON ?? MonarchAiToolApprovalStrings.argumentsJSON,
                    text: $json,
                    prompt: nil
                )
                .autocorrectionDisabled()
                .onChange(of: json) { hasJSONError = false }
            }
        }
        if isReasonOpen {
            MonarchFormField(labels.reason ?? MonarchAiToolApprovalStrings.reason) {
                MonarchActionEditorMultilineField(
                    label: labels.reason ?? MonarchAiToolApprovalStrings.reason,
                    text: $reason,
                    prompt: nil
                )
            }
        }
        if offersAlwaysAllow {
            Toggle(labels.alwaysAllow ?? MonarchAiToolApprovalStrings.alwaysAllow, isOn: $alwaysAllows)
                .toggleStyle(.monarchCheckbox)
        }
        if offeredScopes.count > 1 {
            scopeChoice
        }
        MonarchFlowLayout(spacing: Tokens.buttonSpacing) {
            if Tokens.offersEditing(isEditable: isEditable, showsArguments: showsArguments) {
                Button(
                    isEditing
                        ? labels.discardEdits ?? MonarchAiToolApprovalStrings.discardEdits
                        : labels.editArguments ?? MonarchAiToolApprovalStrings.editArguments
                ) {
                    toggleEditing()
                }
                .buttonStyle(.monarch(.ghost, size: Tokens.buttonSize))
            }
            if allowsReason, !isReasonOpen {
                Button(labels.addReason ?? MonarchAiToolApprovalStrings.addReason) { isReasonOpen = true }
                    .buttonStyle(.monarch(.ghost, size: Tokens.buttonSize))
            }
            Button(labels.deny ?? MonarchAiToolApprovalStrings.deny) { deny() }
                .buttonStyle(.monarch(.secondary, size: Tokens.buttonSize))
                .accessibilityFocused($focusedButton, equals: .denied)
            approveButton
        }
    }

    /// Approve, with Command-Return on a hardware keyboard when the app asked for it and the risk allows it.
    @ViewBuilder private var approveButton: some View {
        let button = Button(labels.approve ?? MonarchAiToolApprovalStrings.approve) { approve() }
            .buttonStyle(.monarch(Tokens.approveVariant(risk), size: Tokens.buttonSize))
            .accessibilityFocused($focusedButton, equals: .approved)
        if Tokens.offersShortcut(allowsApproveShortcut, risk: risk) {
            button.keyboardShortcut(.return, modifiers: .command)
        } else {
            button
        }
    }

    private var scopeChoice: some View {
        let description = Tokens.scopeDescription(shownScope, labels: labels)
        return MonarchSelectField(
            labels.scope ?? MonarchAiToolApprovalStrings.scope,
            selection: Binding(get: { shownScope }, set: { scope = $0 }),
            valueText: Tokens.scopeName(shownScope, labels: labels),
            helper: description
        ) {
            ForEach(offeredScopes, id: \.self) { choice in
                Text(Tokens.scopeName(choice, labels: labels)).tag(choice)
            }
        }
    }

    /// The scope in effect: the one chosen, when it is offered; else the first offered; else once.
    private var shownScope: MonarchAiToolApprovalScope {
        Tokens.scope(chosen: scope, offered: offeredScopes)
    }

    private func appear() {
        decision = nil
        isEditing = false
        json = Tokens.editorText(part.input)
        hasJSONError = false
        isReasonOpen = false
        reason = ""
        alwaysAllows = false
        scope = offeredScopes.first ?? .once
        announcedMark = nil
        guard part.state == .pendingApproval, ended == nil else { return }
        if announcesAppearance {
            AccessibilityNotification.Announcement(Tokens.announcement(title, labels: labels)).post()
        }
        if focusesOnAppear {
            focusedButton = Tokens.focusesDeny(risk) ? .denied : .approved
        }
    }

    /// The clock reached `seconds` left: expire at zero, else announce at a few moments only.
    private func clockMoved(to seconds: Int) {
        guard !isResolved else { return }
        if seconds == 0 {
            decision = .expired
            AccessibilityNotification.Announcement(Tokens.expiredAnnouncement(labels)).post()
            onExpire?()
            return
        }
        if let mark = Tokens.announcementMark(secondsLeft: seconds), announcedMark != mark {
            announcedMark = mark
            AccessibilityNotification.Announcement(Tokens.expiresSoon(mark, labels: labels)).post()
        }
    }

    private func toggleEditing() {
        if isEditing {
            json = Tokens.editorText(part.input)
            hasJSONError = false
        }
        isEditing.toggle()
    }

    private func approve() {
        guard !isResolved else { return }
        var input: MonarchAiJSON?
        if isEditing {
            switch Tokens.edited(json, original: Tokens.editorText(part.input)) {
            case .unchanged: input = nil
            case .changed(let value): input = value
            case .invalid:
                hasJSONError = true
                return
            }
        }
        let chosen = shownScope
        if Tokens.callsAlwaysAllow(
            isTicked: alwaysAllows,
            offersAlwaysAllow: offersAlwaysAllow,
            offersScopes: !offeredScopes.isEmpty,
            scope: chosen
        ) {
            onAlwaysAllow?(part.name)
        }
        decision = .approved
        onApprove(input, chosen)
    }

    private func deny() {
        guard !isResolved else { return }
        let why = reason.trimmingCharacters(in: .whitespacesAndNewlines)
        decision = .denied
        onDeny(why.isEmpty ? nil : why)
    }
}

extension MonarchAiToolApproval {
    /// The card without its own "Approval needed" announcement, for a queue that announces the position.
    func announcingAppearance(_ announces: Bool) -> MonarchAiToolApproval {
        var copy = self
        copy.announcesAppearance = announces
        return copy
    }
}

#if DEBUG
    #Preview("MonarchAiToolApproval") {
        MonarchPreviewMatrix {
            VStack(alignment: .leading) {
                MonarchAiToolApproval(
                    MonarchAiToolCallPart(
                        id: "1",
                        name: "send_email",
                        input: ["to": ["ada@example.com", "sam@example.com"], "subject": "Q3 plan"],
                        state: .pendingApproval
                    ),
                    summary: "Send email to 2 people",
                    onAlwaysAllow: { _ in },
                    onDeny: { _ in },
                    onApprove: { _ in }
                )
                MonarchAiToolApproval(
                    MonarchAiToolCallPart(
                        id: "2",
                        name: "delete_records",
                        input: ["count": 12],
                        state: .pendingApproval
                    ),
                    risk: .destructive,
                    onDeny: { _ in },
                    onApprove: { _ in }
                )
                MonarchAiToolApproval(
                    MonarchAiToolCallPart(
                        id: "3",
                        name: "share_file",
                        state: .pendingApproval,
                        approvalExpiresAt: "2026-03-02T10:15:42.000Z"
                    ),
                    scopes: [.once, .session, .always],
                    onDeny: { _ in },
                    onApprove: { _, _ in }
                )
                .monarchNow(Date(timeIntervalSince1970: 1_772_446_500))
                MonarchAiToolApproval(
                    MonarchAiToolCallPart(id: "4", name: "share_file", state: .cancelled, approvalOutcome: .timedOut),
                    onDeny: { _ in },
                    onApprove: { _ in }
                )
            }
        }
    }
#endif
