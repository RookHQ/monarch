import SwiftUI

/// An automation drawn as a flow: a trigger, then actions and conditions with two branches.
///
/// ```swift
/// MonarchAiFlow($automation, catalog: catalog)
/// ```
///
/// The flow lays itself out in one column and scrolls with the page it is in. A step opens in place to change
/// what it does. Steps are added with the plus buttons, moved from their menu or by dragging their icon onto a
/// plus button, and removed with Undo. With a `run` it shows how each step went, in words, and cannot be edited.
/// ``MonarchAiAutomationSentence`` reads and changes the same ``MonarchAiAutomation``.
///
/// Accessibility: the flow is a container named "Automation"; its steps are read in the order they run, each
/// with its kind ("Trigger", "Action", "Condition"), and a branch is a container named "Yes" or "Otherwise".
/// Moving and removing are also VoiceOver actions on a step. A move, a removal and each change of a run are
/// announced.
@_spi(Experimental) public struct MonarchAiFlow: View {
    @Binding private var value: MonarchAiAutomation
    private let catalog: MonarchAiAutomationCatalog
    private let run: [String: MonarchAiAutomationStepRun]?
    private let isReadOnly: Bool
    private let isLoading: Bool
    private let errorMessage: String?
    private let onRetry: (@MainActor () -> Void)?
    private let createId: (@MainActor () -> String)?
    private let words: MonarchAiAutomationWords
    private let labels: MonarchAiFlowLabels

    @Environment(\.monarchTheme) private var theme
    @Environment(\.dynamicTypeSize) private var typeSize
    @State private var selected: String?
    @State private var removal: Removal?
    @AccessibilityFocusState private var focused: String?

    private typealias Tokens = MonarchAiFlowTokens
    private typealias Strings = MonarchAiFlowStrings

    private struct Removal {
        let before: MonarchAiAutomation
        let after: MonarchAiAutomation
        let text: String
        let id: String
    }

    /// A flow.
    ///
    /// - Parameters:
    ///   - value: The automation.
    ///   - catalog: The triggers, actions and condition fields the app offers.
    ///   - run: How each step went, by step id. While it is given the flow shows the run and cannot be edited.
    ///   - isReadOnly: Shows the flow without any way to change it.
    ///   - selection: The step whose details start open.
    ///   - isLoading: Shows placeholders while the automation is on its way.
    ///   - errorMessage: Shows that the automation could not be loaded. An empty string shows the built-in words.
    ///   - onRetry: Shows "Try again" with the error.
    ///   - createId: Makes the id of a new step.
    ///   - words: Replacements for the names of comparisons and the joining words.
    ///   - labels: Replacements for the built-in strings.
    public init(
        _ value: Binding<MonarchAiAutomation>,
        catalog: MonarchAiAutomationCatalog,
        run: [String: MonarchAiAutomationStepRun]? = nil,
        isReadOnly: Bool = false,
        selection: String? = nil,
        isLoading: Bool = false,
        errorMessage: String? = nil,
        onRetry: (@MainActor () -> Void)? = nil,
        createId: (@MainActor () -> String)? = nil,
        words: MonarchAiAutomationWords = MonarchAiAutomationWords(),
        labels: MonarchAiFlowLabels = MonarchAiFlowLabels()
    ) {
        self._value = value
        self.catalog = catalog
        self.run = run
        self.isReadOnly = isReadOnly
        self._selected = State(initialValue: selection)
        self.isLoading = isLoading
        self.errorMessage = errorMessage
        self.onRetry = onRetry
        self.createId = createId
        self.words = words
        self.labels = labels
    }

    private var isEditable: Bool { !isReadOnly && run == nil }
    private var problems: [MonarchAiAutomationProblem] { run == nil ? value.problems(catalog: catalog) : [] }

    /// The content of the view.
    public var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            if isLoading {
                placeholders
            } else if let errorMessage {
                failure(errorMessage)
            } else {
                triggerStep
                list(value.steps, parent: nil, branch: .then)
            }
            if let removal, removal.after == value, isEditable {
                undoBar(removal)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(labels.label ?? Strings.label)
        .onChange(of: run) { before, now in
            announce(run: now ?? [:], after: before ?? [:])
        }
    }

