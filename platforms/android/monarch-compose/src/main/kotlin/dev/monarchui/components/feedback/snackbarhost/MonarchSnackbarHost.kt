package dev.monarchui.components.feedback.snackbarhost

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.Orientation
import androidx.compose.foundation.gestures.draggable
import androidx.compose.foundation.gestures.rememberDraggableState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.WindowInsetsSides
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.only
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.SnackbarData
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.inset
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalAccessibilityManager
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import dev.monarchui.R
import dev.monarchui.accessibility.monarchFocusRing
import dev.monarchui.accessibility.monarchMinimumTouchTarget
import dev.monarchui.components.actions.button.MonarchButton
import dev.monarchui.components.actions.button.MonarchButtonSize
import dev.monarchui.components.actions.button.MonarchButtonVariant
import dev.monarchui.components.actions.iconbutton.MonarchIconButton
import dev.monarchui.foundation.MonarchTone
import dev.monarchui.foundation.icon.MonarchIcon
import dev.monarchui.foundation.monarchShadow
import dev.monarchui.internal.MonarchGlyphs
import dev.monarchui.internal.MonarchStrokeGlyph
import dev.monarchui.internal.MonarchStrokeGlyphMark
import dev.monarchui.internal.MonarchSurfaceColors
import dev.monarchui.internal.drawMonarchStrokeGlyph
import dev.monarchui.internal.monarchSurface
import dev.monarchui.theme.MonarchTheme
import dev.monarchui.tokens.MonarchTokens
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

/**
 * The Material 3 `SnackbarHost` with Monarch snackbars, the Android form of
 * a toast.
 *
 * Put it in the `snackbarHost` slot of a `Scaffold`, which places it at the
 * bottom above the navigation bar and the keyboard, and show snackbars with
 * [showMonarchSnackbar]. A snackbar shown with plain `SnackbarVisuals` takes
 * the neutral tone.
 *
 * Monarch draws each snackbar as on the web: up to 384dp wide on the raised
 * background with a subtle hairline, 12dp corners and one soft shadow (none
 * in a dark theme), a status mark in the tone colour at the start (or the
 * snackbar's own icon), the message at 14 in the default text colour, the
 * action as a small ghost button and an optional close button.
 *
 * Material 3 keeps its behavior: one snackbar at a time, the enter and exit
 * fade, a polite live region, a dismiss action for TalkBack, and a longer
 * time on screen when an accessibility service needs it.
 *
 * With [MonarchSnackbarAppearance.Solid] or [MonarchSnackbarPlacement.Top] the
 * host follows the web's modern toast instead: the snackbar slides in from its
 * edge with a fade (a fade only when animations are removed), is swiped toward
 * its edge to dismiss, stays about 2.5 seconds (5 with an action, longer while
 * TalkBack needs it), and a new snackbar replaces the one on screen.
 *
 * @param hostState the state that shows and queues the snackbars.
 * @param modifier the modifier of the host.
 * @param appearance the standard raised panel, or a solid one filled with the accent (ink for warning and danger).
 * @param placement the bottom edge, or the top edge below the status bar, the display cutout and [topInset].
 * @param topInset the height of anything the host must stay below at the top, such as the app bar. Top only.
 * @param haptics whether a light haptic tick plays when a snackbar appears.
 */
@Composable
public fun MonarchSnackbarHost(
    hostState: SnackbarHostState,
    modifier: Modifier = Modifier,
    appearance: MonarchSnackbarAppearance = MonarchSnackbarAppearance.Standard,
    placement: MonarchSnackbarPlacement = MonarchSnackbarPlacement.Bottom,
    topInset: Dp = MonarchTokens.Space.space0.dp,
    haptics: Boolean = false,
) {
    val current = hostState.currentSnackbarData
    val feedback = LocalHapticFeedback.current
    LaunchedEffect(current, haptics) {
        if (haptics && current != null) feedback.performHapticFeedback(HapticFeedbackType.ContextClick)
    }
    if (!MonarchSnackbarHostTokens.isModern(appearance, placement)) {
        SnackbarHost(hostState = hostState, modifier = modifier) { data -> SnackbarFromData(data, appearance) }
        return
    }
    DisposableEffect(hostState) {
        MonarchSnackbarReplacement.register(hostState)
        onDispose { MonarchSnackbarReplacement.unregister(hostState) }
    }
    ModernSnackbarHost(hostState, modifier, appearance, placement, topInset)
}

/** The Monarch snackbar of one Material snackbar. */
@Composable
private fun SnackbarFromData(data: SnackbarData, appearance: MonarchSnackbarAppearance) {
    val visuals = data.visuals as? MonarchSnackbarVisuals
    MonarchSnackbarContent(
        message = data.visuals.message,
        tone = visuals?.tone ?: MonarchTone.Neutral,
        icon = visuals?.icon,
        actionLabel = data.visuals.actionLabel,
        onAction = data::performAction,
        // A solid snackbar always offers its close button, as on the web and iOS.
        onDismiss = if (data.visuals.withDismissAction || appearance == MonarchSnackbarAppearance.Solid) {
            data::dismiss
        } else {
            null
        },
        description = visuals?.description,
        appearance = appearance,
        politeness = visuals?.politeness ?: MonarchSnackbarPoliteness.Polite,
    )
}

