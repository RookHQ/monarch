---
'@rookcom/monarch-react': patch
---

New `AiActivityTrace`: everything the assistant did for one answer in a single disclosure. Typed lines for reasoning, steps, searches (the query and how many sources came back), file edits and other tool calls; closed, it reads the current step while it works and then "Worked for 42s", with failures counted. `aiActivityFromParts` builds the lines from a message's reasoning, tool calls and plan steps (`classifyTool` turns the tools you know into search or edit lines). `AiMessageView` gathers a reply's reasoning and tool calls into one trace with `activityVariant="trace"` (`activityOptions`, `activityTraceProps`).
