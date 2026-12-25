---
'@rookcom/monarch-react': patch
---

`AiMessageView` draws its parts with the full components by default: a tool call is an `AiToolCall` (plain-words name, state, duration, input and output on expand), reasoning an `AiReasoning`, sources an `AiSourceList`, a citation the `AiCitation` card, and a plan an `AiPlan` with Approve and Reject once `onApprovePlan` or `onRejectPlan` is given. New props: `partsVariant` (`"compact"` keeps the one-line rows), `toolCallProps`, `reasoningProps`, `sourceListProps`, `citationProps`, `onOpenSource`, `onApprovePlan`, `onRejectPlan` and `planProps`. `AiPlanPart` gains optional `id` and `decision`.
