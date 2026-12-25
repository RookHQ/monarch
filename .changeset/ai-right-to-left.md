---
'@rookcom/monarch-react': patch
---

Right-to-left in the AI components: `dir="auto"` on every place a person types or model text is shown (`AiPromptInput`, `AiUserMessageEdit`, `AiInlinePrompt`, the edit field of `AiMessageView`, `AiToolCall` summaries and errors, `AiReasoning`, `AiPlan` step fields, `AiStarterPrompts`, the service text of `AiErrorMessage`), with empty fields following the interface. Mirroring in the AI stylesheets now uses `:dir(rtl)` on the element instead of a `[dir='rtl']` ancestor, so it also works inside `dir="auto"`.
