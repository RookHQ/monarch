/// Replacements for the built-in strings of ``MonarchAiAutomationSentence``.
///
/// Every property is `nil` by default, which keeps the built-in string.
@_spi(Experimental) public struct MonarchAiAutomationSentenceLabels: Sendable {
    /// The title of the card. Built in: "New automation".
    public var title: String?
    /// Built in: "When".
    public var when: String?
    /// Built in: "if".
    public var ifWord: String?
    /// Built in: "then".
    public var next: String?
    /// Built in: "otherwise".
    public var otherwise: String?
    /// Built in: "either way,".
    public var either: String?
    /// The placeholder while nothing is written. Built in: "When this happens, do that…".
    public var start: String?
    /// Built in: "Test".
    public var test: String?
    /// Built in: "Testing…".
    public var testing: String?
    /// Built in: "Stop".
    public var stop: String?
    /// Built in: "Turn on".
    public var turnOn: String?
    /// Built in: "Turn off".
    public var turnOff: String?
    /// Built in: "On".
    public var on: String?
    /// Built in: "The test worked."
    public var passed: String?
    /// Built in: "The test did not work."
    public var failed: String?
    /// Built in: "That didn’t work. Try again."
    public var notSaved: String?

    /// Replacements for built-in strings. Pass only the ones to replace.
    public init(
        title: String? = nil,
        when: String? = nil,
        ifWord: String? = nil,
        next: String? = nil,
        otherwise: String? = nil,
        either: String? = nil,
        start: String? = nil,
        test: String? = nil,
        testing: String? = nil,
        stop: String? = nil,
        turnOn: String? = nil,
        turnOff: String? = nil,
        on: String? = nil,
        passed: String? = nil,
        failed: String? = nil,
        notSaved: String? = nil
    ) {
        self.title = title
        self.when = when
        self.ifWord = ifWord
        self.next = next
        self.otherwise = otherwise
        self.either = either
        self.start = start
        self.test = test
        self.testing = testing
        self.stop = stop
        self.turnOn = turnOn
        self.turnOff = turnOff
        self.on = on
        self.passed = passed
        self.failed = failed
        self.notSaved = notSaved
    }
}

/// How a test of an automation went.
@_spi(Experimental) public struct MonarchAiAutomationTestResult: Hashable, Sendable {
    /// Whether it worked.
    public var isSuccess: Bool
    /// One line about it. "The test worked." or "The test did not work." by default.
    public var message: String?
    /// How each step went, by step id.
    public var steps: [String: MonarchAiAutomationStepRun]

    /// A result.
    public init(isSuccess: Bool, message: String? = nil, steps: [String: MonarchAiAutomationStepRun] = [:]) {
        self.isSuccess = isSuccess
        self.message = message
        self.steps = steps
    }
}
