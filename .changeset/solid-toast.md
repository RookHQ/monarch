---
'@rookcom/monarch-react': patch
---

Toast (feedback): opt-in modern style. `ToastProvider appearance="solid"` fills toasts with the product accent (warnings and errors use the inverse ink surface with an alert icon, never red), shows one at a time, keeps each 2.5s (5s with an action) and announces politely unless a toast asks for `politeness: 'assertive'`; a toast can set its own `appearance`. `placement="top" | "bottom"` shows one centred toast at that edge, clear of the safe area and an app bar (`offset.blockStart`), sliding in from the edge with a fade and swiped back toward it; reduced motion fades only. Defaults are unchanged. Monarch for Android adds `MonarchSnackbarHost(appearance, placement, topInset, haptics)` and `politeness`; Monarch for iOS adds `appearance`, `politeness`, `MonarchToastPlacement` and `monarchToastHost(…, appearance:, topInset:, haptics:)`.
