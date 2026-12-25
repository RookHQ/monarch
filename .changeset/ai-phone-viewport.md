---
'@rookcom/monarch-react': patch
---

Phone viewport for the assistant surfaces. `AiAssistantPanel` and `AiChatPage` keep to the safe area (`env(safe-area-inset-*)`), are never taller than the dynamic viewport (`100dvh`) and keep the composer above the on-screen keyboard: the space it covers is read from `visualViewport` and written to `--mn-keyboard-inset` (with `data-keyboard` while it is up). `AiPromptInput` gains `avoidKeyboard` for an input a product pins to the bottom of the screen itself.
