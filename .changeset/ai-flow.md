---
'@rookcom/monarch-react': patch
---

New `AiFlow`: an automation drawn as a flow of a trigger, actions, and conditions with two real branches. It lays itself out, reads as an ordered list, and becomes one column in a narrow space. Steps open in place, and can be added, moved by pointer or keyboard, and removed with undo; a run shows how each step went in words. Also exports the `AiAutomation` value it shares with `AiAutomationSentence`, with `aiAutomationProblems`, `describeAiAutomation` and, for an editor of your own, `aiAutomationModel`.