    // MARK: Structure

    @ViewBuilder private var triggerStep: some View {
        if let trigger = value.trigger {
            card(.trigger(trigger))
        } else if isEditable {
            Menu {
                blockItems(catalog.triggers) { pickTrigger($0.type) }
            } label: {
                HStack(spacing: Tokens.tightSpacing) {
                    MonarchIcon(systemName: Tokens.addSymbol, size: .sm)
                    Text(labels.chooseTrigger ?? Strings.chooseTrigger).monarchTextStyle(.label)
                }
                .foregroundStyle(theme.colors.textDefault)
                .frame(maxWidth: .infinity)
                .padding(.vertical, Tokens.spacing)
                .frame(minHeight: 56)
                .overlay {
                    RoundedRectangle(cornerRadius: theme.radius.lg)
                        .strokeBorder(theme.colors.borderStrong, style: StrokeStyle(lineWidth: 1, dash: [4, 4]))
                }
                .contentShape(Rectangle())
            }
            .menuStyle(.button)
            .buttonStyle(.plain)
            .menuIndicator(.hidden)
        } else {
            Text(labels.noTrigger ?? Strings.noTrigger)
                .monarchTextStyle(.body)
                .foregroundStyle(theme.colors.textMuted)
                .frame(maxWidth: .infinity)
        }
    }

    /// The steps of one list with the places between them. Type-erased: a condition holds lists of its own.
    private func list(
        _ steps: [MonarchAiAutomationStep],
        parent: String?,
        branch: MonarchAiAutomationBranch
    ) -> AnyView {
        AnyView(
            VStack(alignment: .leading, spacing: 0) {
                ForEach(Array(steps.enumerated()), id: \.element.id) { index, step in
                    let previous =
                        index > 0
                        ? stepName(steps[index - 1])
                        : parent == nil ? value.trigger.map { name(of: .trigger($0)) } : nil
                    slot(MonarchAiAutomationSlot(parent: parent, branch: branch, index: index), after: previous)
                    switch step {
                    case .action(let action):
                        card(.action(action))
                    case .condition(let condition):
                        card(.condition(condition))
                        branches(condition)
                    }
                }
                if isEditable && (!steps.isEmpty || parent != nil || value.trigger != nil) {
                    slot(
                        MonarchAiAutomationSlot(parent: parent, branch: branch, index: steps.count),
                        after: steps.last.map { stepName($0) }
                            ?? (parent == nil ? value.trigger.map { name(of: .trigger($0)) } : nil)
                    )
                } else if steps.isEmpty && parent != nil {
                    Text(labels.emptyBranch ?? Strings.emptyBranch)
                        .monarchTextStyle(.caption)
                        .foregroundStyle(theme.colors.textMuted)
                        .padding(.vertical, Tokens.spacing)
                }
            }
        )
    }

