import Foundation

/// The value of one part of a step, such as a channel or a number of days.
@_spi(Experimental) public enum MonarchAiAutomationValue: Hashable, Sendable {
    /// Text, or the value of an option.
    case text(String)
    /// A number.
    case number(Double)

    /// Whether nothing is filled in: blank text or a number that is not one.
    public var isUnset: Bool {
        switch self {
        case .text(let text): text.allSatisfy(\.isWhitespace)
        case .number(let number): number.isNaN
        }
    }

    /// The value as it is stored: whole numbers without a decimal point.
    public var stored: String {
        switch self {
        case .text(let text): text
        case .number(let number):
            number == number.rounded() && abs(number) < 1e15 ? String(Int(number)) : String(number)
        }
    }
}

/// A choice of a part of a step.
@_spi(Experimental) public struct MonarchAiAutomationChoice: Identifiable, Hashable, Sendable {
    /// What is stored.
    public let value: String
    /// What people read.
    public let label: String
    /// The stored value.
    public var id: String { value }

    /// A choice.
    public init(_ value: String, label: String) {
        self.value = value
        self.label = label
    }
}

/// One part of a trigger or action the person fills in.
@_spi(Experimental) public struct MonarchAiAutomationParam: Identifiable, Hashable, Sendable {
    /// The key stored on the step.
    public let id: String
    /// Its name, such as "Channel".
    public let label: String
    /// Words that stand in for it in a sentence until it is set, such as "a channel".
    public let placeholder: String
    /// Words before it in a sentence, such as "to".
    public let before: String?
    /// What can be chosen. Without choices the person types the value.
    public let options: [MonarchAiAutomationChoice]?
    /// Whether the typed value is a number.
    public let isNumber: Bool
    /// False when the step works without it.
    public let isRequired: Bool

    /// A part of a trigger or action.
    public init(
        id: String,
        label: String,
        placeholder: String,
        before: String? = nil,
        options: [MonarchAiAutomationChoice]? = nil,
        isNumber: Bool = false,
        isRequired: Bool = true
    ) {
        self.id = id
        self.label = label
        self.placeholder = placeholder
        self.before = before
        self.options = options
        self.isNumber = isNumber
        self.isRequired = isRequired
    }

    /// The value as people read it: a choice's label, else the value itself. Empty when unset.
    public func text(of value: MonarchAiAutomationValue?) -> String {
        guard let value, !value.isUnset else { return "" }
        return options?.first { $0.value == value.stored }?.label ?? value.stored
    }
}

/// A trigger or an action the app offers.
@_spi(Experimental) public struct MonarchAiAutomationBlock: Identifiable, Hashable, Sendable {
    /// The stable key stored on a step, such as `message.send`.
    public let type: String
    /// Its name on a card or in a menu, such as "Send a message".
    public let label: String
    /// How it reads inside a sentence, such as "send a message". The label by default.
    public let phrase: String?
    /// One line about it, shown when it has nothing to fill in.
    public let detail: String?
    /// The heading it is listed under.
    public let group: String?
    /// Other words people might type for it.
    public let keywords: String?
    /// The name of its SF Symbol.
    public let systemImage: String?
    /// What the person fills in.
    public let params: [MonarchAiAutomationParam]
    /// The type.
    public var id: String { type }

    /// A trigger or an action.
    public init(
        type: String,
        label: String,
        phrase: String? = nil,
        detail: String? = nil,
        group: String? = nil,
        keywords: String? = nil,
        systemImage: String? = nil,
        params: [MonarchAiAutomationParam] = []
    ) {
        self.type = type
        self.label = label
        self.phrase = phrase
        self.detail = detail
        self.group = group
        self.keywords = keywords
        self.systemImage = systemImage
        self.params = params
    }

    /// The required parts that have no value yet.
    public func missing(in values: [String: MonarchAiAutomationValue]) -> [MonarchAiAutomationParam] {
        params.filter { $0.isRequired && (values[$0.id]?.isUnset ?? true) }
    }
}

