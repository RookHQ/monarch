---
'@rookcom/monarch-react': patch
---

`AiPlan` runs in place: after approval the same card shows live progress. A run bar says the state in words ("Working", "Waiting for you", "Paused", "Stopped", "Finished") with the position ("Step 2 of 4") and the time so far; each step shows its own elapsed time and detail; a step with `awaitingApproval` shows a gate (`onApproveStep`, `onRejectStep`) and puts the run in a clear "Waiting for you" state; `onPause`, `onResume` and `onStop` add the controls. `AiPlanPart` steps gain `startedAt`, `endedAt`, `detail` and `awaitingApproval`, the part gains `runState`, and a plan sent again with the same `id` replaces the first. New `planRunState` and `AiPlanRunState`; `AiMessageView`'s `planProps` may be a function of the plan part.
