/// Built-in strings of the question card, from the `MonarchAiQuestion` strings table.
enum MonarchAiQuestionStrings {
    private static let table = "MonarchAiQuestion"

    private static func string(_ key: String) -> String {
        MonarchStrings.string("monarch.aiQuestion.\(key)", table: table)
    }

    static var eyebrow: String { string("eyebrow") }
    static var title: String { string("title") }
    static var back: String { string("back") }
    static var next: String { string("next") }
    static var skip: String { string("skip") }
    static var other: String { string("other") }
    static var answer: String { string("answer") }
    static var requiredChoice: String { string("requiredChoice") }
    static var requiredText: String { string("requiredText") }
    static var answered: String { string("answered") }
    static var skipped: String { string("skipped") }
    static var cancelled: String { string("cancelled") }
    static var waiting: String { string("waiting") }

    /// The button that sends the answers: one question or several.
    static func submit(_ count: Int) -> String { string(count == 1 ? "submit.one" : "submit.other") }

    /// The visible position: "1 of 3".
    static func position(_ index: Int, of count: Int) -> String {
        MonarchStrings.string("monarch.aiQuestion.position", table: table, index, count)
    }

    /// Read before the question when there are several: "Question 2 of 3".
    static func questionOf(_ index: Int, of count: Int) -> String {
        MonarchStrings.string("monarch.aiQuestion.questionOf", table: table, index, count)
    }

    /// The question as VoiceOver reads it when there are several: "Question 2 of 3: prompt".
    static func spokenPrompt(_ position: String, _ prompt: String) -> String {
        MonarchStrings.string("monarch.aiQuestion.spokenPrompt", table: table, position, prompt)
    }

    /// Announced when the card appears.
    static func announce(_ question: String) -> String {
        MonarchStrings.string("monarch.aiQuestion.announce", table: table, question)
    }
}