/** One snackbar at a time at its edge, with the slide, the swipe and the solid timing. */
@Composable
@Suppress("LongMethod")
private fun ModernSnackbarHost(
    hostState: SnackbarHostState,
    modifier: Modifier,
    appearance: MonarchSnackbarAppearance,
    placement: MonarchSnackbarPlacement,
    topInset: Dp,
) {
    val current = hostState.currentSnackbarData
    val accessibility = LocalAccessibilityManager.current
    LaunchedEffect(current) {
        val data = current ?: return@LaunchedEffect
        val visuals = data.visuals
        val millis = MonarchSnackbarHostTokens.solidDurationMillis(visuals.duration, visuals.actionLabel)
            ?: return@LaunchedEffect
        val wait = accessibility?.calculateRecommendedTimeoutMillis(
            millis,
            containsIcons = true,
            containsText = true,
            containsControls = visuals.actionLabel != null || visuals.withDismissAction,
        ) ?: millis
        delay(wait)
        data.dismiss()
    }
    val top = placement == MonarchSnackbarPlacement.Top
    val motion = MonarchTheme.motion
    val edge = if (top) {
        Modifier
            .windowInsetsPadding(WindowInsets.safeDrawing.only(WindowInsetsSides.Top + WindowInsetsSides.Horizontal))
            .padding(top = topInset)
    } else {
        Modifier
    }
    Box(modifier = modifier.fillMaxWidth().then(edge)) {
        AnimatedContent(
            targetState = current,
            modifier = Modifier.fillMaxWidth(),
            contentAlignment = if (top) Alignment.TopCenter else Alignment.BottomCenter,
            transitionSpec = {
                val duration = motion.base
                val fadeIn = fadeIn(tween(duration, easing = motion.enter))
                val fadeOut = fadeOut(tween(duration, easing = motion.exit))
                if (motion.reducedMotion) {
                    fadeIn togetherWith fadeOut
                } else {
                    val from: (Int) -> Int = { if (top) -it else it }
                    (slideInVertically(tween(duration, easing = motion.emphasized), from) + fadeIn) togetherWith
                        (slideOutVertically(tween(duration, easing = motion.exit), from) + fadeOut)
                }
            },
            label = "snackbar",
        ) { data ->
            if (data != null) {
                SwipeToEdge(top = top, onDismiss = data::dismiss) { SnackbarFromData(data, appearance) }
            } else {
                Box(Modifier.fillMaxWidth())
            }
        }
    }
}

/** Lets the user drag a snackbar toward its edge to dismiss it; a shorter drag springs back. */
@Composable
private fun SwipeToEdge(top: Boolean, onDismiss: () -> Unit, content: @Composable () -> Unit) {
    val offset = remember { Animatable(0f) }
    val scope = rememberCoroutineScope()
    val threshold = with(LocalDensity.current) { MonarchSnackbarHostTokens.SwipeThreshold.toPx() }
    val motion = MonarchTheme.motion
    val dismiss by rememberUpdatedState(onDismiss)
    Box(
        modifier = Modifier
            .graphicsLayer { translationY = offset.value }
            .draggable(
                orientation = Orientation.Vertical,
                state = rememberDraggableState { delta ->
                    // Only toward the edge: up for the top, down for the bottom.
                    val next = offset.value + delta
                    scope.launch { offset.snapTo(if (top) next.coerceAtMost(0f) else next.coerceAtLeast(0f)) }
                },
                onDragStopped = {
                    if (kotlin.math.abs(offset.value) >= threshold) dismiss() else offset.animateTo(0f, motion.spec())
                },
            ),
    ) { content() }
}

