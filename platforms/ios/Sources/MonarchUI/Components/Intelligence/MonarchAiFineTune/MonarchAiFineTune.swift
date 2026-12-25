import SwiftUI

/// A compact inspector whose properties the person adjusts directly or by asking the assistant.
///
/// ```swift
/// MonarchAiFineTune($values, sections: sections, proposal: proposal, onAsk: { ask($0) })
/// ```
///
/// Numbers are typed or dragged along their name, choices are segments or a menu, colours a menu of swatches,
/// plus switches and text. What the assistant suggests shows in place with its old value and counts only once
/// accepted, one by one or together. Undo and Reset are included, and `onPreview` follows what the controls show.
///
/// Accessibility: a number is adjustable by swiping up and down. A suggested field says "Was 16 px" and has
/// Accept and Go back buttons named by the property. Suggestions and decisions are announced.
@_spi(Experimental) public struct MonarchAiFineTune: View {
    @Binding private var values: [String: MonarchAiFineTuneValue]
    private let sections: [MonarchAiFineTuneSection]
    private let title: String?
    private let proposal: MonarchAiFineTuneProposal?
    private let resetValues: [String: MonarchAiFineTuneValue]?
    private let isAsking: Bool
    private let labels: MonarchAiFineTuneLabels
    private let onPreview: (@MainActor ([String: MonarchAiFineTuneValue]) -> Void)?
    private let onDecide: (@MainActor (MonarchAiFineTuneDecision, [String]) -> Void)?
    private let onAsk: (@MainActor (String) -> Void)?

    @Environment(\.monarchTheme) private var theme
    @Environment(\.dynamicTypeSize) private var typeSize
    @State private var history: [[String: MonarchAiFineTuneValue]] = []
    @State private var initial: [String: MonarchAiFineTuneValue]?
    @State private var decidedKey = ""
    @State private var decidedSet: Set<String> = []
    @State private var request = ""
    @State private var dragStart: Double?
    @FocusState private var typing: String?
    @State private var typed = ""

    private typealias Tokens = MonarchAiFineTuneTokens
    private typealias Strings = MonarchAiFineTuneStrings

    /// An inspector.
    ///
    /// - Parameters:
    ///   - values: What the person set or accepted, by field id; never a suggestion still in review.
    ///   - sections: The properties, in groups.
    ///   - title: What is being adjusted. "Adjust" by default.
    ///   - proposal: Changes the assistant suggests.
    ///   - resetValues: What Reset goes back to. The values at first appearance by default.
    ///   - isAsking: The assistant is working on a request.
    ///   - labels: Replacements for the built-in strings.
    ///   - onPreview: The values with the suggestions on top; draw the live preview from it.
    ///   - onDecide: Called when the person decides on suggested values.
    ///   - onAsk: Asks for a change in words. Without it there is no request field.
    public init(
        _ values: Binding<[String: MonarchAiFineTuneValue]>,
        sections: [MonarchAiFineTuneSection],
        title: String? = nil,
        proposal: MonarchAiFineTuneProposal? = nil,
        resetValues: [String: MonarchAiFineTuneValue]? = nil,
        isAsking: Bool = false,
        labels: MonarchAiFineTuneLabels = MonarchAiFineTuneLabels(),
        onPreview: (@MainActor ([String: MonarchAiFineTuneValue]) -> Void)? = nil,
        onDecide: (@MainActor (MonarchAiFineTuneDecision, [String]) -> Void)? = nil,
        onAsk: (@MainActor (String) -> Void)? = nil
    ) {
        self._values = values
        self.sections = sections
        self.title = title
        self.proposal = proposal
        self.resetValues = resetValues
        self.isAsking = isAsking
        self.labels = labels
        self.onPreview = onPreview
        self.onDecide = onDecide
        self.onAsk = onAsk
    }

    private var decided: Set<String> { decidedKey == (proposal?.id ?? "") ? decidedSet : [] }

    private var pending: [String] {
        Tokens.pending(proposal, sections: sections, values: values, decided: decided)
    }

    private var shown: [String: MonarchAiFineTuneValue] {
        var result = values
        for id in pending { result[id] = proposal?.values[id] }
        return result
    }

    private var fields: [MonarchAiFineTuneField] { sections.flatMap(\.fields) }

    private func text(_ value: MonarchAiFineTuneValue?, _ field: MonarchAiFineTuneField) -> String {
        Tokens.text(
            value,
            field: field,
            on: Strings.string("on"),
            off: Strings.string("off"),
            empty: Strings.string("empty")
        )
    }

