import Foundation
import SwiftUI
import Testing

@_spi(Experimental) @testable import MonarchUI

enum MonarchAiQuestionFixtures: ComponentFixtures {
    static let id = "ai-question"

    static let audience = MonarchAiQuestionItem(
        id: "audience",
        prompt: "Who is the update for?",
        kind: .single,
        options: [
            MonarchAiQuestionOption(id: "team", label: "The whole team"),
            MonarchAiQuestionOption(id: "leads", label: "Team leads only", description: "Six people"),
            MonarchAiQuestionOption(id: "client", label: "The client"),
        ]
    )
    static let topics = MonarchAiQuestionItem(
        id: "topics",
        prompt: "What should it cover?",
        kind: .multiple,
        options: [
            MonarchAiQuestionOption(id: "dates", label: "Dates"),
            MonarchAiQuestionOption(id: "budget", label: "Budget"),
            MonarchAiQuestionOption(id: "risks", label: "Risks"),
        ],
        allowsOther: true
    )
    static let tone = MonarchAiQuestionItem(
        id: "tone",
        prompt: "Anything about the tone?",
        kind: .text,
        isRequired: true,
        placeholder: "Short and friendly"
    )

    static func part(
        _ questions: [MonarchAiQuestionItem],
        state: MonarchAiQuestionState = .pending,
        answers: [MonarchAiQuestionAnswer]? = nil
    ) -> MonarchAiQuestionPart {
        MonarchAiQuestionPart(
            id: "q-\(state.rawValue)-\(questions.count)",
            title: "Before I draft the update",
            questions: questions,
            state: state,
            answers: answers
        )
    }

    static let given = [
        MonarchAiQuestionAnswer(questionId: "audience", optionIds: ["leads"]),
        MonarchAiQuestionAnswer(questionId: "topics", optionIds: ["dates", "risks"], text: "Who signs off"),
        MonarchAiQuestionAnswer(questionId: "tone", isSkipped: true),
    ]

    static let fixtures: [Fixture] = [
        Fixture("pick one") {
            MonarchAiQuestion(part([audience]), onAnswer: { _ in })
        },
        Fixture("pick several with something else, first of three") {
            MonarchAiQuestion(part([topics, audience, tone]), onSkip: {}, onAnswer: { _ in })
        },
        Fixture("a required text question, no eyebrow, own title") {
            MonarchAiQuestion(
                MonarchAiQuestionPart(id: "t", questions: [tone]),
                title: "One thing first",
                labels: MonarchAiQuestionLabels(eyebrow: ""),
                onAnswer: { _ in }
            )
        },
        Fixture("read-only while it waits") {
            MonarchAiQuestion(part([audience, tone]), isReadOnly: true, onAnswer: { _ in })
        },
        Fixture("answered") {
            MonarchAiQuestion(part([audience, topics, tone], state: .answered, answers: given), onAnswer: { _ in })
        },
        Fixture("skipped") {
            MonarchAiQuestion(part([audience], state: .skipped), onAnswer: { _ in })
        },
        Fixture("no longer needed") {
            MonarchAiQuestion(part([audience, tone], state: .cancelled), onAnswer: { _ in })
        },
        Fixture("long question and options, right-to-left text") {
            MonarchAiQuestion(
                MonarchAiQuestionPart(
                    id: "long",
                    questions: [
                        MonarchAiQuestionItem(
                            id: "l",
                            prompt: String(repeating: "A long question that wraps onto several lines. ", count: 3),
                            kind: .single,
                            options: [
                                MonarchAiQuestionOption(
                                    id: "a",
                                    label: String(repeating: "A long option label. ", count: 4),
                                    description: "من هو جمهور هذا التحديث؟"
                                ),
                                MonarchAiQuestionOption(id: "b", label: "الفريق كله"),
                            ]
                        )
                    ]
                ),
                onAnswer: { _ in }
            )
        },
    ]
}

@Suite("MonarchAiQuestion")
struct MonarchAiQuestionTests {
    private typealias Tokens = MonarchAiQuestionTokens
    private typealias F = MonarchAiQuestionFixtures

