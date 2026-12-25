package dev.monarchui.components.intelligence.aimessage

import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.R
import dev.monarchui.components.actions.button.MonarchButton
import dev.monarchui.components.actions.button.MonarchButtonSize
import dev.monarchui.components.actions.button.MonarchButtonVariant
import dev.monarchui.components.files.attachmentchip.MonarchAttachmentChip
import dev.monarchui.components.intelligence.aiactivitytrace.MonarchAiActivityItem
import dev.monarchui.components.intelligence.aiactivitytrace.MonarchAiActivityTrace
import dev.monarchui.components.intelligence.aiartifactcard.MonarchAiArtifactCard
import dev.monarchui.components.intelligence.aichainofsteps.MonarchAiChainOfSteps
import dev.monarchui.components.intelligence.aicitation.MonarchAiCitation
import dev.monarchui.components.intelligence.aiconversation.MonarchAiArtifactPart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiCitationPart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiEditProposalPart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiErrorPart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiFilePart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiMemoryAction
import dev.monarchui.components.intelligence.aiconversation.MonarchAiMemoryPart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiPart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiPartState
import dev.monarchui.components.intelligence.aiconversation.MonarchAiPlanPart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiQuestionPart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiReasoningPart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiSourcePart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiTextPart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiToolCallPart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiToolCallState
import dev.monarchui.components.intelligence.aiconversation.MonarchAiUiPart
import dev.monarchui.components.intelligence.aieditproposal.MonarchAiEditProposal
import dev.monarchui.components.intelligence.aierrormessage.MonarchAiErrorDetailsPlacement
import dev.monarchui.components.intelligence.aierrormessage.MonarchAiErrorKind
import dev.monarchui.components.intelligence.aierrormessage.MonarchAiErrorMessage
import dev.monarchui.components.intelligence.aigenerativeui.MonarchAiGenerativeUi
import dev.monarchui.components.intelligence.aimemorychip.MonarchAiMemoryChip
import dev.monarchui.components.intelligence.aiplan.MonarchAiPlan
import dev.monarchui.components.intelligence.aiquestion.MonarchAiQuestion
import dev.monarchui.components.intelligence.aireasoning.LocalMonarchAiReasoningQuiet
import dev.monarchui.components.intelligence.aireasoning.MonarchAiReasoning
import dev.monarchui.components.intelligence.aisourcelist.MonarchAiSourceList
import dev.monarchui.components.intelligence.aisourcelist.MonarchAiSourceListItem
import dev.monarchui.components.intelligence.aistreamingtext.MonarchAiStreamingText
import dev.monarchui.components.intelligence.aitoolapproval.MonarchAiToolApproval
import dev.monarchui.components.intelligence.aitoolcall.MonarchAiToolCall
import dev.monarchui.components.intelligence.aitoolcall.MonarchAiToolCallGroup
import dev.monarchui.internal.monarchFormatBytes
import dev.monarchui.internal.monarchString

/** The default rendering of one part of a MonarchAiMessage, with the Monarch component for its type. */
@OptIn(ExperimentalMonarchApi::class)
@Composable
internal fun AiMessagePart(part: MonarchAiPart, index: Int, context: AiMessagePartContext) {
    val labels = context.labels
    when (part) {
        is MonarchAiTextPart -> MonarchAiStreamingText(
            text = part.text,
            streaming = part.state == MonarchAiPartState.Streaming,
            announces = context.announces,
            announceComplete = index == context.lastText && context.replyDone,
            onOpenLink = context.onOpenLink,
            labels = labels.text,
        )
        is MonarchAiReasoningPart -> CompositionLocalProvider(LocalMonarchAiReasoningQuiet provides true) {
            MonarchAiReasoning(part = part, labels = labels.reasoning)
        }
        is MonarchAiToolCallPart -> AiMessageToolCall(part, context)
        is MonarchAiSourcePart -> if (index == context.firstSource) AiMessageSources(context)
        is MonarchAiCitationPart -> AiMessageCitation(part, context)
        is MonarchAiFilePart -> MonarchAttachmentChip(
            name = part.name,
            sizeBytes = part.size,
            sizeText = part.size?.let { monarchFormatBytes(it).replace(" KB", " kB") },
            contentType = part.mediaType,
            onOpen = context.onOpenFile?.let { open -> { open(part) } },
            labels = labels.file,
        )
        is MonarchAiErrorPart -> AiMessageError(part, context)
        is MonarchAiQuestionPart -> AiMessageQuestion(part, context)
        else -> AiMessageWorkPart(part, context)
    }
}