/// What an automation can be made of.
@_spi(Experimental) public struct MonarchAiAutomationCatalog: Hashable, Sendable {
    /// What can start an automation.
    public let triggers: [MonarchAiAutomationBlock]
    /// What it can do.
    public let actions: [MonarchAiAutomationBlock]
    /// What a condition can test. Without fields, conditions are not offered.
    public let fields: [MonarchConditionField]

    /// A catalog.
    public init(
        triggers: [MonarchAiAutomationBlock],
        actions: [MonarchAiAutomationBlock],
        fields: [MonarchConditionField] = []
    ) {
        self.triggers = triggers
        self.actions = actions
        self.fields = fields
    }
}

/// What starts the automation.
@_spi(Experimental) public struct MonarchAiAutomationTrigger: Identifiable, Hashable, Sendable {
    /// The id of the step.
    public var id: String
    /// The `type` of a trigger in the catalog.
    public var type: String
    /// What is filled in, by part id.
    public var params: [String: MonarchAiAutomationValue]

    /// A trigger.
    public init(id: String, type: String, params: [String: MonarchAiAutomationValue] = [:]) {
        self.id = id
        self.type = type
        self.params = params
    }
}

/// Something the automation does.
@_spi(Experimental) public struct MonarchAiAutomationAction: Identifiable, Hashable, Sendable {
    /// The id of the step.
    public var id: String
    /// The `type` of an action in the catalog.
    public var type: String
    /// What is filled in, by part id.
    public var params: [String: MonarchAiAutomationValue]

    /// An action.
    public init(id: String, type: String, params: [String: MonarchAiAutomationValue] = [:]) {
        self.id = id
        self.type = type
        self.params = params
    }
}

/// A fork: one list of steps when the conditions hold, another when they do not.
@_spi(Experimental) public struct MonarchAiAutomationCondition: Identifiable, Hashable, Sendable {
    /// The id of the step.
    public var id: String
    /// Whether every condition must hold, or at least one.
    public var match: MonarchConditionMatch
    /// What is tested.
    public var conditions: [MonarchCondition]
    /// The steps when the conditions hold.
    public var then: [MonarchAiAutomationStep]
    /// The steps when they do not.
    public var otherwise: [MonarchAiAutomationStep]

    /// A condition.
    public init(
        id: String,
        match: MonarchConditionMatch = .all,
        conditions: [MonarchCondition],
        then: [MonarchAiAutomationStep] = [],
        otherwise: [MonarchAiAutomationStep] = []
    ) {
        self.id = id
        self.match = match
        self.conditions = conditions
        self.then = then
        self.otherwise = otherwise
    }
}

/// An action or a condition.
@_spi(Experimental) public indirect enum MonarchAiAutomationStep: Identifiable, Hashable, Sendable {
    /// Something to do.
    case action(MonarchAiAutomationAction)
    /// A fork.
    case condition(MonarchAiAutomationCondition)

    /// The id of the step.
    public var id: String {
        switch self {
        case .action(let action): action.id
        case .condition(let condition): condition.id
        }
    }
}

/// A branch of a condition.
@_spi(Experimental) public enum MonarchAiAutomationBranch: String, Hashable, Sendable, CaseIterable {
    /// Taken when the conditions hold.
    case then
    /// Taken when they do not.
    case otherwise
}

/// A place a step can go: the main list (no `parent`) or one branch of a condition.
@_spi(Experimental) public struct MonarchAiAutomationSlot: Hashable, Sendable {
    /// The id of the condition, or `nil` for the main list.
    public var parent: String?
    /// The branch of that condition.
    public var branch: MonarchAiAutomationBranch
    /// The position in the list.
    public var index: Int

    /// A place.
    public init(parent: String? = nil, branch: MonarchAiAutomationBranch = .then, index: Int) {
        self.parent = parent
        self.branch = branch
        self.index = index
    }
}

/// Something still missing from an automation.
@_spi(Experimental) public struct MonarchAiAutomationProblem: Hashable, Sendable {
    /// What is wrong.
    public enum Kind: String, Hashable, Sendable {
        /// Nothing starts it.
        case trigger
        /// It does nothing.
        case steps
        /// A step whose type the catalog no longer has.
        case unknown
        /// A part of a step is not filled in.
        case param
        /// A condition tests nothing, or one of its tests is incomplete.
        case condition
    }