    /// The content of the view.
    public var body: some View {
        let heading = title ?? labels.title ?? Strings.string("title")
        return MonarchCard {
            VStack(alignment: .leading, spacing: Tokens.spacing) {
                header(heading)
                ForEach(sections) { section in
                    MonarchDivider()
                    if let title = section.title {
                        Text(title)
                            .monarchTextStyle(.label)
                            .foregroundStyle(theme.colors.textDefault)
                            .accessibilityAddTraits(.isHeader)
                    }
                    ForEach(section.fields) { field in
                        row(field)
                    }
                }
                if !pending.isEmpty { review }
                if let onAsk {
                    MonarchDivider()
                    ask(onAsk)
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(heading)
        .onAppear {
            if initial == nil { initial = values }
            onPreview?(shown)
            announceProposal()
        }
        .onChange(of: shown) { _, now in onPreview?(now) }
        .onChange(of: proposal?.id) { announceProposal() }
        .onChange(of: typing) { old, _ in if let old { commitTyped(old) } }
    }

    private func header(_ heading: String) -> some View {
        MonarchFlowLayout(spacing: Tokens.tightSpacing, justification: .spaceBetween) {
            Text(heading)
                .monarchTextStyle(.subheading)
                .foregroundStyle(theme.colors.textDefault)
                .accessibilityAddTraits(.isHeader)
            HStack(spacing: Tokens.tightSpacing) {
                Button(labels.undo ?? Strings.string("undo"), action: undo)
                    .buttonStyle(.monarch(.ghost, size: .sm))
                    .disabled(history.isEmpty)
                Button(labels.reset ?? Strings.string("reset"), action: reset)
                    .buttonStyle(.monarch(.ghost, size: .sm))
                    .disabled(values == (resetValues ?? initial ?? values))
            }
        }
        .frame(maxWidth: .infinity)
    }

    // MARK: Rows

    private func row(_ field: MonarchAiFineTuneField) -> some View {
        let isSuggested = pending.contains(field.id)
        return VStack(alignment: .leading, spacing: 0) {
            control(field, isSuggested: isSuggested)
            if isSuggested {
                let new = text(proposal?.values[field.id], field)
                let old = text(values[field.id], field)
                HStack(spacing: Tokens.tightSpacing) {
                    MonarchIcon(systemName: Tokens.assistantSymbol, size: .sm)
                        .foregroundStyle(theme.colors.textMuted)
                        .accessibilityHidden(true)
                    Text(Strings.string("was", old))
                        .monarchTextStyle(.caption)
                        .foregroundStyle(theme.colors.textMuted)
                        .frame(maxWidth: .infinity, alignment: .leading)
                    iconButton(Tokens.revertSymbol, label: Strings.pair("revert", field.label, old)) {
                        decide(.reverted, [field.id])
                    }
                    iconButton(Tokens.acceptSymbol, label: Strings.pair("accept", field.label, new)) {
                        decide(.accepted, [field.id])
                    }
                }
            }
        }
    }

    private func iconButton(_ symbol: String, label: String, action: @escaping @MainActor () -> Void) -> some View {
        Button(action: action) {
            MonarchIcon(systemName: symbol)
                .foregroundStyle(theme.colors.textDefault)
                .monarchMinimumHitTarget()
        }
        .buttonStyle(.plain)
        .accessibilityLabel(label)
    }

    private func name(_ field: MonarchAiFineTuneField) -> some View {
        Text(field.label)
            .monarchTextStyle(.body)
            .foregroundStyle(theme.colors.textMuted)
    }

    /// The name beside its control, or above it at accessibility text sizes.
    private func beside<Control: View>(
        _ field: MonarchAiFineTuneField,
        @ViewBuilder control: () -> Control
    ) -> some View {
        Group {
            if typeSize.isAccessibilitySize {
                VStack(alignment: .leading, spacing: Tokens.tightSpacing) {
                    name(field).accessibilityHidden(true)
                    control()
                }
            } else {
                HStack(spacing: Tokens.spacing) {
                    name(field)
                        .frame(width: Tokens.name, alignment: .leading)
                        .accessibilityHidden(true)
                    control().frame(maxWidth: .infinity, alignment: .leading)
                }
            }
        }
        .frame(minHeight: 44)
    }

    private func box<Content: View>(isSuggested: Bool, @ViewBuilder content: () -> Content) -> some View {
        content()
            .padding(.horizontal, Tokens.spacing)
            .frame(maxWidth: .infinity, minHeight: 44)
            .background(RoundedRectangle(cornerRadius: theme.radius.field).fill(theme.colors.bgSurface))
            .overlay(
                RoundedRectangle(cornerRadius: theme.radius.field)
                    .strokeBorder(
                        isSuggested ? theme.colors.textDefault : theme.colors.borderStrong,
                        lineWidth: isSuggested ? 1.5 : 1
                    )
            )
    }

    @ViewBuilder private func control(_ field: MonarchAiFineTuneField, isSuggested: Bool) -> some View {
        let value = shown[field.id]
        switch field.kind {
        case .number(let range, let step, let unit):
            number(field, range: range, step: step, unit: unit, isSuggested: isSuggested)
        case .toggle:
            Toggle(
                isOn: Binding(
                    get: { value == .flag(true) },
                    set: { set(field.id, .flag($0)) }
                )
            ) {
                name(field)
            }
            .frame(minHeight: 44)
        case .text(let prompt, let maxLength):
            beside(field) {
                box(isSuggested: isSuggested) {
                    TextField(
                        field.label,
                        text: Binding(
                            get: { if case .text(let text) = shown[field.id] { text } else { "" } },
                            set: { typed in set(field.id, .text(maxLength.map { String(typed.prefix($0)) } ?? typed)) }
                        ),
                        prompt: prompt.map { Text($0) }
                    )
                    .textFieldStyle(.plain)
                    .monarchTextStyle(.body)
                }
            }
        case .choice(let options) where options.count <= 4:
            beside(field) {
                Picker(field.label, selection: choice(field.id)) {
                    ForEach(options) { option in
                        if let image = option.systemImage {
                            Image(systemName: image).accessibilityLabel(option.label).tag(option.value)
                        } else {
                            Text(option.label).tag(option.value)
                        }
                    }
                }
                .pickerStyle(.segmented)
                .labelsHidden()
            }
        case .choice(let options), .color(let options):
            let current = options.first { .text($0.value) == value }
            beside(field) {
                Menu {
                    Picker(field.label, selection: choice(field.id)) {
                        ForEach(options) { Text($0.label).tag($0.value) }
                    }
                } label: {
                    box(isSuggested: isSuggested) {
                        HStack(spacing: Tokens.tightSpacing) {
                            if let color = current?.color {
                                Circle()
                                    .fill(color)
                                    .overlay(Circle().strokeBorder(theme.colors.borderStrong))
                                    .frame(width: 16, height: 16)
                            }
                            Text(current?.label ?? Strings.string("empty"))
                                .monarchTextStyle(.body)
                                .foregroundStyle(theme.colors.textDefault)
                                .frame(maxWidth: .infinity, alignment: .leading)
                            MonarchIcon(systemName: Tokens.menuSymbol, size: .sm)
                                .foregroundStyle(theme.colors.textMuted)
                        }
                    }
                }
                .menuStyle(.button)
                .buttonStyle(.plain)
                .menuIndicator(.hidden)
                .accessibilityLabel(field.label)
                .accessibilityValue(current?.label ?? "")
            }
        }
    }

    private func choice(_ id: String) -> Binding<String> {
        Binding(
            get: { if case .text(let text) = shown[id] { text } else { "" } },
            set: { set(id, .text($0)) }
        )
    }

    private func number(
        _ field: MonarchAiFineTuneField,
        range: ClosedRange<Double>?,
        step: Double,
        unit: String?,
        isSuggested: Bool
    ) -> some View {
        let current: Double = if case .number(let number) = shown[field.id] { number } else { 0 }
        return box(isSuggested: isSuggested) {
            HStack(spacing: Tokens.tightSpacing) {
                // Drag along the name to change the number.
                name(field)
                    .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
                    .contentShape(Rectangle())
                    .gesture(
                        DragGesture(minimumDistance: 8)
                            .onChanged { drag in
                                if dragStart == nil {
                                    dragStart = current
                                    remember()
                                }
                                let next = Tokens.dragged(
                                    from: dragStart ?? current,
                                    by: drag.translation.width,
                                    step: step,
                                    range: range
                                )
                                apply(field.id, .number(next))
                            }
                            .onEnded { _ in dragStart = nil }
                    )
                    .accessibilityHidden(true)
                TextField(
                    field.label,
                    text: Binding(
                        get: { typing == field.id ? typed : Tokens.number(current) },
                        set: { typed = $0 }
                    )
                )
                .textFieldStyle(.plain)
                .monarchTextStyle(.body)
                .monospacedDigit()
                .multilineTextAlignment(.trailing)
                .fixedSize()
                .focused($typing, equals: field.id)
                .onSubmit { typing = nil }
                #if os(iOS)
                    .keyboardType(.numbersAndPunctuation)
                #endif
                .accessibilityAdjustableAction { direction in
                    let by = direction == .increment ? step : -step
                    set(field.id, .number(Tokens.clamped(current + by, to: range)))
                }
                if let unit {
                    Text(unit).monarchTextStyle(.body).foregroundStyle(theme.colors.textMuted)
                }
            }
        }
        .onChange(of: typing) { _, now in
            if now == field.id { typed = Tokens.number(current) }
        }
    }

    // MARK: Suggestions

    private var review: some View {
        let ids = pending
        return VStack(alignment: .leading, spacing: Tokens.tightSpacing) {
            MonarchDivider()
            if let note = proposal?.note {
                Text(note).monarchTextStyle(.body).foregroundStyle(theme.colors.textDefault)
            }
            MonarchFlowLayout(spacing: Tokens.tightSpacing, justification: .spaceBetween) {
                Text(Strings.count("count", ids.count))
                    .monarchTextStyle(.caption)
                    .foregroundStyle(theme.colors.textMuted)
                HStack(spacing: Tokens.tightSpacing) {
                    Button(labels.revertAll ?? Strings.string("revertAll")) { decide(.reverted, ids) }
                        .buttonStyle(.monarch(.ghost, size: .sm))
                    Button(labels.acceptAll ?? Strings.string("acceptAll")) { decide(.accepted, ids) }
                        .buttonStyle(.monarch(.primary, size: .sm))
                }
            }
            .frame(maxWidth: .infinity)
        }
    }

    private func ask(_ onAsk: @escaping @MainActor (String) -> Void) -> some View {
        let send = {
            let text = request.trimmingCharacters(in: .whitespacesAndNewlines)
            guard !text.isEmpty, !isAsking else { return }
            onAsk(text)
            request = ""
        }
        return HStack(spacing: Tokens.tightSpacing) {
            box(isSuggested: false) {
                TextField(labels.ask ?? Strings.string("ask"), text: $request)
                    .textFieldStyle(.plain)
                    .monarchTextStyle(.body)
                    .submitLabel(.send)
                    .onSubmit(send)
            }
            MonarchButton(
                isAsking ? labels.working ?? Strings.string("working") : labels.send ?? Strings.string("send"),
                variant: .secondary,
                size: .sm,
                isLoading: isAsking,
                action: { send() }
            )
        }
    }

    // MARK: Changes

    private func remember() {
        history.append(values)
        if history.count > Tokens.historyLimit { history.removeFirst() }
    }

    private func markDecided(_ ids: [String]) {
        let key = proposal?.id ?? ""
        decidedSet = decided.union(ids)
        decidedKey = key
    }

    /// Writes a value the person chose, replacing a suggestion for it.
    private func apply(_ id: String, _ value: MonarchAiFineTuneValue) {
        if pending.contains(id) {
            markDecided([id])
            onDecide?(.replaced, [id])
        }
        values[id] = value
    }

    private func set(_ id: String, _ value: MonarchAiFineTuneValue) {
        guard shown[id] != value else { return }
        remember()
        apply(id, value)
    }

    private func commitTyped(_ id: String) {
        guard let field = fields.first(where: { $0.id == id }), case .number(let range, _, _) = field.kind,
            let number = Tokens.parse(typed)
        else { return }
        let current: Double = if case .number(let value) = shown[id] { value } else { 0 }
        // Text that only rounds the number is not a change.
        if Tokens.number(number) != Tokens.number(current) { set(id, .number(Tokens.clamped(number, to: range))) }
    }

    private func decide(_ decision: MonarchAiFineTuneDecision, _ ids: [String]) {
        if decision == .accepted {
            remember()
            for id in ids { values[id] = proposal?.values[id] }
        }
        markDecided(ids)
        onDecide?(decision, ids)
        post(Strings.count(decision == .accepted ? "accepted" : "reverted", ids.count))
    }

    private func undo() {
        guard let before = history.popLast() else { return }
        values = before
        post(Strings.string("undone"))
    }

    private func reset() {
        remember()
        values = resetValues ?? initial ?? values
        markDecided(pending)
        post(Strings.string("resetDone"))
    }

    private func announceProposal() {
        let ids = pending
        guard !ids.isEmpty else { return }
        let changes = fields.filter { ids.contains($0.id) }.map {
            Strings.pair("change", $0.label, text(proposal?.values[$0.id], $0))
        }
        post("\(Strings.count("count", ids.count)): \(changes.joined(separator: "; "))")
    }

    private func post(_ message: String) {
        AccessibilityNotification.Announcement(message).post()
    }
}

#if DEBUG
    #Preview("MonarchAiFineTune") {
        let values: [String: MonarchAiFineTuneValue] = ["padding": .number(16), "outline": .flag(true)]
        MonarchPreviewMatrix {
            MonarchAiFineTune(
                .constant(values),
                sections: [
                    MonarchAiFineTuneSection(
                        id: "layout",
                        title: "Layout",
                        fields: [
                            MonarchAiFineTuneField(
                                id: "padding",
                                label: "Padding",
                                kind: .number(range: 0...48, step: 4, unit: "px")
                            ),
                            MonarchAiFineTuneField(id: "outline", label: "Outline", kind: .toggle),
                        ]
                    )
                ],
                title: "Notice",
                proposal: MonarchAiFineTuneProposal(id: "room", note: "More room.", values: ["padding": .number(24)]),
                onAsk: { _ in }
            )
        }
    }
#endif