/** Memories, plans, artifacts, generated UI and edit proposals: the parts that show the assistant's work. */
@OptIn(ExperimentalMonarchApi::class)
@Composable
private fun AiMessageWorkPart(part: MonarchAiPart, context: AiMessagePartContext) {
    when (part) {
        is MonarchAiMemoryPart -> {
            // Only a memory the reply just saved can still be changed from the message.
            val saved = part.action == MonarchAiMemoryAction.Write
            MonarchAiMemoryChip(
                memory = part,
                labels = context.labels.memory,
                onEdit = context.onEditMemory.takeIf { saved },
                onForget = context.onForgetMemory.takeIf { saved },
            )
        }
        is MonarchAiPlanPart -> AiMessagePlan(part, context)
        is MonarchAiArtifactPart -> context.onOpenArtifact?.let { open ->
            MonarchAiArtifactCard(part = part, onOpen = open)
        }
        is MonarchAiUiPart -> context.uiRegistry?.let { registry ->
            MonarchAiGenerativeUi(part = part, registry = registry, onAction = context.onUiAction)
        }
        is MonarchAiEditProposalPart -> context.editHunks?.invoke(part)?.let { hunks ->
            MonarchAiEditProposal(part = part, hunks = hunks)
        }
        else -> Unit
    }
}

/** A question the assistant asks: answered through the message's handler, read-only without one. */
@OptIn(ExperimentalMonarchApi::class)
@Composable
private fun AiMessageQuestion(part: MonarchAiQuestionPart, context: AiMessagePartContext) {
    val answer = context.onAnswerQuestion
    MonarchAiQuestion(
        part = part,
        onAnswer = { answers -> answer?.invoke(part.id, answers) },
        onSkip = context.onSkipQuestion?.let { skip -> { skip(part.id) } },
        readOnly = answer == null,
        labels = context.labels.question,
    )
}

/** Everything the reply did, gathered into one line that opens. */
@OptIn(ExperimentalMonarchApi::class)
@Composable
internal fun AiMessageActivity(parts: List<MonarchAiPart>, context: AiMessagePartContext) {
    MonarchAiActivityTrace(
        items = MonarchAiActivityItem.fromParts(parts, context.toolLabels, context.classifyActivityTool),
        announces = context.announces,
        toolLabels = context.toolLabels,
        labels = context.labels.activityTrace,
    )
}

/** Several tool calls in a row, folded into one line that opens. */
@Composable
internal fun AiMessageToolGroup(parts: List<MonarchAiToolCallPart>, context: AiMessagePartContext) {
    MonarchAiToolCallGroup(
        parts = parts,
        toolLabels = context.toolLabels,
        announces = context.announces,
        labels = context.labels.toolGroup,
        toolCallLabels = context.labels.toolCall,
        describeTool = context.describeTool,
        fileEdit = context.toolFileEdit,
    )
}

@Composable
private fun AiMessageSources(context: AiMessagePartContext) {
    MonarchAiSourceList(
        items = context.sources.map { MonarchAiSourceListItem(it) },
        labels = context.labels.sources,
        onOpen = context.onOpenSource?.let { open -> { item -> open(item.source) } },
        plain = true,
    )
}