    @Test("Nothing is chosen for the person: an untouched question is a skipped answer")
    func emptyDraft() {
        for question in [F.audience, F.topics, F.tone] {
            let answer = Tokens.answer(to: question, draft: Tokens.Draft())
            #expect(answer == MonarchAiQuestionAnswer(questionId: question.id, isSkipped: true))
        }
    }

    @Test("A draft becomes an answer: one option, several in listed order, typed text, something else")
    func answers() {
        let one = Tokens.picking("leads", in: Tokens.Draft())
        #expect(
            Tokens.answer(to: F.audience, draft: one)
                == MonarchAiQuestionAnswer(questionId: "audience", optionIds: ["leads"])
        )
        #expect(Tokens.picking("team", in: one).optionIds == ["team"])

        var several = Tokens.toggling("risks", isOn: true, in: Tokens.Draft(), order: F.topics.options)
        several = Tokens.toggling("dates", isOn: true, in: several, order: F.topics.options)
        #expect(several.optionIds == ["dates", "risks"])
        several = Tokens.toggling("risks", isOn: false, in: several, order: F.topics.options)
        #expect(several.optionIds == ["dates"])

        var other = Tokens.choosingOther(true, kind: .multiple, in: several)
        other.text = "  Who signs off  "
        #expect(
            Tokens.answer(to: F.topics, draft: other)
                == MonarchAiQuestionAnswer(questionId: "topics", optionIds: ["dates"], text: "Who signs off")
        )
        // Typed text does not count once "Something else" is left.
        let left = Tokens.choosingOther(false, kind: .multiple, in: other)
        #expect(Tokens.answer(to: F.topics, draft: left).text == nil)
        // For one choice, "Something else" replaces the option.
        #expect(Tokens.choosingOther(true, kind: .single, in: one).optionIds.isEmpty)
        // Only "Something else" with nothing typed is no answer.
        #expect(Tokens.answer(to: F.audience, draft: Tokens.choosingOther(true, kind: .single, in: one)).isSkipped)

        #expect(Tokens.answer(to: F.tone, draft: Tokens.Draft(text: " Friendly ")).text == "Friendly")
        #expect(Tokens.answer(to: F.tone, draft: Tokens.Draft(text: "   ")).isSkipped)
        #expect(Tokens.answer(to: F.audience, draft: Tokens.Draft(optionIds: ["team"], isSkipped: true)).isSkipped)
        let all = Tokens.answers(to: [F.audience, F.tone], drafts: ["audience": one])
        #expect(all.map(\.isSkipped) == [false, true])
    }

    @Test("A required question needs an answer, with the error for its kind")
    func required() {
        let none = MonarchAiQuestionLabels()
        var choice = F.audience
        choice.isRequired = true
        #expect(Tokens.requiredError(choice, draft: Tokens.Draft(), labels: none) == "Choose an option to continue.")
        #expect(Tokens.requiredError(choice, draft: Tokens.picking("team", in: Tokens.Draft()), labels: none) == nil)
        #expect(Tokens.requiredError(F.tone, draft: Tokens.Draft(), labels: none) == "Write an answer to continue.")
        #expect(Tokens.requiredError(F.tone, draft: Tokens.Draft(text: "Short"), labels: none) == nil)
        #expect(Tokens.requiredError(F.audience, draft: Tokens.Draft(), labels: none) == nil)
        let custom = MonarchAiQuestionLabels(requiredChoice: "Bitte wählen", requiredText: "Bitte schreiben")
        #expect(Tokens.requiredError(choice, draft: Tokens.Draft(), labels: custom) == "Bitte wählen")
        #expect(Tokens.requiredError(F.tone, draft: Tokens.Draft(), labels: custom) == "Bitte schreiben")
    }

    @Test("State: open until sent, then what was sent until the part says so")
    func state() {
        let pending = F.part([F.audience])
        #expect(Tokens.isOpen(pending, sent: nil))
        let skipped = Tokens.sent([MonarchAiQuestionAnswer(questionId: "audience", isSkipped: true)])
        #expect(skipped.state == .skipped)
        let answered = Tokens.sent(F.given)
        #expect(answered.state == .answered)
        #expect(!Tokens.isOpen(pending, sent: answered))
        #expect(Tokens.shownState(pending, sent: answered) == .answered)
        #expect(Tokens.shownState(pending, sent: nil) == .pending)
        #expect(Tokens.shownState(F.part([F.audience], state: .cancelled), sent: answered) == .cancelled)
        #expect(Tokens.index(page: 5, count: 3) == 2)
        #expect(Tokens.index(page: -1, count: 3) == 0)
        #expect(Tokens.index(page: 0, count: 0) == 0)
    }

    @Test("Texts: eyebrow, title, position, buttons and outcomes, word for word and overridable")
    func texts() {
        let none = MonarchAiQuestionLabels()
        #expect(Tokens.eyebrow(none) == "The assistant asks")
        #expect(Tokens.eyebrow(MonarchAiQuestionLabels(eyebrow: "")) == nil)
        #expect(
            Tokens.title(nil, part: MonarchAiQuestionPart(id: "x", questions: []), labels: none) == "A question for you"
        )
        #expect(Tokens.title(nil, part: F.part([F.audience]), labels: none) == "Before I draft the update")
        #expect(Tokens.title("Mine", part: F.part([F.audience]), labels: none) == "Mine")
        #expect(Tokens.position(0, count: 3, labels: none) == "1 of 3")
        #expect(Tokens.spokenPrompt("Who?", index: 1, count: 3, labels: none) == "Question 2 of 3: Who?")
        #expect(Tokens.spokenPrompt("Who?", index: 0, count: 1, labels: none) == "Who?")
        #expect(Tokens.primaryTitle(index: 0, count: 3, labels: none) == "Next")
        #expect(Tokens.primaryTitle(index: 2, count: 3, labels: none) == "Send answers")
        #expect(Tokens.primaryTitle(index: 0, count: 1, labels: none) == "Send answer")
        #expect(Tokens.outcomeText(.answered, isOpen: false, labels: none) == "Answered")
        #expect(Tokens.outcomeText(.skipped, isOpen: false, labels: none) == "Skipped")
        #expect(Tokens.outcomeText(.cancelled, isOpen: false, labels: none) == "No longer needed")
        #expect(Tokens.outcomeText(.pending, isOpen: true, labels: none) == "Waiting for an answer")
        #expect(MonarchAiQuestionStrings.back == "Back")
        #expect(MonarchAiQuestionStrings.skip == "Skip")
        #expect(MonarchAiQuestionStrings.other == "Something else")
        #expect(MonarchAiQuestionStrings.answer == "Your answer")
        #expect(Tokens.outcomeSymbol(.answered) == "checkmark")
        #expect(Tokens.outcomeSymbol(.skipped) == "minus")
        #expect(Tokens.questionSymbol == "questionmark.circle")
        let custom = MonarchAiQuestionLabels(
            title: "Frage",
            position: { "\($0)/\($1)" },
            questionOf: { "Frage \($0) von \($1)" },
            next: "Weiter",
            submit: { $0 == 1 ? "Senden" : "Alle senden" },
            answered: "Beantwortet",
            waiting: "Wartet"
        )
        #expect(Tokens.title(nil, part: MonarchAiQuestionPart(id: "x", questions: []), labels: custom) == "Frage")
        #expect(Tokens.position(1, count: 2, labels: custom) == "2/2")
        #expect(Tokens.spokenPrompt("Wer?", index: 0, count: 2, labels: custom) == "Frage 1 von 2: Wer?")
        #expect(Tokens.primaryTitle(index: 0, count: 2, labels: custom) == "Weiter")
        #expect(Tokens.primaryTitle(index: 1, count: 2, labels: custom) == "Alle senden")
        #expect(Tokens.outcomeText(.answered, isOpen: false, labels: custom) == "Beantwortet")
        #expect(Tokens.outcomeText(.pending, isOpen: true, labels: custom) == "Wartet")
    }

    @Test("The record shows the chosen labels and typed text, else skipped, waiting or no longer needed")
    func record() {
        let none = MonarchAiQuestionLabels()
        let part = F.part([F.audience, F.topics, F.tone], state: .answered, answers: F.given)
        func line(_ question: MonarchAiQuestionItem, _ state: MonarchAiQuestionState, isOpen: Bool = false) -> String {
            Tokens.answerLine(question, part: part, answers: F.given, state: state, isOpen: isOpen, labels: none)
        }
        #expect(line(F.audience, .answered) == "Team leads only")
        #expect(line(F.topics, .answered) == "Dates, Risks, Who signs off")
        #expect(line(F.tone, .answered) == "Skipped")
        #expect(line(F.tone, .cancelled) == "No longer needed")
        #expect(line(F.audience, .pending, isOpen: true) == "Waiting for an answer")
        // An option the part does not list shows its id.
        let unknown = [MonarchAiQuestionAnswer(questionId: "audience", optionIds: ["board"])]
        #expect(part.answerText(for: F.audience, in: unknown) == "board")
        #expect(
            part.answerText(F.given)
                == "Who is the update for? Team leads only\nWhat should it cover? Dates, Risks, Who signs off\n"
                + "Anything about the tone? Skipped"
        )
    }

    @Test("The card is announced once, only while it waits")
    func announcement() {
        let none = MonarchAiQuestionLabels()
        #expect(
            Tokens.announcement(F.part([F.audience, F.tone]), labels: none)
                == "The assistant has a question: Who is the update for?"
        )
        #expect(Tokens.announcement(F.part([F.audience], state: .answered), labels: none) == nil)
        #expect(Tokens.announcement(MonarchAiQuestionPart(id: "x", questions: []), labels: none) == nil)
        #expect(
            Tokens.announcement(F.part([F.audience]), labels: MonarchAiQuestionLabels(announce: { "Frage: \($0)" }))
                == "Frage: Who is the update for?"
        )
    }

    @Test("The question part keeps the web JSON shape")
    func json() throws {
        let json =
            #"{"type":"question","id":"q1","title":"T","state":"pending","questions":[{"id":"a","prompt":"P","#
            + #""kind":"multiple","options":[{"id":"o","label":"L","description":"D"}],"allowOther":true,"#
            + #""required":true,"placeholder":"H"},{"id":"b","prompt":"Q","kind":"text"}],"#
            + #""answers":[{"questionId":"a","optionIds":["o"],"text":"x"},{"questionId":"b","skipped":true}]}"#
        let part = try JSONDecoder().decode(MonarchAiPart.self, from: Data(json.utf8))
        guard case .question(let question) = part else {
            Issue.record("not a question")
            return
        }
        #expect(part.type == "question")
        #expect(question.id == "q1")
        #expect(question.questions[0].allowsOther)
        #expect(question.questions[0].isRequired)
        #expect(question.questions[0].options[0].description == "D")
        #expect(!question.questions[1].isRequired)
        #expect(question.questions[1].options.isEmpty)
        #expect(question.answers?[1].isSkipped == true)
        #expect(question.answers?[0].optionIds == ["o"])
        let again = try JSONDecoder().decode(MonarchAiPart.self, from: JSONEncoder().encode(part))
        #expect(again == part)
        let encoded = String(decoding: try JSONEncoder().encode(question.questions[1]), as: UTF8.self)
        #expect(!encoded.contains("required"))
        #expect(!encoded.contains("allowOther"))
        #expect(MonarchAiQuestionState.allCases.map(\.rawValue) == ["pending", "answered", "skipped", "cancelled"])
    }

    @Test("Built-in strings resolve")
    func strings() {
        let all = [
            MonarchAiQuestionStrings.eyebrow, MonarchAiQuestionStrings.title, MonarchAiQuestionStrings.back,
            MonarchAiQuestionStrings.next, MonarchAiQuestionStrings.skip, MonarchAiQuestionStrings.other,
            MonarchAiQuestionStrings.answer, MonarchAiQuestionStrings.requiredChoice,
            MonarchAiQuestionStrings.requiredText, MonarchAiQuestionStrings.answered,
            MonarchAiQuestionStrings.skipped, MonarchAiQuestionStrings.cancelled, MonarchAiQuestionStrings.waiting,
            MonarchAiQuestionStrings.submit(1), MonarchAiQuestionStrings.submit(2),
            MonarchAiQuestionStrings.position(1, of: 2), MonarchAiQuestionStrings.questionOf(1, of: 2),
            MonarchAiQuestionStrings.announce("x"),
        ]
        for string in all {
            #expect(!string.hasPrefix("monarch."))
        }
    }
}
