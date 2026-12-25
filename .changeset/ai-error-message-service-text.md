---
'@rookcom/monarch-react': patch
---

`AiErrorMessage` takes `detailsPlacement="description"` to show the service's own message as the description instead of under "Technical details" (the default is unchanged). `AiMessageView` passes error card props through `errorMessageProps` (an object, or a function of the error part), so a product can replace the title and description per error kind and add actions.
