---
'@rookcom/monarch-react': patch
'@rookcom/monarch-tokens': patch
---

A calmer look for the AI components. The shared AI colour is a neutral ink instead of violet (`--mn-color-ai-*` keep their names and contrast; `--mn-gradient-ai` is a flat colour in every theme). Errors, warnings and waiting states in AI components are a coloured icon and words on a neutral surface instead of a tinted box, tool calls are quiet lines, and AI labels have no border. No component, AI or not, draws a coloured bar on its edge any more: selection is a soft neutral fill. In `AiMessageView` a citation sits at the end of the text it belongs to, and the avatar has no badge over it. `AiLauncher` shows work in progress as a small spinner in its corner.
