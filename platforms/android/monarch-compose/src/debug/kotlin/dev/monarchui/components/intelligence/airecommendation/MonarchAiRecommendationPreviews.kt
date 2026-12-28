package dev.monarchui.components.intelligence.airecommendation

import androidx.compose.runtime.Composable
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.components.intelligence.aiconfidencemeter.MonarchAiConfidenceLevel
import dev.monarchui.internal.preview.MonarchPreviews
import dev.monarchui.internal.preview.PreviewFrame

@OptIn(ExperimentalMonarchApi::class)
@MonarchPreviews
@Composable
internal fun MonarchAiRecommendationPreview() {
    PreviewFrame {
        MonarchAiRecommendation(
            title = "Book Harbour Hall for 12 May?",
            onAccept = {},
            reason = "Harbour Hall seats 80, is step-free and is free all day. It costs $420, within your budget.",
            confidence = MonarchAiConfidenceLevel.High,
            confidenceReason = "fits all 64 replies",
            option = MonarchAiRecommendationOption("harbour", "Harbour Hall", "Seats 80, step-free, 12 May"),
            alternatives = listOf(
                MonarchAiRecommendationOption("loft", "The Loft", "Seats 45, closer to the station, 12 May"),
            ),
        )
        MonarchAiRecommendation(
            title = "Book Harbour Hall for 12 May?",
            onAccept = {},
            option = MonarchAiRecommendationOption("harbour", "Harbour Hall"),
            alternatives = listOf(MonarchAiRecommendationOption("loft", "The Loft")),
            decision = MonarchAiRecommendationDecision.Accepted,
            acceptedOption = "loft",
        )
    }
}
