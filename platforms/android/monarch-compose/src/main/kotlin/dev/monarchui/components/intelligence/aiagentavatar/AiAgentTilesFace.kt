package dev.monarchui.components.intelligence.aiagentavatar

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.graphics.vector.PathParser
import androidx.compose.ui.platform.LocalDensity
import dev.monarchui.components.identity.avatar.MonarchAvatarShape
import dev.monarchui.components.identity.avatar.MonarchAvatarSize
import dev.monarchui.components.identity.avatar.MonarchAvatarTokens
import dev.monarchui.theme.MonarchColors
import dev.monarchui.theme.MonarchTheme

/** Four flat shapes chosen from the agent's id. While it works they turn one after another. */
@Composable
internal fun AiAgentTilesFace(id: String, size: MonarchAvatarSize, turning: Boolean) {
    val tokens = MonarchAiAgentAvatarTokens
    val colors = MonarchTheme.colors
    val pattern = remember(id) { AiAgentTiles.of(id) }
    val paths = remember { AiAgentTiles.Shapes.map { PathParser().parsePathString(it).toPath() } }
    val tone = tileTone(pattern.tone, colors)
    val ground = lerp(colors.bgSurface, tone, tokens.GROUND_INK)
    val soft = lerp(colors.bgSurface, tone, tokens.SOFT_INK)
    val progress = if (turning) {
        rememberInfiniteTransition(label = "agent tiles").animateFloat(
            initialValue = 0f,
            targetValue = 1f,
            animationSpec = infiniteRepeatable(tween(tokens.TILE_TURN_MILLIS, easing = LinearEasing)),
            label = "agent tiles turn",
        )
    } else {
        null
    }
    val easing = MonarchTheme.motion.standard
    val side = MonarchAvatarTokens.side(size) * LocalDensity.current.fontScale
    Canvas(Modifier.size(side).clip(MonarchAvatarTokens.shape(MonarchAvatarShape.Square, size))) {
        val cell = tokens.CELL
        scale(this.size.width / (cell * 2), pivot = androidx.compose.ui.geometry.Offset.Zero) {
            pattern.cells.forEachIndexed { index, tile ->
                translate(left = (index % 2) * cell, top = (index / 2) * cell) {
                    drawRect(ground, size = androidx.compose.ui.geometry.Size(cell, cell))
                    val turn = progress?.let { tokens.tileDegrees(it.value, index, easing::transform) } ?: 0f
                    val centre = androidx.compose.ui.geometry.Offset(cell / 2, cell / 2)
                    rotate(tile.turn * tokens.QUARTER + turn, pivot = centre) {
                        drawPath(paths[tile.shape], color = if (tile.full) tone else soft)
                    }
                }
            }
        }
    }
}

/** One of six tones, all from theme roles. */
@Suppress("MagicNumber") // The tone numbers of the web pattern.
private fun tileTone(tone: Int, colors: MonarchColors): Color = when (tone) {
    1 -> colors.data1
    2 -> colors.data2
    3 -> colors.data4
    4 -> lerp(colors.successSolid, colors.data1, MonarchAiAgentAvatarTokens.MIX_FOUR)
    5 -> lerp(colors.data4, colors.data2, MonarchAiAgentAvatarTokens.MIX_FIVE)
    else -> colors.textDefault
}
