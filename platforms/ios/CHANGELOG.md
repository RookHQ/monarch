# Changelog

Monarch for iOS has the version of `@rookcom/monarch-react`, in the `0.14.x`
patch series, and shares it with Monarch for Android. Each release is a plain
`0.14.N` git tag, which Swift Package Manager reads. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the rules are in
[native release and maintenance](../../docs/governance/native-release-and-maintenance.md#changelog-standard).

## Unreleased

## 0.14.16 - 2026-12-29

### Fixed

- `MonarchBarChart` and `MonarchStackedBarChart`: category labels under columns no longer overlap. When they do not
  all fit at the reader's text size, every n-th is written, always with the first and the last. The table, the
  inspection row and VoiceOver keep every category.

## 0.14.15 - 2026-12-26

### Added

- `MonarchAiFlow` and `MonarchAiAutomationSentence`: an automation drawn as a flow, or written as one sentence. Both
  read and return the same `MonarchAiAutomation` value (experimental).
- `MonarchAiSelectionActions`, `MonarchAiTableChanges`, `MonarchAiFineTune`, `MonarchAiRecommendation`,
  `MonarchAiInsightDeck` and `MonarchAiCredentialSetup` (experimental).
- `MonarchAiPassageList`: the passages an answer was drawn from.
- `MonarchAiAgentAvatar` has `look: .tiles`, a pattern made from the agent’s id.
- `MonarchAiThinkingIndicator` has a `turn` variant.
- `MonarchAiToolApproval`: `description`, `evidence` and `onAskAgain`. `MonarchAiToolApprovalQueue` shows the next
  requests by name (`showsWaiting`).
- `MonarchAiCodeBlock`: `previousCode` with a Code and Changes switch.
- `MonarchAiAssistantPanel`: `conversationTabs`.

### Changed

- The light in the thinking indicator passes through the words in the text colour.
- `MonarchAiToolApproval` says the risk in words, and the outcome replaces "Approval needed".
- `MonarchAiPlan` is titled "Plan" once approved, keeps progress and Pause and Stop in one footer line, and lists
  editable steps between hairlines.
- `MonarchAiToolCall` puts its state under the title when narrow; sources are separated by hairlines; background task
  detail lines up with the title; `MonarchAiQuestion` shares one edge.
- Selected rows in `MonarchDataGrid` use a neutral fill.

### Upgrading

- Recompile: initialisers of `MonarchAiToolApproval`, `MonarchAiToolApprovalQueue`, `MonarchAiCodeBlock` and
  `MonarchAiAgentAvatar` and some labels gained parameters with defaults.
- `MonarchAiThinkingIndicatorVariant` has a new case; an exhaustive `switch` needs it.

## 0.14.14 - 2026-12-25

### Added

- `MonarchAiQuestion`: the assistant asks the person (one choice, several, or free text). The conversation gains a
  question part, `answerQuestion` and `skipQuestion`.
- `MonarchAiActivityTrace`: reasoning, steps, searches and edits of one answer in a single disclosure.
  `MonarchAiMessage` can show a reply this way.
- `MonarchAiToolCallGroup`, `MonarchAiFileEditChip` and a one-line chip variant of `MonarchAiToolCall`.
  `MonarchAiMessage` folds three or more tool calls in a row into a group.
- `MonarchAiToolApproval`: an expiry countdown, timed-out and failed outcomes, a scope choice, and options to hide the
  arguments, the reason and the risk. `MonarchAiToolApprovalQueue` shows several waiting calls one at a time.
- `MonarchAiPlan` runs in place: run state, step times and detail, a gate per step, Pause, Resume and Stop.
- `MonarchAiStreamingText`: an optional steady reveal of text that arrives in bursts, with an optional fade.
- `MonarchAiErrorMessage` can show the service's own message as the description.

### Changed

- The AI components are neutral ink instead of violet, with no gradients. The `ai` colour roles have new values, so apps
  that use them change too.
- No component has a coloured bar on its edge any more. The open conversation in `MonarchInboxRow` and
  `MonarchAiConversationList` and the chosen row in the AI trees and logs have a neutral rounded fill, and the current
  entry in `MonarchPageOutline` and `MonarchTableOfContents` a heavier weight. Toasts, callouts, event chips, message
  rows, approval and draft cards lost their stripe. Quotes in `MonarchCommentThread`, `MonarchMessageComposer`,
  `MonarchAiCitation`, `MonarchAiClaimSources` and `MonarchAiSourcePreview` are muted text on a quiet fill.
- The lines between steps in `MonarchApprovalTimeline`, `MonarchDomainProgress` and `MonarchEscalationPolicyEditor` are
  neutral hairlines.
- Status in AI components is a coloured icon and words on a neutral surface, not a tinted box. AI labels have no border;
  only "Edited after AI" keeps its dashed one.
- `MonarchAiErrorMessage` is a neutral card: the first action is a secondary button and the others are ghost buttons.
- `MonarchAiMessage` shows a citation with the last text before it, even with a tool call or sources between them, and
  draws the agent's picture without the bot badge.
- `MonarchAiToolCall` is a quiet line that opens to its details in a bordered box.
- `MonarchAiEditProposal` separates its changes with a hairline instead of nested cards. Added text in it, in
  `MonarchAiInlineDiff` and in `MonarchDiffViewer` is no longer underlined; removed text is still struck through.
- The running count of `MonarchAiBackgroundTasksButton` is a neutral badge. The tasks in the `MonarchAiBackgroundTasks` card and the
  steps in `MonarchAiPlan` have no box of their own.
- Badges on the chosen row of `MonarchAiModelPicker` and the chosen card of `MonarchAiAgentPicker` stay visible, and
  every model name starts at the same edge.
- A table in `MonarchAiMarkdown` that fits fills the width, so its header reaches the border. New words in a diff no
  longer touch the removed ones. The glyph of `MonarchAiMemoryChip` and the checkboxes of `MonarchAiMemoryPanel` line
  up with their text.

### Fixed

- The spinner turns with an implicit animation, so a transaction that disables animations holds the ring still. It
  turns as before in an app. The snapshot of a loading component no longer depends on where the ring was when it
  was drawn.

## 0.14.13 - 2026-12-23

### Fixed

- `MonarchTheme` and `MonarchColors` hold their token tables in a shared box, so a theme is one pointer wide (it was
  about 7 KB). Views store and capture the theme, so every component body carried that copy: a `MonarchSectionCard`
  body was 56 KB and a short screen of nested components overflowed the main thread's 1 MB stack on an iPhone
  ("Thread stack size exceeded"; the simulator has 8 MB and hid it). The card body is now 4 KB. The look and the way
  you use both types are unchanged. In the API listing, the token properties of `MonarchTheme` and `MonarchColors`
  (`tokens`, `colors`, `elevation`, `motion`, `radius`, `spacing`, `typography`) are now read-only computed properties
  instead of stored `let`s, and both types declare their `==` and `hash(into:)` explicitly.

## 0.14.12 - 2026-12-21

### Fixed

- `MonarchVirtualMessageList` draws the loading state with `MonarchLoadingState` skeleton rows in place of four full
  `MonarchMessageRow`s, and `MonarchMessageRow` builds its row from smaller parts. On iOS 26.1 the first-load
  placeholder overflowed the main thread's stack (a crash when a conversation opened). Looks and behaviour are
  otherwise unchanged.

## 0.14.11 - 2026-12-10

## 0.14.10 - 2026-12-06

### Added

- Charts in the product accent: `MonarchChartColor.accent` and `MonarchChartPalette` (`.data`, `.accentFirst`) with
  a `palette:` parameter on `MonarchAreaChart`, `MonarchLineChart`, `MonarchBarChart`, `MonarchStackedBarChart`,
  `MonarchDonutChart`, `MonarchStackedProportionBar`, `MonarchChartLegend`, `MonarchForceGraph` and
  `MonarchBurndownChart`, and a `color:` parameter on `MonarchBarList` and `MonarchFunnelChart`. The accent is the
  brand fill where it meets 3:1 (4.5:1 in high contrast) on every chart background, otherwise the accent strong
  role, as on the web; overlapping areas in the accent fill with the flat accent subtle tint. Defaults are unchanged.
- Solid toasts at the top: `MonarchToastAppearance` (`.standard`, `.solid`), `MonarchToastPoliteness`, the
  `MonarchToastPlacement` alias of `MonarchToastPosition`, and `appearance:`, `topInset:` and `haptics:` on
  `monarchToastHost`; `appearance:` and `politeness:` on `MonarchToast` and `show`. A solid toast is the accent with
  its on-solid colour (success, info, neutral) or the ink surface with an alert icon (warning, danger), never red.
  Solid toasts and toasts at the top show one at a time, slide from their edge with the emphasised curve (a fade with
  Reduce Motion), stay 2.5 seconds (5 with an action, twice as long while VoiceOver runs) and are announced politely
  unless marked assertive. `haptics: true` plays a light impact when one appears. Defaults are unchanged.
- `theme.radius.action`, `.field`, `.surface`, `.overlay` and `.row`, and `MonarchTokens.Shape` with the same roles.
  Use the role, not a radius step.

### Changed

- One corner per role, as on the web and Android. Buttons, button groups, toggle buttons, tags, attachment and
  starter chips, pill tabs, `MonarchSegmentedControl` (track and thumb), provenance, method and SLA badges are
  pills. Text fields, selects, comboboxes, pickers, OTP boxes, password and colour fields and the rich-text editor
  take 12-point corners. Cards, banners and other containers take 16 points.

### Fixed

- `MonarchAreaChart` and `MonarchLineChart` x labels are chosen by where they sit on the measured plot, as on the
  web, so labels never touch at the start of a phone-width axis, also with uneven dates.

## 0.14.9 - 2026-12-04

### Fixed

- `MonarchMessageComposer` while editing: the "Editing message" context is a muted pencil and label on the start
  edge of the text, with no band or rule, as on the web. The reply quote draws its rule as a rounded bar inside its
  band, so the band's corners no longer cut it.

## 0.14.8 - 2026-12-02

Released with Monarch for React 0.14.8; Monarch for iOS has no code change.

## 0.14.7 - 2026-11-30

Released with Monarch for Android 0.14.7; Monarch for iOS has no code change.

## 0.14.6 - 2026-11-29

The first release of Monarch for iOS, tagged `0.14.6` for Swift Package Manager. Work done before the version was
unified was numbered `0.1.0` and was never released.

### Added

- Thirteen components that were documented as web only now ship on iOS, each with a catalogue page, tests and a
  docs preview: `MonarchLogoCloud`, `MonarchMarketingHero`, `MonarchMarketingSection` (with
  `MonarchMarketingSectionHeader`, `MonarchFeatureGrid`, `MonarchProductFrame`, `MonarchStatStrip`, `MonarchFaq` and
  `MonarchCtaBand`), `MonarchSiteShell` and `MonarchSiteFooter`, `MonarchMegaMenu` (panels as popovers),
  `MonarchPricingSection`, `MonarchRookBar` (Rook-scoped; menus in a full-height sheet), `MonarchSkipLink` (moves
  VoiceOver focus through `AccessibilityFocusState`), `MonarchCareersJobList` (details in a sheet), `MonarchChatDock`
  (a floating launcher that opens the chat in a half-height sheet), `MonarchComparisonSection`,
  `MonarchCookieConsentBanner` (opt-in, opt-out and notice regimes) and `MonarchEmbeddedAppFrame` (loading, ready and
  failed states around the app's own content). Nothing existing changed.

- Parity additions (round 13, lane B), new overloads and modifiers only, nothing existing changed:
  `View.monarchHelperAbove(_:)` shows the helper text of `MonarchFormField` and `MonarchTextField` between the label and the
  control, as the web forms do; `MonarchRadioCardGroup.init(_:selection:options:columns:compactColumns:isRequired:)` keeps
  columns on a compact width and shows the required mark (side by side, an option with an icon is a tile with the icon over
  the text). Behaviour that follows the web example without an API change: `MonarchAiModelPicker` opens a dropdown under its
  trigger (a popover, also on iPhone) instead of a sheet; `MonarchAiConversationList` shows New conversation first and an inline
  "Search" field instead of the navigation search drawer (its built-in search text is now "Search"); `MonarchCodeBlock` keeps
  the file name, Wrap lines and Copy on one row; `MonarchEditableCell` shows only the field while editing (Return saves, Escape
  cancels, Save and Cancel stay as VoiceOver actions); `MonarchDataGrid` and `MonarchDataTable` fit their columns to the width
  of a phone when they can, with smaller text when they must, and scroll with the first column pinned only when they cannot;
  `MonarchDocumentRelations` and `MonarchDuplicatePanel` use compact pills and plain rows; `MonarchDecisionCard` shows
  choices without descriptions as a row of tiles; `MonarchDeviceList` rows are tiles with an icon tile.

- `MonarchPasswordInput.init(_:text:prompt:helper:error:purpose:isRequired:isRevealed:revealLabel:)` shows the required mark; `MonarchMessageComposer.init(_:text:placeholder:showsEmojiButton:showsFormatting:labels:onSend:)` can hide the formatting row. Both are new overloads; nothing existing changed.

- `MonarchAiPromptTemplatePickerLabels.next` and `.pickFirst`: the Continue button and the "Choose a template to continue." hint
  that the picker now shows under its list, as the web does. Existing calls compile.
- Parity additions, all with defaults so existing calls compile: `MonarchButtonSize.xs`; the type roles
  `MonarchTextStyle.bodySmall` and `.bodyExtraSmall`; `MonarchBacklogBucket.badgeTone` and `.actionTitle` with
  `MonarchBacklogPlanner(onBucketAction:)`; `tone` on `MonarchSearchResult` and `MonarchSearchResultItem`;
  `group` and `status` on `MonarchAssigneePerson`; `group` on `MonarchAiContextItem`;
  `MonarchResizablePanels(collapsesFirst:)`; `MonarchProseTable` with `MonarchProseStyle.key` and `.highlight`;
  `MonarchConditionOperator.anyOf` and `.noneOf`, `MonarchConditionValue.options`,
  `MonarchConditionFieldType.tags` and `MonarchConditionField.group`;
  `MonarchAiMemoryPanelLabels.forgetSelected`; `MonarchAiToolApproval(argumentOrder:)`. A `switch` over
  `MonarchButtonSize`, `MonarchTextStyle`, `MonarchConditionOperator`, `MonarchConditionValue` or
  `MonarchConditionFieldType` needs the new cases or a `default`.
- Parity additions (round 6), all with defaults so existing calls compile: `MonarchInstallVerifyLabels.emailDeveloper`, and the
  developer handoff is now a copy button plus an Email them link (the built-in text of `shareInstructions` is "Copy instructions
  for your developer"); `MonarchPendingInvitesListLabels.resend` and `.revoke`, with Copy link, Resend and Revoke as labelled buttons;
  `MonarchSlashMenu(visibleRows:)`; `MonarchLinkedDocsPanel` shows Link doc and Add link as buttons and the space filter as chips.
- `EnvironmentValues.monarchStartsPresented` (default `false`): when `true`, `MonarchCombobox`, `MonarchEntityPicker`, `MonarchSpaceSwitcher` and `MonarchReceiptPreview` start with
  their picker open, so docs previews and snapshots show the open state. It changes nothing for an app that does not set it.
- Optional product `MonarchFontsPoppins` (`MonarchPoppins`,
  `MonarchTypography.poppins`): the Poppins typeface, SIL Open Font License 1.1,
  with the licence text. It registers its font files itself. The default
  typeface stays the system font.
- The Monarch visual layer: `MonarchSelectField` with `MonarchSelectStyle`
  (`.field` and `.compact`), `MonarchSegmentedControl`, `MonarchListRow`, a
  radio style, and field, button and tab styles at the Monarch heights (field
  44 pt at the default size, small 40, large 52; the hit area stays 44 pt). The
  system switch stays, tinted. Sheets, menus and pickers stay the system's.
- Docs previews and sample apps use SF Symbols in the regular weight. The
  library bundles no icon files.
- DocC reference of `MonarchUI`, published at `/ios/api/` on the docs site. It
  covers the stable API; experimental declarations are listed in
  `api/MonarchUI.experimental.txt` and on the component pages.
- Release: a plain `0.14.N` tag, created by the release workflow once the npm
  release of that version exists and the Native workflow has passed; Swift
  Package Manager reads it through the generated root `Package.swift`.
- `ToolbarContent.monarchFlat()` draws a bar item without the iOS 26 glass pill, and `View.monarchSearchable(text:prompt:)` keeps a search field in the navigation bar instead of a floating pill over the rows.

- Swift package `Monarch` with the libraries `MonarchTokens` (generated
  constants, Foundation only) and `MonarchUI` (SwiftUI). iOS 17 and later,
  Swift 6 language mode, no dependencies.
- Theme: `MonarchTheme` in the environment (`\.monarchTheme`), installed by
  `monarchTheme(scheme:contrast:accent:typography:)`. Scheme, contrast and
  accent resolve to one of the four themes by a pure function
  (`MonarchAppearance.resolve`). Increase Contrast selects the high-contrast
  themes. The modifier sets `tint`.
- Foundations: nine type roles (`MonarchTextStyle`, `monarchTextStyle(_:)`)
  that scale with Dynamic Type, spacing, radii, elevation
  (`monarchElevation(_:fill:in:)`), motion (`MonarchMotion`) and `MonarchTone`.
- Accessibility helpers: `monarchMinimumHitTarget()`, `monarchFocusRing(_:in:)`
  and `monarchAnimation(_:easing:value:)`, which honours Reduce Motion.
- Components: `MonarchButtonStyle` and `MonarchButton`, `MonarchTextField`,
  `MonarchCheckboxToggleStyle`, `MonarchCard`, `MonarchDivider`,
  `MonarchProgressViewStyle` (linear), `MonarchIcon`, `MonarchBadge` and
  `MonarchBanner`.
- Documented native adoption, with nothing shipped: `Toggle` (switch),
  `Picker` (single choice), circular `ProgressView`, and navigation, lists,
  sheets, menus and date pickers.
- English strings for the built-in accessibility text, one table per
  component.
- `inventory/<id>.json`, one documentation file per web component id, with a
  JSON Schema. `components.json`, which the documentation site reads, is
  generated from them. Every example is compiled and rendered by the tests.
- Catalogue app in `Sample/`, with navigation by family and one page per
  component.
- Structure for parallel work: components are grouped by family
  (`Components/<Family>/<Name>/`), and the inventory, compiled examples, test
  fixture registry and sample navigation are generated by
  `Scripts/generate.py` from per-component files, so adding a component only
  adds files. See `docs/ADDING-COMPONENTS.md`.
- `Scripts/verify.sh`: inventory validation, lint, host build and tests,
  public API baseline, simulator build and tests, documentation build and the
  sample build; `--component <Name>` for a fast per-component loop and
  `--local` for a working copy. `Scripts/merge-check.sh` regenerates
  everything and updates the API baseline after a merge.
- Experimental API is marked by the compiler: the public declarations of an
  experimental component are `@_spi(Experimental) public` and are visible only
  to a file that writes `@_spi(Experimental) import MonarchUI`. The status of
  each component is the same as on Android (`inventory/<id>.json`, checked by
  `npm run native:status:check`), and every entry has a `layer`
  (`components` or `patterns`).
- Shared model names with Android: `MonarchCondition`, `MonarchConditionField`,
  `MonarchConditionFieldType`, `MonarchConditionOperator`,
  `MonarchConditionValue`, `MonarchConditionProblem` and
  `MonarchConditionMatch` for conditions (`MonarchQueryGroup` and
  `MonarchQueryCombinator` stay for the query builder), and the typed
  `MonarchActionProblem` from `MonarchActionEditor.problems(of:types:)`, with
  `MonarchActionEditor.message(for:in:labels:)` for its text.
- Time zone parameters are `TimeZone?`, where `nil` is the device zone
  (`MonarchTimeOffPanel`); `MonarchIncidentTimeline` defaults to UTC. A time
  zone in a stored or sent model stays an IANA `String`.

### Changed

- Experimental declarations (65 components, 276 declarations) are
  `@_spi(Experimental) public`, so the stable API baseline lists only stable
  API. MONARCH-COMPAT: an app that uses an experimental component adds
  `@_spi(Experimental) import MonarchUI` to the files that use it; stable API is
  unaffected.
- Shared names with Android: the condition model (`MonarchCondition`,
  `MonarchConditionField`, `MonarchConditionFieldType`,
  `MonarchConditionOperator`, `MonarchConditionValue`,
  `MonarchConditionProblem`, `MonarchConditionMatch`) replaces the `MonarchQuery*`
  names for conditions, and `MonarchActionEditor.problems(of:types:)` returns
  typed `MonarchActionProblem` values. MONARCH-COMPAT: source that used the
  earlier names does not compile; rename them.
- Time zone parameters of components are `TimeZone?`, where `nil` is
  `TimeZone.autoupdatingCurrent`; `MonarchIncidentTimeline` defaults to UTC.
  MONARCH-COMPAT: pass a `TimeZone` where an IANA `String` was passed.
- The AI chat surfaces follow the web and Android: context chips sit above
  the thread, the chat page opens on its history list in compact width, and the
  thread panel's bottom bar (typing indicator and composer) shows in every
  state. MONARCH-COMPAT: an app that relied on the earlier order or default
  sees the web's order.
- The field label sits above the box, the focus ring alone shows focus, and
  disabled controls use opaque quiet colours. MONARCH-COMPAT: snapshot tests of
  an app that includes Monarch components need new baselines; roles, labels and
  parameters did not change.
- The dark theme's subtle background and default border are now distinct from
  the surface and muted fills (the tokens fix of `@rookcom/monarch-tokens`).
  MONARCH-COMPAT: dark screens show slightly different greys; no action needed.
- `MonarchAiGhostText`, `MiniMonth`, the import wizard and the share dialog are
  stable (`available`) now.
