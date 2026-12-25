package dev.monarchui.sample.sections.intelligence

import androidx.compose.runtime.Composable
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.components.intelligence.aiconfidencemeter.MonarchAiConfidenceLevel
import dev.monarchui.components.intelligence.airecommendation.MonarchAiRecommendation
import dev.monarchui.components.intelligence.airecommendation.MonarchAiRecommendationOption
import dev.monarchui.sample.CataloguePage

/** The catalogue page of AiRecommendation. */
object MonarchAiRecommendationSection : CataloguePage {
    override val title = "AiRecommendation"

    @OptIn(ExperimentalMonarchApi::class)
    @Composable
    override fun Content() {
        MonarchAiRecommendation(
            title = "Book Harbour Hall for 12 May?",
            onAccept = {},
            reason = "Harbour Hall seats 80, is step-free and is free all day. It costs $420, within your budget.",
            confidence = MonarchAiConfidenceLevel.High,
            confidenceReason = "fits all 64 replies",
            option = MonarchAiRecommendationOption("harbour", "Harbour Hall", "Seats 80, step-free, 12 May"),
            alternatives = listOf(
                MonarchAiRecommendationOption("loft", "The Loft", "Seats 45, closer to the station, 12 May"),
                MonarchAiRecommendationOption("garden", "Garden Room", "Seats 100, outdoors, 14 May"),
            ),
            onDismiss = {},
        )
    }
}