    /// What is wrong.
    public let kind: Kind
    /// The step it is about.
    public let stepId: String?
    /// The part it is about.
    public let paramId: String?

    /// A problem.
    public init(_ kind: Kind, stepId: String? = nil, paramId: String? = nil) {
        self.kind = kind
        self.stepId = stepId
        self.paramId = paramId
    }
}

/// An automation: one trigger, then steps, some of them conditions with two branches.
///
/// ``MonarchAiFlow`` draws it and `MonarchAiAutomationSentence` writes it as a sentence; both read and change the
/// same value, so an app stores one thing.
@_spi(Experimental) public struct MonarchAiAutomation: Hashable, Sendable {
    /// What starts it.
    public var trigger: MonarchAiAutomationTrigger?
    /// What it does, in order. Steps after a condition run whichever branch was taken.
    public var steps: [MonarchAiAutomationStep]
    /// Whether it is turned on.
    public var isEnabled: Bool

    /// An automation.
    public init(
        trigger: MonarchAiAutomationTrigger? = nil,
        steps: [MonarchAiAutomationStep] = [],
        isEnabled: Bool = false
    ) {
        self.trigger = trigger
        self.steps = steps
        self.isEnabled = isEnabled
    }

    /// Every step in reading order, with the ones inside conditions.
    public var allSteps: [MonarchAiAutomationStep] { Self.flatten(steps) }

    /// Every id in use, for making a new one.
    public var allIds: [String] {
        (trigger.map { [$0.id] } ?? [])
            + allSteps.flatMap { step -> [String] in
                if case .condition(let condition) = step { return [condition.id] + condition.conditions.map(\.id) }
                return [step.id]
            }
    }

    private static func flatten(_ steps: [MonarchAiAutomationStep]) -> [MonarchAiAutomationStep] {
        steps.flatMap { step -> [MonarchAiAutomationStep] in
            if case .condition(let condition) = step {
                return [step] + flatten(condition.then) + flatten(condition.otherwise)
            }
            return [step]
        }
    }

    /// Everything that must still be filled in, in reading order. Empty when the automation can run.
    public func problems(catalog: MonarchAiAutomationCatalog) -> [MonarchAiAutomationProblem] {
        var out: [MonarchAiAutomationProblem] = []
        func check(
            _ id: String,
            _ type: String,
            _ params: [String: MonarchAiAutomationValue],
            in blocks: [MonarchAiAutomationBlock]
        ) {
            guard let block = blocks.first(where: { $0.type == type }) else {
                out.append(MonarchAiAutomationProblem(.unknown, stepId: id))
                return
            }
            for param in block.missing(in: params) {
                out.append(MonarchAiAutomationProblem(.param, stepId: id, paramId: param.id))
            }
        }
        func walk(_ list: [MonarchAiAutomationStep]) {
            for step in list {
                switch step {
                case .action(let action):
                    check(action.id, action.type, action.params, in: catalog.actions)
                case .condition(let condition):
                    if condition.conditions.isEmpty
                        || condition.conditions.contains(where: { $0.problem(fields: catalog.fields) != nil })
                    {
                        out.append(MonarchAiAutomationProblem(.condition, stepId: condition.id))
                    }
                    walk(condition.then)
                    walk(condition.otherwise)
                }
            }
        }
        if let trigger {
            check(trigger.id, trigger.type, trigger.params, in: catalog.triggers)
        } else {
            out.append(MonarchAiAutomationProblem(.trigger))
        }
        if !allSteps.contains(where: { if case .action = $0 { true } else { false } }) {
            out.append(MonarchAiAutomationProblem(.steps))
        }
        walk(steps)
        return out
    }

    // MARK: Editing

    /// Rebuilds every list of steps, innermost first.
    private func mapping(
        _ change: (inout [MonarchAiAutomationStep], String?, MonarchAiAutomationBranch) -> Void
    ) -> MonarchAiAutomation {
        func map(_ list: [MonarchAiAutomationStep], _ parent: String?, _ branch: MonarchAiAutomationBranch)
            -> [MonarchAiAutomationStep]
        {
            var next = list.map { step -> MonarchAiAutomationStep in
                guard case .condition(var condition) = step else { return step }
                condition.then = map(condition.then, condition.id, .then)
                condition.otherwise = map(condition.otherwise, condition.id, .otherwise)
                return .condition(condition)
            }
            change(&next, parent, branch)
            return next
        }
        var result = self
        result.steps = map(steps, nil, .then)
        return result
    }