/** One Monarch snackbar: the panel, the status mark, the message and the buttons. */
@Composable
@Suppress("LongParameterList")
internal fun MonarchSnackbarContent(
    message: String,
    tone: MonarchTone,
    icon: ImageVector?,
    actionLabel: String?,
    onAction: () -> Unit,
    onDismiss: (() -> Unit)?,
    description: String? = null,
    appearance: MonarchSnackbarAppearance = MonarchSnackbarAppearance.Standard,
    politeness: MonarchSnackbarPoliteness = MonarchSnackbarPoliteness.Polite,
) {
    val tokens = MonarchSnackbarHostTokens
    val solid = appearance == MonarchSnackbarAppearance.Solid
    val colors = tokens.colors(tone, MonarchTheme.colors, MonarchTheme.isHighContrast, appearance)
    val shape = MonarchTheme.shapes.surface
    val shadow = tokens.shadow(MonarchTheme.elevation, MonarchTheme.isDark, appearance)
    Box(
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = tokens.OuterHorizontal, vertical = tokens.OuterVertical),
        contentAlignment = Alignment.Center,
    ) {
        Row(
            modifier = Modifier
                .widthIn(max = tokens.MaxWidth)
                .fillMaxWidth()
                .then(if (shadow != null) Modifier.monarchShadow(shadow, shape) else Modifier)
                .monarchSurface(MonarchSurfaceColors(colors.container, colors.content, colors.border), shape)
                .semantics {
                    // Material's host already reads its snackbars politely; an assertive one says so itself.
                    if (politeness == MonarchSnackbarPoliteness.Assertive) liveRegion = LiveRegionMode.Assertive
                }
                .padding(
                    start = tokens.PaddingStart,
                    end = if (actionLabel != null || onDismiss != null) tokens.PaddingEnd else tokens.PaddingStart,
                    top = tokens.PaddingVertical,
                    bottom = tokens.PaddingVertical,
                ),
            horizontalArrangement = Arrangement.spacedBy(tokens.Gap),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            CompositionLocalProvider(LocalContentColor provides colors.content) {
                SnackbarMark(tone, icon, colors.icon, solid)
                Column(
                    modifier = Modifier
                        .weight(1f)
                        .padding(vertical = tokens.Gap),
                ) {
                    Text(
                        text = message,
                        style = tokens.messageStyle(MonarchTheme.typography, solid),
                        color = colors.content,
                    )
                    if (description != null) {
                        Text(
                            text = description,
                            style = MonarchTheme.typography.caption,
                            color = if (solid) colors.content else MonarchTheme.colors.textMuted,
                        )
                    }
                }
                if (actionLabel != null || onDismiss != null) {
                    // The action and the close sit together at the end with no gap of their own: each keeps
                    // its 48dp target, and the message gets every other dp of the panel.
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        if (actionLabel != null && solid) {
                            SolidAction(actionLabel, onAction, colors.content)
                        } else if (actionLabel != null) {
                            MonarchButton(
                                text = actionLabel,
                                onClick = onAction,
                                variant = MonarchButtonVariant.Ghost,
                                size = MonarchButtonSize.Sm,
                            )
                        }
                        if (onDismiss != null) {
                            MonarchIconButton(
                                label = stringResource(R.string.monarch_snackbarhost_dismiss),
                                onClick = onDismiss,
                                size = MonarchButtonSize.Sm,
                            ) {
                                MonarchStrokeGlyphMark(
                                    MonarchStrokeGlyph.Cross,
                                    if (solid) colors.content else MonarchTheme.colors.textMuted,
                                    Modifier.size(tokens.CloseSize),
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}

/** The action of a solid snackbar: a text button in the panel's own on-colour, so it reads on the accent and on ink. */
@Composable
private fun SolidAction(label: String, onClick: () -> Unit, color: Color) {
    // Not MonarchButton: its variants carry their own colours, and this label must take the panel's on-colour.
    Box(
        modifier = Modifier
            .monarchMinimumTouchTarget()
            .monarchFocusRing(MonarchTheme.shapes.action)
            .clip(MonarchTheme.shapes.action)
            .clickable(role = Role.Button, onClick = onClick)
            .padding(horizontal = MonarchTheme.spacing.space2),
        contentAlignment = Alignment.Center,
    ) {
        Text(
            text = label,
            style = MonarchTheme.typography.label.copy(textDecoration = TextDecoration.Underline),
            color = color,
        )
    }
}

/**
 * The caller's icon, or the drawn status mark of the info, success, warning and danger tones. A solid warning or
 * danger snackbar shows the alert triangle, as the web's and iOS's.
 */
@Composable
private fun SnackbarMark(tone: MonarchTone, icon: ImageVector?, color: Color, solid: Boolean) {
    val tokens = MonarchSnackbarHostTokens
    val alert = solid && (tone == MonarchTone.Warning || tone == MonarchTone.Danger)
    if (icon != null || alert) {
        MonarchIcon(imageVector = icon ?: MonarchGlyphs.Warning, contentDescription = null, tint = color)
        return
    }
    val glyph = when (tone) {
        MonarchTone.Success -> MonarchStrokeGlyph.Check
        MonarchTone.Info, MonarchTone.Warning, MonarchTone.Danger -> MonarchStrokeGlyph.Exclamation
        else -> return
    }
    // Info is the exclamation mark upside down: an "i".
    val turn = if (tone == MonarchTone.Info) HalfTurn else 0f
    Canvas(Modifier.size(tokens.IconSize)) {
        val stroke = size.width * MonarchSnackbarHostTokens.RING_STROKE
        drawCircle(color, radius = size.minDimension / 2 - stroke / 2, style = Stroke(stroke))
        inset(size.width * MonarchSnackbarHostTokens.GLYPH_INSET) {
            rotate(turn) { drawMonarchStrokeGlyph(glyph, color) }
        }
    }
}

private const val HalfTurn = 180f
