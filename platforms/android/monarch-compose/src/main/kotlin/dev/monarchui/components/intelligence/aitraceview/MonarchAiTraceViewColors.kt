package dev.monarchui.components.intelligence.aitraceview

import androidx.compose.ui.graphics.Color
import dev.monarchui.theme.MonarchColors

/** The colours of MonarchAiTraceView, by role. Every function is pure. */
internal object MonarchAiTraceViewColors {
    /**
     * The colour of a span's bar: by status when it did not finish well, else by kind, in neutral ink but for the
     * kinds that name a state.
     */
    fun barColor(span: MonarchAiTraceSpan, colors: MonarchColors): Color = when (span.status) {
        MonarchAiTraceSpanStatus.Error -> colors.dangerSolid
        MonarchAiTraceSpanStatus.Cancelled -> colors.textDisabled
        MonarchAiTraceSpanStatus.Running, MonarchAiTraceSpanStatus.Ok -> when (span.kind) {
            MonarchAiTraceSpanKind.Model -> colors.textSubtle
            MonarchAiTraceSpanKind.Tool, MonarchAiTraceSpanKind.Agent -> colors.borderStrong
            MonarchAiTraceSpanKind.Retrieval -> colors.infoSolid
            MonarchAiTraceSpanKind.Guardrail -> colors.warningStrong
            MonarchAiTraceSpanKind.Other -> colors.borderStrong
        }
    }

    /** The colour of the track behind a bar. */
    fun trackColor(colors: MonarchColors): Color = colors.bgMuted

    /** The fill of the row whose details are open. */
    fun selectedColor(colors: MonarchColors): Color = colors.bgMuted

    /** The colour of an error message. */
    fun errorColor(colors: MonarchColors): Color = colors.dangerStrong
}