    /// The automation with a step put in a place.
    public func inserting(_ step: MonarchAiAutomationStep, at slot: MonarchAiAutomationSlot) -> MonarchAiAutomation {
        mapping { list, parent, branch in
            if parent == slot.parent, parent == nil || branch == slot.branch {
                list.insert(step, at: min(max(0, slot.index), list.count))
            }
        }
    }

    /// The automation without a step (or without its trigger).
    public func removing(_ id: String) -> MonarchAiAutomation {
        if trigger?.id == id {
            var result = self
            result.trigger = nil
            return result
        }
        return mapping { list, _, _ in list.removeAll { $0.id == id } }
    }

    /// The automation with the step of the same id replaced.
    public func replacing(_ next: MonarchAiAutomationStep) -> MonarchAiAutomation {
        mapping { list, _, _ in
            if let index = list.firstIndex(where: { $0.id == next.id }) { list[index] = next }
        }
    }

    /// Where a step is now.
    public func slot(of id: String) -> MonarchAiAutomationSlot? {
        var found: MonarchAiAutomationSlot?
        _ = mapping { list, parent, branch in
            if let index = list.firstIndex(where: { $0.id == id }) {
                found = MonarchAiAutomationSlot(parent: parent, branch: parent == nil ? .then : branch, index: index)
            }
        }
        return found
    }

    /// Every place a step could move to, in reading order, counted without it. A step never goes inside itself.
    public func slots(for id: String) -> [MonarchAiAutomationSlot] {
        var out: [MonarchAiAutomationSlot] = []
        func walk(_ list: [MonarchAiAutomationStep], _ parent: String?, _ branch: MonarchAiAutomationBranch) {
            for (index, step) in list.enumerated() {
                out.append(MonarchAiAutomationSlot(parent: parent, branch: branch, index: index))
                if case .condition(let condition) = step {
                    walk(condition.then, condition.id, .then)
                    walk(condition.otherwise, condition.id, .otherwise)
                }
            }
            out.append(MonarchAiAutomationSlot(parent: parent, branch: branch, index: list.count))
        }
        walk(removing(id).steps, nil, .then)
        return out
    }

    /// The automation with a step moved to a place from ``slots(for:)``.
    public func moving(_ id: String, to slot: MonarchAiAutomationSlot) -> MonarchAiAutomation {
        guard let step = allSteps.first(where: { $0.id == id }) else { return self }
        return removing(id).inserting(step, at: slot)
    }
}

/// Where a step is in a run.
@_spi(Experimental) public enum MonarchAiAutomationRunState: String, Hashable, Sendable, CaseIterable {
    /// Not reached yet.
    case waiting
    /// Running now.
    case running
    /// Finished.
    case done
    /// It did not work.
    case failed
    /// Not run.
    case skipped
}

/// How one step went.
@_spi(Experimental) public struct MonarchAiAutomationStepRun: Hashable, Sendable {
    /// Where the step is.
    public var state: MonarchAiAutomationRunState
    /// What it did, or why it failed, in plain words.
    public var detail: String?
    /// How long it took, already formatted, such as "1.2 s".
    public var duration: String?

    /// How a step went.
    public init(_ state: MonarchAiAutomationRunState, detail: String? = nil, duration: String? = nil) {
        self.state = state
        self.detail = detail
        self.duration = duration
    }
}

/// One condition in words.
@_spi(Experimental) public struct MonarchAiAutomationTest: Hashable, Sendable {
    /// The field, such as "Guests".
    public let field: String
    /// The comparison, such as "is at least".
    public let comparison: String
    /// The value, such as "10". Empty when the comparison takes none; "…" when it is not chosen yet.
    public let value: String

    /// The three parts in one line.
    public var text: String { [field, comparison, value].filter { !$0.isEmpty }.joined(separator: " ") }
}

