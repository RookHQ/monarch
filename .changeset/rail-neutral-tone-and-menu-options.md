---
'@rookcom/monarch-react': patch
---

Four optional props, all off by default so nothing changes for existing apps. `RookRail` gets `tone="surface"`, a neutral panel on the surface and border tokens where the accent marks only the current page and badges. `AccountMenu` gets `showEmail` (name and email in the trigger) and `confirmSignOut` (asks "Sign out?" first; the dialog text is translatable). `WorkspaceSwitcher` options get `detail`, a plan or role line shown instead of `@handle`. `SidebarNav` gets `activeStyle="quiet"` (neutral current-page block, accent bar kept) and `collapseButton="icon"` (a compact icon button with a tooltip). Web only for now: on Android and iOS the rail and sidebar are not used, and the account and workspace menus keep their current options.