    private func branches(_ condition: MonarchAiAutomationCondition) -> some View {
        VStack(alignment: .leading, spacing: Tokens.tightSpacing) {
            ForEach(MonarchAiAutomationBranch.allCases, id: \.self) { branch in
                let title =
                    branch == .then ? labels.then ?? Strings.then : labels.otherwise ?? Strings.otherwise
                let steps = branch == .then ? condition.then : condition.otherwise
                VStack(alignment: .leading, spacing: 0) {
                    HStack(spacing: 0) {
                        rule.frame(width: Tokens.spacing, height: Tokens.line)
                        Text(title)
                            .monarchTextStyle(.caption)
                            .foregroundStyle(theme.colors.textMuted)
                            .padding(.horizontal, Tokens.spacing)
                            .padding(.vertical, Tokens.tightSpacing)
                            .background(Capsule().fill(theme.colors.bgSurface))
                            .overlay(Capsule().strokeBorder(theme.colors.borderDefault))
                            .accessibilityAddTraits(.isHeader)
                    }
                    .padding(.top, Tokens.tightSpacing)
                    list(steps, parent: condition.id, branch: branch)
                        .padding(.leading, Tokens.branchIndent)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                // The rail: all the way down past the first branch, to the label of the last one.
                .overlay(alignment: .topLeading) {
                    rule.frame(width: Tokens.line)
                        .frame(maxHeight: branch == .then ? .infinity : Tokens.labelMiddle + Tokens.tightSpacing)
                        .padding(.bottom, branch == .then ? -Tokens.tightSpacing : 0)
                }
                .accessibilityElement(children: .contain)
                .accessibilityLabel(title)
            }
        }
        .padding(.leading, Tokens.spacing)
    }

    private var rule: some View {
        Rectangle().fill(theme.colors.borderStrong).accessibilityHidden(true)
    }

    /// The place between two steps: a line, and while editing a button that adds a step or takes a dragged one.
    @ViewBuilder private func slot(_ slot: MonarchAiAutomationSlot, after: String?) -> some View {
        if isEditable {
            VStack(spacing: 0) {
                rule.frame(width: Tokens.line, height: Tokens.connectorStub)
                Menu {
                    blockItems(catalog.actions) { add(slot, $0) }
                    if !catalog.fields.isEmpty {
                        Divider()
                        Button {
                            add(slot, nil)
                        } label: {
                            Label(labels.condition ?? Strings.condition, systemImage: Tokens.conditionSymbol)
                        }
                    }
                } label: {
                    MonarchIcon(systemName: Tokens.addSymbol, size: .sm)
                        .foregroundStyle(theme.colors.textMuted)
                        .frame(width: Tokens.addButton, height: Tokens.addButton)
                        .background(Circle().fill(theme.colors.bgSurface))
                        .overlay(Circle().strokeBorder(theme.colors.borderDefault))
                        .monarchMinimumHitTarget()
                }
                .menuStyle(.button)
                .buttonStyle(.plain)
                .menuIndicator(.hidden)
                .accessibilityLabel(
                    after.map { labels.addAfter?($0) ?? Strings.addAfter($0) } ?? labels.add ?? Strings.add
                )
                rule.frame(width: Tokens.line, height: Tokens.connectorStub)
            }
            .frame(maxWidth: .infinity)
            .dropDestination(for: String.self) { ids, _ in
                guard let id = ids.first, let target = Tokens.drop(id, on: slot, in: value) else { return false }
                move(id, to: target)
                return true
            }
        } else {
            rule.frame(width: Tokens.line, height: Tokens.connector)
                .frame(maxWidth: .infinity)
        }
    }

    @ViewBuilder private func blockItems(
        _ blocks: [MonarchAiAutomationBlock],
        pick: @escaping @MainActor (MonarchAiAutomationBlock) -> Void
    ) -> some View {
        ForEach(Tokens.grouped(blocks), id: \.group) { entry in
            Section(entry.group) {
                ForEach(entry.blocks) { block in
                    Button {
                        pick(block)
                    } label: {
                        if let image = block.systemImage {
                            Label(block.label, systemImage: image)
                        } else {
                            Text(block.label)
                        }
                    }
                }
            }
        }
    }

    // MARK: Cards

    /// What one card shows.
    private enum Item {
        case trigger(MonarchAiAutomationTrigger)
        case action(MonarchAiAutomationAction)
        case condition(MonarchAiAutomationCondition)

        var id: String {
            switch self {
            case .trigger(let trigger): trigger.id
            case .action(let action): action.id
            case .condition(let condition): condition.id
            }
        }
    }

    private func block(of item: Item) -> MonarchAiAutomationBlock? {
        switch item {
        case .trigger(let trigger): catalog.triggers.first { $0.type == trigger.type }
        case .action(let action): catalog.actions.first { $0.type == action.type }
        case .condition: nil
        }
    }

    private func params(of item: Item) -> [String: MonarchAiAutomationValue] {
        switch item {
        case .trigger(let trigger): trigger.params
        case .action(let action): action.params
        case .condition: [:]
        }
    }

    private func name(of item: Item) -> String {
        switch item {
        case .condition: labels.condition ?? Strings.condition
        case .trigger, .action: block(of: item)?.label ?? labels.unknown ?? Strings.unknown
        }
    }

    private func stepName(_ step: MonarchAiAutomationStep) -> String {
        switch step {
        case .action(let action): name(of: .action(action))
        case .condition(let condition): name(of: .condition(condition))
        }
    }

    private func card(_ item: Item) -> some View {
        let isOpen = selected == item.id
        let status = run?[item.id]
        return MonarchCard(elevation: .sm) {
            VStack(alignment: .leading, spacing: Tokens.spacing) {
                HStack(alignment: .top, spacing: Tokens.spacing) {
                    tile(item)
                    headAndStatus(item, status: status, isOpen: isOpen)
                    if isEditable { stepMenu(item) }
                }
                if isOpen { detail(item, status: status) }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .opacity(status?.state == .skipped ? 0.7 : 1)
        .accessibilityElement(children: .contain)
    }

    @ViewBuilder private func tile(_ item: Item) -> some View {
        let symbol: String =
            switch item {
            case .condition: Tokens.conditionSymbol
            case .trigger: block(of: item)?.systemImage ?? Tokens.triggerSymbol
            case .action: block(of: item)?.systemImage ?? Tokens.actionSymbol
            }
        let view = MonarchIcon(systemName: symbol)
            .foregroundStyle(theme.colors.textDefault)
            .frame(minWidth: Tokens.tile, minHeight: Tokens.tile)
            .background(RoundedRectangle(cornerRadius: theme.radius.md).fill(theme.colors.bgMuted))
            .accessibilityHidden(true)
        // The icon is also the handle.
        if isEditable, case .trigger = item {
            view
        } else if isEditable {
            view.draggable(item.id)
        } else {
            view
        }
    }

    @ViewBuilder private func headAndStatus(
        _ item: Item,
        status: MonarchAiAutomationStepRun?,
        isOpen: Bool
    ) -> some View {
        let head = Button {
            selected = isOpen ? nil : item.id
        } label: {
            headText(item, status: status)
                .frame(maxWidth: .infinity, minHeight: Tokens.tile, alignment: .leading)
                .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityValue(isOpen ? Text(verbatim: "▾") : Text(verbatim: ""))
        .accessibilityFocused($focused, equals: item.id)
        .accessibilityActions {
            if isEditable {
                if let up = Tokens.neighbour(item.id, by: -1, in: value) {
                    Button(labels.moveUp ?? Strings.moveUp) { move(item.id, to: up) }
                }
                if let down = Tokens.neighbour(item.id, by: 1, in: value) {
                    Button(labels.moveDown ?? Strings.moveDown) { move(item.id, to: down) }
                }
                Button(labels.remove ?? Strings.remove) { remove(item) }
            }
        }
        if let status {
            if typeSize.isAccessibilitySize {
                VStack(alignment: .leading, spacing: Tokens.tightSpacing) {
                    head
                    statusView(status.state)
                }
            } else {
                head
                statusView(status.state)
            }
        } else {
            head
        }
    }

    private func headText(_ item: Item, status: MonarchAiAutomationStepRun?) -> some View {
        let kind: String
        switch item {
        case .trigger: kind = Strings.kindTrigger
        case .action: kind = Strings.kindAction
        case .condition: kind = Strings.kindCondition
        }
        let missingLine = missing(item)
        return VStack(alignment: .leading, spacing: Tokens.tightSpacing) {
            if case .condition(let condition) = item {
                conditionLines(condition)
            } else {
                Text(name(of: item))
                    .monarchTextStyle(.bodyStrong)
                    .foregroundStyle(theme.colors.textDefault)
            }
            if let line = line(item, status: status) {
                Text(line)
                    .monarchTextStyle(.caption)
                    .foregroundStyle(theme.colors.textMuted)
            }
            if let missingLine {
                HStack(alignment: .firstTextBaseline, spacing: Tokens.tightSpacing) {
                    MonarchIcon(systemName: Tokens.missingSymbol, size: .sm)
                        .foregroundStyle(theme.colors.warningStrong)
                    Text(missingLine)
                        .monarchTextStyle(.caption)
                        .foregroundStyle(theme.colors.textMuted)
                }
            }
        }
        .multilineTextAlignment(.leading)
        .fixedSize(horizontal: false, vertical: true)
        .accessibilityElement(children: .combine)
        .accessibilityHint(kind)
    }

    @ViewBuilder private func conditionLines(_ condition: MonarchAiAutomationCondition) -> some View {
        let ifWord = labels.ifWord ?? Strings.ifWord
        if condition.conditions.isEmpty {
            Text(ifWord).monarchTextStyle(.body).foregroundStyle(theme.colors.textDefault)
        }
        ForEach(Array(condition.conditions.enumerated()), id: \.element.id) { index, test in
            let text = words.test(test, fields: catalog.fields)
            let lead = index == 0 ? ifWord : words.joining(condition.match)
            let strong = { (part: String) in Text(part).fontWeight(.semibold).foregroundStyle(theme.colors.textDefault)
            }
            Text("\(Text(lead)) \(strong(text.field)) \(Text(text.comparison)) \(strong(text.value))")
                .monarchTextStyle(.body)
                .foregroundStyle(theme.colors.textMuted)
        }
    }

    private func line(_ item: Item, status: MonarchAiAutomationStepRun?) -> String? {
        if status?.state == .failed, let detail = status?.detail { return detail }
        guard let block = block(of: item) else { return nil }
        let values = params(of: item)
        let set = block.params.map { $0.text(of: values[$0.id]) }.filter { !$0.isEmpty }
        if !set.isEmpty { return set.joined(separator: " · ") }
        return block.missing(in: values).isEmpty ? block.detail : nil
    }

    private func missing(_ item: Item) -> String? {
        guard problems.contains(where: { $0.stepId == item.id }) else { return nil }
        let say = { (names: String) in labels.missing?(names) ?? Strings.missing(names) }
        if case .condition(let condition) = item {
            guard !condition.conditions.isEmpty else { return labels.noConditions ?? Strings.noConditions }
            let fields = condition.conditions.map { words.test($0, fields: catalog.fields) }
                .filter { $0.value == MonarchAiAutomationWords.anything }.map(\.field)
            return say(fields.isEmpty ? labels.condition ?? Strings.condition : fields.joined(separator: ", "))
        }
        let names = block(of: item)?.missing(in: params(of: item)).map(\.label) ?? []
        return names.isEmpty ? labels.unknown ?? Strings.unknown : say(names.joined(separator: ", "))
    }

    private func statusView(_ state: MonarchAiAutomationRunState) -> some View {
        HStack(spacing: Tokens.tightSpacing) {
            if state == .running {
                ProgressView().controlSize(.small)
            } else {
                MonarchIcon(systemName: Tokens.symbol(state), size: .sm)
                    .foregroundStyle(theme.colors[role: Tokens.color(state)])
            }
            Text(labels.state?(state) ?? Strings.state(state))
                .monarchTextStyle(.caption)
                .foregroundStyle(theme.colors.textMuted)
        }
        .fixedSize()
        .accessibilityElement(children: .combine)
    }

    private func stepMenu(_ item: Item) -> some View {
        Menu {
            if case .trigger = item {
            } else {
                let up = Tokens.neighbour(item.id, by: -1, in: value)
                let down = Tokens.neighbour(item.id, by: 1, in: value)
                Button(labels.moveUp ?? Strings.moveUp) {
                    if let up { move(item.id, to: up) }
                }
                .disabled(up == nil)
                Button(labels.moveDown ?? Strings.moveDown) {
                    if let down { move(item.id, to: down) }
                }
                .disabled(down == nil)
                Divider()
            }
            Button(labels.remove ?? Strings.remove, role: .destructive) { remove(item) }
        } label: {
            MonarchIcon(systemName: Tokens.menuSymbol, size: .sm)
                .foregroundStyle(theme.colors.textMuted)
                .frame(width: 24, height: Tokens.tile)
                .monarchMinimumHitTarget()
        }
        .menuStyle(.button)
        .buttonStyle(.plain)
        .menuIndicator(.hidden)
        .accessibilityLabel(labels.options?(name(of: item)) ?? Strings.options(name(of: item)))
    }

    // MARK: Details

    @ViewBuilder private func detail(_ item: Item, status: MonarchAiAutomationStepRun?) -> some View {
        MonarchDivider()
        if let status, status.state != .failed, status.detail != nil || status.duration != nil {
            Text([status.detail, status.duration].compactMap { $0 }.joined(separator: " · "))
                .monarchTextStyle(.caption)
                .foregroundStyle(theme.colors.textMuted)
        }
        if isEditable {
            if case .trigger(let trigger) = item {
                picker(labels.trigger ?? Strings.trigger, selection: trigger.type) {
                    ForEach(catalog.triggers) { Text($0.label).tag($0.type) }
                    if block(of: item) == nil { Text(labels.unknown ?? Strings.unknown).tag(trigger.type) }
                } set: {
                    pickTrigger($0)
                }
            }
            ForEach(block(of: item)?.params ?? []) { param in
                field(param, item: item)
            }
            if case .condition(let condition) = item {
                MonarchConditionEditor(
                    conditions: Binding(
                        get: { condition.conditions },
                        set: { next in
                            var updated = condition
                            updated.conditions = next
                            value = value.replacing(.condition(updated))
                        }
                    ),
                    fields: catalog.fields,
                    match: Binding(
                        get: { condition.match },
                        set: { next in
                            var updated = condition
                            updated.match = next
                            value = value.replacing(.condition(updated))
                        }
                    )
                )
            }
        } else if let block = block(of: item) {
            let values = params(of: item)
            let set = block.params.filter { !$0.text(of: values[$0.id]).isEmpty }
            if set.isEmpty, let note = block.detail {
                Text(note).monarchTextStyle(.caption).foregroundStyle(theme.colors.textMuted)
            }
            ForEach(set) { param in
                VStack(alignment: .leading, spacing: 0) {
                    Text(param.label).monarchTextStyle(.caption).foregroundStyle(theme.colors.textMuted)
                    Text(param.text(of: values[param.id]))
                        .monarchTextStyle(.body)
                        .foregroundStyle(theme.colors.textDefault)
                }
                .accessibilityElement(children: .combine)
            }
        }
    }

    private func picker<Options: View>(
        _ title: String,
        selection: String,
        @ViewBuilder options: () -> Options,
        set: @escaping @MainActor (String) -> Void
    ) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            Text(title).monarchTextStyle(.label).foregroundStyle(theme.colors.textDefault)
                .accessibilityHidden(true)
            Picker(title, selection: Binding(get: { selection }, set: { set($0) })) {
                options()
            }
            .pickerStyle(.menu)
            .frame(minHeight: 44)
        }
    }

    @ViewBuilder private func field(_ param: MonarchAiAutomationParam, item: Item) -> some View {
        let current = params(of: item)[param.id]
        if let options = param.options {
            picker(param.label, selection: current?.stored ?? "") {
                Text(labels.choose ?? Strings.choose).tag("")
                ForEach(options) { Text($0.label).tag($0.value) }
            } set: {
                setParam(param.id, $0.isEmpty ? nil : .text($0), of: item)
            }
        } else {
            MonarchTextField(
                param.label,
                text: Binding(
                    get: { current?.stored ?? "" },
                    set: { text in
                        let next: MonarchAiAutomationValue? =
                            text.isEmpty ? nil : param.isNumber ? Double(text).map { .number($0) } : .text(text)
                        setParam(param.id, next, of: item)
                    }
                ),
                prompt: param.placeholder
            )
            #if os(iOS)
                .keyboardType(param.isNumber ? .decimalPad : .default)
            #endif
        }
    }

    // MARK: Around the steps

    private func undoBar(_ removal: Removal) -> some View {
        HStack(spacing: Tokens.spacing) {
            Text(removal.text)
                .monarchTextStyle(.body)
                .foregroundStyle(theme.colors.textDefault)
                .frame(maxWidth: .infinity, alignment: .leading)
            Button(labels.undo ?? Strings.undo) {
                value = removal.before
                self.removal = nil
                focused = removal.id
                post(labels.restored ?? Strings.restored)
            }
            .buttonStyle(.monarch(.ghost, size: .sm))
        }
        .padding(.top, Tokens.spacing)
    }

    private var placeholders: some View {
        VStack(spacing: 0) {
            ForEach(0..<3, id: \.self) { index in
                if index > 0 { rule.frame(width: Tokens.line, height: Tokens.connector) }
                MonarchCard {
                    HStack(spacing: Tokens.spacing) {
                        RoundedRectangle(cornerRadius: theme.radius.md)
                            .fill(theme.colors.bgMuted)
                            .frame(width: Tokens.tile, height: Tokens.tile)
                        VStack(alignment: .leading, spacing: Tokens.tightSpacing) {
                            Capsule().fill(theme.colors.bgMuted).frame(width: 160, height: 12)
                            Capsule().fill(theme.colors.bgMuted).frame(width: 96, height: 10)
                        }
                        Spacer(minLength: 0)
                    }
                }
            }
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(labels.loading ?? Strings.loading)
    }

    @ViewBuilder private func failure(_ message: String) -> some View {
        let text = message.isEmpty ? Strings.failed : message
        if let onRetry {
            MonarchInlineErrorRetry(text, retryLabel: labels.retry ?? Strings.retry, onRetry: onRetry)
        } else {
            MonarchBanner(text, tone: .danger)
        }
    }

    // MARK: Edits

    private func newId() -> String { createId?() ?? Tokens.freshId(value) }

    private func add(_ slot: MonarchAiAutomationSlot, _ block: MonarchAiAutomationBlock?) {
        let id = newId()
        value = value.inserting(Tokens.newStep(id: id, block: block, fields: catalog.fields), at: slot)
        if block?.params.isEmpty != true { selected = id }
        focused = id
    }

    private func pickTrigger(_ type: String) {
        let id = value.trigger?.id ?? newId()
        value.trigger = MonarchAiAutomationTrigger(id: id, type: type)
        if catalog.triggers.first(where: { $0.type == type })?.params.isEmpty == false { selected = id }
        focused = id
    }

    private func setParam(_ key: String, _ next: MonarchAiAutomationValue?, of item: Item) {
        switch item {
        case .trigger(var trigger):
            trigger.params[key] = next
            value.trigger = trigger
        case .action(var action):
            action.params[key] = next
            value = value.replacing(.action(action))
        case .condition:
            break
        }
    }

    private func remove(_ item: Item) {
        let before = value
        let after = value.removing(item.id)
        let title = name(of: item)
        let text = labels.removed?(title) ?? Strings.removed(title)
        removal = Removal(before: before, after: after, text: text, id: item.id)
        if selected == item.id { selected = nil }
        value = after
        post(text)
    }

    private func move(_ id: String, to slot: MonarchAiAutomationSlot) {
        guard let step = value.allSteps.first(where: { $0.id == id }) else { return }
        let next = value.moving(id, to: slot)
        let siblings: Int
        if let parent = slot.parent,
            case .condition(let condition) = next.allSteps.first(where: { $0.id == parent })
        {
            siblings = (slot.branch == .then ? condition.then : condition.otherwise).count
        } else {
            siblings = next.steps.count
        }
        value = next
        focused = id
        post(Strings.moved(stepName(step), position: slot.index + 1, count: siblings))
    }

    private func announce(
        run: [String: MonarchAiAutomationStepRun],
        after before: [String: MonarchAiAutomationStepRun]
    ) {
        let order = (value.trigger.map { [$0.id] } ?? []) + value.allSteps.map(\.id)
        let news = Tokens.runNews(run, after: before, order: order) { id in
            if let trigger = value.trigger, trigger.id == id { return name(of: .trigger(trigger)) }
            return value.allSteps.first { $0.id == id }.map { stepName($0) } ?? id
        } word: {
            labels.state?($0) ?? Strings.state($0)
        }
        if !news.isEmpty { post(news) }
    }

    private func post(_ text: String) {
        AccessibilityNotification.Announcement(text).post()
    }
}

#if DEBUG
    #Preview("MonarchAiFlow") {
        let automation = MonarchAiAutomation(
            trigger: MonarchAiAutomationTrigger(
                id: "start",
                type: "form.submitted",
                params: ["form": .text("visit")]
            ),
            steps: [
                .condition(
                    MonarchAiAutomationCondition(
                        id: "large",
                        match: .all,
                        conditions: [
                            MonarchCondition(
                                id: "guests",
                                field: "guests",
                                operator: .atLeast,
                                value: .number(10)
                            ),
                            MonarchCondition(
                                id: "language",
                                field: "language",
                                operator: .equals,
                                value: .option("pt")
                            ),
                        ],
                        then: [
                            .action(
                                MonarchAiAutomationAction(
                                    id: "guide",
                                    type: "person.assign",
                                    params: ["person": .text("amara")]
                                )
                            )
                        ],
                        otherwise: [
                            .action(
                                MonarchAiAutomationAction(
                                    id: "desk",
                                    type: "message.send",
                                    params: ["channel": .text("front")]
                                )
                            )
                        ]
                    )
                ),
                .action(MonarchAiAutomationAction(id: "note", type: "note.add")),
            ]
        )

        let catalog = MonarchAiAutomationCatalog(
            triggers: [
                MonarchAiAutomationBlock(
                    type: "form.submitted",
                    label: "Form submitted",
                    phrase: "a form is submitted",
                    systemImage: "list.bullet",
                    params: [
                        MonarchAiAutomationParam(
                            id: "form",
                            label: "Form",
                            placeholder: "any form",
                            before: "in",
                            options: [
                                MonarchAiAutomationChoice("visit", label: "Visit request"),
                                MonarchAiAutomationChoice("contact", label: "Contact form"),
                            ],
                            isRequired: false
                        )
                    ]
                )
            ],
            actions: [
                MonarchAiAutomationBlock(
                    type: "message.send",
                    label: "Send a message",
                    phrase: "send a message",
                    systemImage: "tray",
                    params: [
                        MonarchAiAutomationParam(
                            id: "channel",
                            label: "Channel",
                            placeholder: "a channel",
                            before: "to",
                            options: [
                                MonarchAiAutomationChoice("front", label: "Front desk"),
                                MonarchAiAutomationChoice("events", label: "Events team"),
                            ]
                        )
                    ]
                ),
                MonarchAiAutomationBlock(
                    type: "person.assign",
                    label: "Assign a person",
                    phrase: "assign it",
                    systemImage: "person.2",
                    params: [
                        MonarchAiAutomationParam(
                            id: "person",
                            label: "Person",
                            placeholder: "someone",
                            before: "to",
                            options: [
                                MonarchAiAutomationChoice("amara", label: "Amara Okafor"),
                                MonarchAiAutomationChoice("jonas", label: "Jonas Weber"),
                            ]
                        )
                    ]
                ),
                MonarchAiAutomationBlock(
                    type: "note.add",
                    label: "Add a note",
                    phrase: "add a note",
                    systemImage: "pencil"
                ),
            ],
            fields: [
                MonarchConditionField(id: "guests", label: "Guests", kind: .number),
                MonarchConditionField(
                    id: "language",
                    label: "Language",
                    kind: .select([
                        MonarchComboboxOption(id: "en", label: "English"),
                        MonarchComboboxOption(id: "pt", label: "Portuguese"),
                    ])
                ),
            ]
        )
        MonarchPreviewMatrix {
            MonarchAiFlow(.constant(automation), catalog: catalog)
        }
    }
#endif
