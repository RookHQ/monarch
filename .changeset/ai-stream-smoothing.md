---
'@rookcom/monarch-react': patch
---

`AiStreamingText` can even out bursty chunks: with `smooth`, text that arrives in lumps is revealed at a steady pace that clears what is waiting in about half a second (`smoothRate` sets the slowest pace), and `smoothFade` fades each new block in. Only what is drawn changes: the final text is the same and announcements follow the text as it arrived. It is instant under `prefers-reduced-motion`, on the server and for text that was never streaming. `AiMessageView` passes these through `streamingTextProps`.
