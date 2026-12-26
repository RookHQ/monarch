@_spi(Experimental) import MonarchUI
import SwiftUI

struct MonarchAiQuestionSection: CataloguePage {
    static let title = "AI question"

    @Environment(\.monarchTheme) private var theme
    @State private var result = "No answer yet"
    @State private var round = 0

    private static let audience = MonarchAiQuestionItem(
        id: "audience",
        prompt: "Who is the update for?",
        kind: .single,
        options: [
            MonarchAiQuestionOption(id: "team", label: "The whole team"),
            MonarchAiQuestionOption(id: "leads", label: "Team leads only"),
            MonarchAiQuestionOption(id: "client", label: "The client"),
        ]
    )

    private static let topics = MonarchAiQuestionItem(
        id: "topics",
        prompt: "What should it cover?",
        kind: .multiple,
        options: [
            MonarchAiQuestionOption(id: "dates", label: "Dates"),
            MonarchAiQuestionOption(id: "budget", label: "Budget", description: "Spend so far and what is left"),
            MonarchAiQuestionOption(id: "risks", label: "Risks"),
        ],
        allowsOther: true
    )

    private static let tone = MonarchAiQuestionItem(
        id: "tone",
        prompt: "Anything about the tone?",
        kind: .text,
        isRequired: true,
        placeholder: "Short and friendly"
    )

    var body: some View {
        CatalogueCaption("Pick one")
        MonarchAiQuestion(
            MonarchAiQuestionPart(
                id: "one-\(round)",
                title: "Before I draft the update",
                questions: [Self.audience]
            ),
            onSkip: { result = "Skipped" },
            onAnswer: { answers in result = "Chose \(answers.first?.optionIds.first ?? "nothing")" }
        )

        CatalogueCaption("Three questions, one at a time")
        MonarchAiQuestion(
            MonarchAiQuestionPart(id: "three-\(round)", questions: [Self.audience, Self.topics, Self.tone]),
            onAnswer: { answers in result = "\(answers.filter { !$0.isSkipped }.count) of 3 answered" }
        )
        Text(result)
            .monarchTextStyle(.caption)
            .foregroundStyle(theme.colors.textMuted)
        MonarchButton("Ask again", variant: .ghost, size: .sm) { round += 1 }

        CatalogueCaption("Answered")
        MonarchAiQuestion(
            MonarchAiQuestionPart(
                id: "answered",
                questions: [Self.audience, Self.tone],
                state: .answered,
                answers: [
                    MonarchAiQuestionAnswer(questionId: "audience", optionIds: ["leads"]),
                    MonarchAiQuestionAnswer(questionId: "tone", text: "Short and friendly"),
                ]
            ),
            onAnswer: { _ in }
        )

        CatalogueCaption("No longer needed")
        MonarchAiQuestion(
            MonarchAiQuestionPart(id: "cancelled", questions: [Self.audience], state: .cancelled),
            onAnswer: { _ in }
        )
    }
}
