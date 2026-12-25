---
'@rookcom/monarch-react': patch
---

Tool activity grouping. `AiToolCall` gains `variant="chip"` (one line: icon, plain-words summary, state, duration) and `fileEdit` for file edits ("Edited plan.md +12 −3"); `AiFileEditChip` is that chip on its own. New `AiToolCallGroup` folds several calls into one expandable line ("Ran 4 steps", the current step while running, failures counted). `AiMessageView` folds three or more tool calls in a row into a group (`toolGroupMin`, `toolGroupProps`; `0` turns it off).
