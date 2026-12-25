---
'@rookcom/monarch-react': patch
---

`AiToolApproval` can be a plain Yes or No: `showArguments={false}` hides the arguments (and the JSON editor with them), `allowReason={false}` hides "Add a reason" and `showRisk={false}` hides the risk badge. An empty `messages.eyebrow` renders nothing, and the stand-in for an empty argument value is `messages.emptyValue`.