/// The words of an automation: the names of comparisons and the joining words.
@_spi(Experimental) public struct MonarchAiAutomationWords: Sendable {
    /// Replaces the name of a comparison, such as "is at least".
    public var comparison: (@Sendable (MonarchConditionOperator) -> String)?
    /// Between conditions that must all hold.
    public var and: String?
    /// Between conditions of which one must hold.
    public var or: String?

    /// Replacements for the built-in words.
    public init(
        comparison: (@Sendable (MonarchConditionOperator) -> String)? = nil,
        and: String? = nil,
        or: String? = nil
    ) {
        self.comparison = comparison
        self.and = and
        self.or = or
    }

    /// Stands in for a value not chosen yet.
    static let anything = "…"

    func joining(_ match: MonarchConditionMatch) -> String {
        match == .all ? and ?? MonarchAiFlowStrings.and : or ?? MonarchAiFlowStrings.or
    }

    /// One condition in words.
    public func test(_ condition: MonarchCondition, fields: [MonarchConditionField]) -> MonarchAiAutomationTest {
        let field = fields.first { $0.id == condition.field }
        var options: [MonarchComboboxOption] = []
        switch field?.kind {
        case .select(let list), .tags(let list): options = list
        default: break
        }
        func name(_ id: String) -> String { options.first { $0.id == id }?.label ?? id }
        var shown = ""
        switch condition.value {
        case .none: break
        case .text(let text): shown = text
        case .number(let number): shown = number.map { MonarchAiAutomationValue.number($0).stored } ?? ""
        case .date(let date): shown = date?.formatted(date: .abbreviated, time: .omitted) ?? ""
        case .boolean: break
        case .option(let id): shown = id.map(name) ?? ""
        case .options(let ids): shown = ids.map(name).joined(separator: ", ")
        }
        return MonarchAiAutomationTest(
            field: field?.label ?? condition.field,
            comparison: comparison?(condition.operator) ?? MonarchAiFlowStrings.comparison(condition.operator),
            value: condition.operator.takesValue ? (shown.isEmpty ? Self.anything : shown) : ""
        )
    }
}

extension MonarchAiAutomation {
    /// The automation as one line of plain words, for a list, a confirmation or a log: "When a form is
    /// submitted, send a message to Sales".
    @_spi(Experimental) public func describe(
        catalog: MonarchAiAutomationCatalog,
        words: MonarchAiAutomationWords = MonarchAiAutomationWords()
    ) -> String {
        func phrase(
            _ type: String,
            _ params: [String: MonarchAiAutomationValue],
            in blocks: [MonarchAiAutomationBlock]
        ) -> String {
            let block = blocks.first { $0.type == type }
            var parts = [block?.phrase ?? block?.label ?? type]
            for param in block?.params ?? [] {
                let value = param.text(of: params[param.id])
                if value.isEmpty && !param.isRequired { continue }
                if let before = param.before, !before.isEmpty { parts.append(before) }
                parts.append(value.isEmpty ? param.placeholder : value)
            }
            return parts.joined(separator: " ")
        }
        func list(_ steps: [MonarchAiAutomationStep]) -> String {
            steps.map { step in
                switch step {
                case .action(let action):
                    return phrase(action.type, action.params, in: catalog.actions)
                case .condition(let condition):
                    let test = condition.conditions.map { words.test($0, fields: catalog.fields).text }
                        .joined(separator: " \(words.joining(condition.match)) ")
                    let yes = list(condition.then)
                    let no =
                        condition.otherwise.isEmpty
                        ? "" : MonarchAiFlowStrings.describeOtherwise(list(condition.otherwise))
                    return MonarchAiFlowStrings.describeIf(
                        test,
                        yes.isEmpty ? MonarchAiFlowStrings.describeNothing : yes
                    ) + no
                }
            }
            .joined(separator: MonarchAiFlowStrings.describeThen)
        }
        let start =
            trigger.map { phrase($0.type, $0.params, in: catalog.triggers) } ?? MonarchAiFlowStrings.describeSomething
        let rest = list(steps)
        return MonarchAiFlowStrings.describeWhen(start, rest.isEmpty ? MonarchAiFlowStrings.describeNothing : rest)
    }
}
