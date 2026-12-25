---
'@rookcom/monarch-react': patch
---

Calmer cards for agent work. `AiPlan` is titled “Plan” once approved, keeps its progress, time and Pause / Stop in one footer line, and lists editable steps between hairlines instead of boxes. `AiToolApproval` gains `onAskAgain` (an “Ask again” button once a request expired), `description` and `evidence` (why the assistant asks, for example before connecting a service); risk is said in words and the outcome replaces “Approval needed”. `AiToolApprovalQueue` shows the next requests by name behind the current one; `showWaiting={false}` hides them. `AiQuestion` shares the same edge and spacing.
