/// Built-in strings of the flow, from the `MonarchAiFlow` strings table.
enum MonarchAiFlowStrings {
    private static let table = "MonarchAiFlow"

    private static func string(_ key: String) -> String {
        MonarchStrings.string("monarch.aiFlow.\(key)", table: table)
    }

    private static func string(_ key: String, _ argument: String) -> String {
        MonarchStrings.string("monarch.aiFlow.\(key)", table: table, argument)
    }

    static var label: String { string("label") }
    static var kindTrigger: String { string("kind.trigger") }
    static var kindAction: String { string("kind.action") }
    static var kindCondition: String { string("kind.condition") }
    static var chooseTrigger: String { string("chooseTrigger") }
    static var noTrigger: String { string("noTrigger") }
    static var ifWord: String { string("if") }
    static var condition: String { string("condition") }
    static var then: String { string("then") }
    static var otherwise: String { string("otherwise") }
    static var emptyBranch: String { string("emptyBranch") }
    static var noConditions: String { string("noConditions") }
    static func missing(_ names: String) -> String { string("missing", names) }
    static var unknown: String { string("unknown") }
    static var add: String { string("add") }
    static func addAfter(_ step: String) -> String { string("addAfter", step) }
    static func options(_ step: String) -> String { string("options", step) }
    static var moveUp: String { string("moveUp") }
    static var moveDown: String { string("moveDown") }
    static var remove: String { string("remove") }
    static var trigger: String { string("trigger") }
    static var choose: String { string("choose") }
    static func state(_ state: MonarchAiAutomationRunState) -> String { string("state.\(state.rawValue)") }
    static func removed(_ step: String) -> String { string("removed", step) }
    static func moved(_ step: String, position: Int, count: Int) -> String {
        MonarchStrings.string("monarch.aiFlow.moved", table: table, step, position, count)
    }
    static var undo: String { string("undo") }
    static var restored: String { string("restored") }
    static var loading: String { string("loading") }
    static var failed: String { string("failed") }
    static var retry: String { string("retry") }

    static var and: String { string("and") }
    static var or: String { string("or") }
    static func comparison(_ operation: MonarchConditionOperator) -> String { string("is.\(operation.rawValue)") }

    static func describeWhen(_ start: String, _ steps: String) -> String {
        MonarchStrings.string("monarch.aiFlow.describe.when", table: table, start, steps)
    }
    static func describeIf(_ test: String, _ steps: String) -> String {
        MonarchStrings.string("monarch.aiFlow.describe.if", table: table, test, steps)
    }
    static func describeOtherwise(_ steps: String) -> String { string("describe.otherwise", steps) }
    static var describeNothing: String { string("describe.nothing") }
    static var describeSomething: String { string("describe.something") }
    static var describeThen: String { string("describe.then") }
}