@OptIn(ExperimentalMonarchApi::class)
@Composable
private fun AiMessageToolCall(part: MonarchAiToolCallPart, context: AiMessagePartContext) {
    val approve = context.onApproveTool
    val deny = context.onDenyTool
    val options = context.toolApproval
    if (part.state == MonarchAiToolCallState.PendingApproval && (approve != null || deny != null)) {
        MonarchAiToolApproval(
            part = part,
            onApprove = { input -> approve?.invoke(part.id, input) },
            onDeny = { reason -> deny?.invoke(part.id, reason) },
            consequence = options.consequence,
            // The names of the tool calls of the message, unless the approval has its own.
            toolLabels = context.toolLabels + options.toolLabels,
            argumentLabels = options.argumentLabels,
            editable = options.editable,
            onAlwaysAllow = context.onAlwaysAllowTool,
            labels = context.labels.toolApproval,
            describeTool = context.describeTool,
            showArguments = options.showArguments,
            allowReason = options.allowReason,
            showRisk = options.showRisk,
            onExpire = context.onExpireTool?.let { expire -> { expire(part.id) } },
            scopes = options.scopes,
            onApproveScope = context.onApproveToolScope?.let { report -> { scope -> report(part.id, scope) } },
            approveShortcut = options.approveShortcut,
        )
    } else if (context.rich) {
        // As the web: the name in plain words, the state as an icon and a word, the duration, the details on expand.
        MonarchAiToolCall(
            part = part,
            toolLabels = context.toolLabels,
            announcesChanges = context.announces,
            labels = context.labels.toolCall,
            describeTool = context.describeTool,
            fileEdit = context.toolFileEdit,
        )
    } else {
        MonarchAiToolCall(
            part = part,
            toolLabels = mapOf(part.name to part.name),
            icon = null,
            stateIcon = null,
            toggleIcon = null,
            labels = context.labels.toolCall,
            compact = true,
        )
    }
}

/**
 * A plan: with a plan handler in the rich variant it is the plan card with Approve and Reject; otherwise its steps
 * are read-only progress.
 */
@OptIn(ExperimentalMonarchApi::class)
@Composable
private fun AiMessagePlan(part: MonarchAiPlanPart, context: AiMessagePartContext) {
    val approve = context.onApprovePlan
    val reject = context.onRejectPlan
    if (context.rich && (approve != null || reject != null)) {
        val controls = context.planControls?.invoke(part)
        MonarchAiPlan(
            part = part,
            decision = MonarchAiMessageTokens.planDecision(part),
            labels = context.labels.planCard,
            onReject = { reject?.invoke(part) },
            onApprove = { steps -> approve?.invoke(steps, part) },
            runState = controls?.runState,
            onPause = controls?.onPause,
            onResume = controls?.onResume,
            onStop = controls?.onStop,
            onApproveStep = controls?.onApproveStep,
            onRejectStep = controls?.onRejectStep,
        )
    } else {
        MonarchAiChainOfSteps(
            steps = part.steps,
            collapsible = false,
            announces = false,
            labels = context.labels.plan,
        )
    }
}

/** A citation whose source the message knows, as a small numbered marker. */
@Composable
internal fun AiMessageCitation(part: MonarchAiCitationPart, context: AiMessagePartContext) {
    val number = context.sourceNumbers[part.sourceId] ?: return
    val source = context.sources.firstOrNull { it.id == part.sourceId } ?: return
    MonarchAiCitation(
        index = number,
        source = source,
        quote = part.quote,
        onOpen = context.onOpenSource,
        labels = context.labels.citation,
        bare = true,
    )
}

/**
 * An error part. It is announced once per error, when it first appears, as on the web: not again when the message
 * comes back into a scrolled list, after a configuration change or when [AiMessagePartContext.announces] turns on
 * later. The "already shown" mark is saved, so it outlives the card leaving the composition.
 */
@Composable
private fun AiMessageError(part: MonarchAiErrorPart, context: AiMessagePartContext) {
    val resume = context.onResume.takeIf { part.resumable }
    val retry = context.onRetry.takeIf { part.retryable }
    val resumeLabel = monarchString(context.labels.resume, R.string.monarch_aimessage_resume)
    var shown by rememberSaveable(part.code, part.message) { mutableStateOf(false) }
    val announce = remember(part.code, part.message) { context.announces && !shown }
    SideEffect { shown = true }
    val options = context.errorMessage?.invoke(part)
    MonarchAiErrorMessage(
        kind = MonarchAiErrorKind.fromCode(part.code),
        title = options?.title,
        message = options?.message,
        details = part.message,
        detailsPlacement = options?.detailsPlacement ?: MonarchAiErrorDetailsPlacement.Disclosure,
        retryAfterMillis = part.retryAfterMs,
        announce = announce,
        labels = context.labels.error,
        onRetry = retry,
        actions = resume?.let { onResume ->
            {
                // Secondary as the card's first action, ghost after Try again.
                MonarchButton(
                    text = resumeLabel,
                    onClick = onResume,
                    variant = if (retry == null) MonarchButtonVariant.Secondary else MonarchButtonVariant.Ghost,
                    size = MonarchButtonSize.Sm,
                )
            }
        },
    )
}
