package dev.monarchui.components.intelligence.aistreamingtext

import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.runtime.withFrameMillis
import dev.monarchui.theme.MonarchTheme
import kotlinx.coroutines.flow.first
import kotlin.math.ceil

/** The pure logic of the smooth reveal of streamed text. */
internal object MonarchAiStreamingTextSmoothing {
    /** The least characters a second the reveal shows, by default. */
    const val DEFAULT_RATE: Int = 60

    private const val CATCH_UP_SECONDS = 0.5
    private const val MILLIS_PER_SECOND = 1000.0

    /**
     * How many more characters to show after [elapsedMillis]: at least [rate] characters a second, and faster when
     * far [behind], so the reveal catches up with a burst in about half a second. Always at least one.
     */
    fun step(behind: Int, elapsedMillis: Long, rate: Int): Int {
        if (behind <= 0) return 0
        val perSecond = maxOf(rate.toDouble(), behind / CATCH_UP_SECONDS)
        val characters = ceil(perSecond * maxOf(elapsedMillis, 0L) / MILLIS_PER_SECOND).toInt()
        return characters.coerceIn(1, behind)
    }

    /** The first [length] characters of [text], never cutting a surrogate pair in two. */
    fun cut(text: String, length: Int): String {
        if (length >= text.length) return text
        val end = if (length > 0 && Character.isHighSurrogate(text[length - 1])) length - 1 else length
        return text.substring(0, maxOf(0, end))
    }
}

/**
 * The part of [text] that is drawn while a smooth reveal evens out bursty chunks into a steady flow. Only what is
 * drawn changes: the text itself, and what is announced, stay whole. The reveal is instant when the person has
 * removed animations, and for text that was never streaming here, such as history.
 */
@Composable
internal fun rememberSmoothText(text: String, streaming: Boolean, rate: Int): String {
    val smoothing = MonarchAiStreamingTextSmoothing
    var shown by remember { mutableIntStateOf(if (streaming) 0 else text.length) }
    val target by rememberUpdatedState(text.length)
    val reduced = MonarchTheme.motion.reducedMotion
    LaunchedEffect(reduced) {
        if (reduced) return@LaunchedEffect
        while (true) {
            // Nothing to reveal: wait for more text without asking for frames.
            snapshotFlow { target }.first { it != shown }
            var last = withFrameMillis { it }
            while (shown < target) {
                val now = withFrameMillis { it }
                shown += smoothing.step(target - shown, now - last, rate)
                last = now
            }
            // A shorter text, for example another answer: nothing to animate.
            if (shown > target) shown = target
        }
    }
    return if (reduced) text else smoothing.cut(text, shown)
}
