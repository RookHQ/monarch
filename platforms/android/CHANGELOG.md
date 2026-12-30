# Changelog

All notable changes to Monarch for Android are recorded here. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the
project follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html).
Monarch for Android has the version of `@rookcom/monarch-react`, in the
`0.14.x` patch series, and shares it with Monarch for iOS; it is the Maven
version of both artifacts. The rules are in
[native release and maintenance](../../docs/governance/native-release-and-maintenance.md#changelog-standard).

## Unreleased

## 0.14.16 - 2026-12-29

- No changes. The version moves with `@rookcom/monarch-react`.

## 0.14.15 - 2026-12-26

- New (experimental) `MonarchAiSelectionActions`: a text field where a selected passage can be rewritten or
  explained; the result is a suggestion with Accept, Reject and Undo.
- New (experimental) `MonarchAiFlow` and `MonarchAiAutomationSentence`, sharing `MonarchAiAutomation`: an
  automation as a column of steps with two-way conditions, or written as one sentence, with
  `monarchAiAutomationProblems` and `describeMonarchAiAutomation`.
- New (experimental) `MonarchAiTableChanges`: review the rows an assistant wants to add, edit or remove, apply the
  chosen ones and undo.
- New (experimental) `MonarchAiInsightDeck`: insights one at a time with their figures and chart.
- New (experimental) `MonarchAiCredentialSetup`: connect a service with keys that are checked in place and never
  saved or announced.
- New (experimental) `MonarchAiFineTune`: an inspector whose values the person sets directly or by accepting what
  the assistant suggests.
- New (experimental) `MonarchAiRecommendation`: one suggestion with its reason, confidence and alternatives.
- New `MonarchAiPassageList` (part of source preview): the passages an answer came from.
- `MonarchAiThinkingIndicator`: new `Turn` variant; the shimmer is now ink passing through the words. A `when`
  over `MonarchAiThinkingIndicatorVariant` needs the new entry.
- `MonarchAiToolApproval`: `description`, `evidence` and `onAskAgain` ("Ask again" once nobody decided); risk
  is said in words and the outcome replaces "Approval needed". `MonarchAiToolApprovalQueue` names the next two
  requests (`showWaiting`). Signatures gained parameters: recompile.
- `MonarchAiPlan`: titled "Plan" once approved; progress, time, Pause and Stop in one footer line; step fields sit
  on hairlines. `MonarchAiPlanLabels` gained `approvedTitle` and `rejectedTitle`: recompile.
- `MonarchAiAssistantPanel`: conversations as tabs (`tabs`, `activeTab`, `onTabChange`,
  `onNewConversation`). Recompile.
- `MonarchAiCodeBlock`: `previousCode` adds a Code / Changes view. Recompile.
- `MonarchAiAgentAvatar`: `look = MonarchAiAgentAvatarLook.Tiles` gives each agent a pattern of its own. Recompile.
- Lighter sources, tool call chips and background tasks; selected rows of `MonarchDataTable` and `MonarchDataGrid`
  have a neutral fill.

## 0.14.14 - 2026-12-25

- `MonarchSearchBar`: the input is a pill, matching its surface, so its corners are no longer cut off. With results open the surface has card corners.
- `MonarchDateField`: new `latest` sets the last day that can be picked, such as today for a date of birth.
- New `MonarchAiQuestion`: the assistant asks the person (one choice, several, or free text). The conversation gains a
  question part, `answerQuestion` and `skipQuestion`.
- New `MonarchAiActivityTrace` (experimental): reasoning, steps, searches and edits of one answer in a single
  disclosure. `MonarchAiMessage` can show a reply this way.
- New `MonarchAiToolCallGroup` and a one-line chip variant of `MonarchAiToolCall`; `MonarchAiMessage` folds several
  tool calls in a row into a group.
- `MonarchAiToolApproval`: an expiry countdown, timed-out and failed outcomes, a scope choice, and options to hide the
  arguments, the reason and the risk. New `MonarchAiToolApprovalQueue`.
- `MonarchAiPlan` runs in place: run state, step times and detail, a gate per step, pause, resume and stop.
- `MonarchAiStreamingText`: an optional steady reveal of text that arrives in bursts, with an optional fade.
- `MonarchAiErrorMessage` can show the service's own message as the description.
- **Recompile your app:** several AI composables, their label classes and the conversation part classes gained optional
  parameters. Source code is unaffected; a library compiled against an older version must be built again.
- AI components are neutral ink instead of violet: the AI roles come from the regenerated tokens. The one-colour
  accent of a product is unchanged.
- No component has a coloured bar on its edge any more. Selected and current rows use a soft neutral fill (outlined
  in the high contrast themes): `MonarchInboxRow`, `MonarchPageTree`, `MonarchPageOutline`,
  `MonarchTableOfContents`, `MonarchTreeView`, `MonarchAiConversationList`, `MonarchAiClaimSources`,
  `MonarchAiComputerView` and `MonarchAiSubagentTree`. Quotes are muted text on a soft fill:
  `MonarchCommentThread`, `MonarchMessageComposer`, `MonarchAiCitation`, `MonarchAiSourcePreview` and
  `MonarchAiClaimSources`. `MonarchMessageRow`, `MonarchEventChip`, `MonarchTeamCalendar`,
  `MonarchTimesheetDiff`, `MonarchImpersonationBanner`, `MonarchDiffViewer`, `MonarchAiEditProposal`,
  `MonarchAiInsightCallout` and `MonarchAiAgentCard` keep their tint, dot, icon or words.
- Notices and status badges inside AI components sit on neutral surfaces; only the icon, and the words of a badge,
  take the status colour.
- Added text in `MonarchAiInlineDiff`, `MonarchAiEditProposal` and `MonarchDiffViewer` keeps its tint and is no
  longer underlined. Removed text is still struck through.
- `MonarchAiErrorMessage`: a neutral card; the first action is a secondary button, the others are ghost buttons.
- `MonarchAiMessage`: a citation is shown right under the last text before it, also when a tool call or a source
  comes between them.
- `MonarchAiLauncher`: working is a small spinner in the badge corner instead of a ring around the button.
- `MonarchAiToolCall` and `MonarchAiToolCallGroup`: a quiet line without a card; the details open in a bordered box.
- `MonarchAiPromptInput`: rounder corners, more room, and neutral colours while files are dragged over it.
- AI labels, such as `MonarchAiGeneratedBadge` and the origin of a suggestion, have no border.

## 0.14.13 - 2026-12-23

- No changes. The version moves with `@rookcom/monarch-react`.

## 0.14.12 - 2026-12-21

- No changes. The version moves with `@rookcom/monarch-react`.

## 0.14.11 - 2026-12-10


## 0.14.10 - 2026-12-06

### Added

- Charts can paint a series in the product accent: `MonarchChartColor.Accent` (the accent fill where it meets 3:1 on
  every chart background, otherwise the accent strong role; overlapping area fills use the flat `accentSubtle`
  tint, painted under the other fills). `MonarchChartPalette` with `Data` (default, unchanged) and `AccentFirst`,
  as a `palette` parameter on `MonarchAreaChart`, `MonarchLineChart`, `MonarchBarChart`, `MonarchStackedBarChart`,
  `MonarchDonutChart`, `MonarchStackedProportionBar`, `MonarchChartLegend`, `MonarchForceGraph` and
  `MonarchBurndownChart`, and a `color` parameter on `MonarchBarList` and `MonarchFunnelChart`. Same as the web's
  `color="accent"` and `palette="accent-first"`.
- Solid toasts at the top: `MonarchSnackbarHost` gains `appearance` (`MonarchSnackbarAppearance.Standard`, the
  default, or `Solid`: success, info and neutral fill with the accent's solid role and on-solid text, warning and
  danger with the inverse ink, never red), `placement` (`MonarchSnackbarPlacement.Bottom`, the default, or `Top`
  below the status bar, the cutout and `topInset`) and `haptics` (a light tick on show). Solid or top snackbars
  slide in from their edge with a fade (a fade only when animations are removed), are dragged toward their edge to
  dismiss, stay 2.5 s or 5 s with an action (longer for TalkBack) and replace the one on screen.
  `MonarchSnackbarVisuals` and `showMonarchSnackbar` gain `politeness` (`MonarchSnackbarPoliteness.Polite`, or
  `Assertive` for an error that blocks). Same as the web's `appearance="solid"` and `placement="top"`.
- `MonarchTheme.shapes.action`, `.field`, `.surface`, `.overlay` and `.row`, and `MonarchTokens.Shape` with the same
  roles. Use the role, not a radius step.

### Changed

- One corner per role, as on the web and iOS. `MonarchButton`, `MonarchIconButton`, button groups (outer ends),
  `MonarchTag`, `MonarchChip`, attachment and memory chips, pill `MonarchTabs`, `MonarchSearchBar`, method and SLA
  badges and the icon buttons inside fields are pills. Text fields, selects, pickers, OTP boxes, the secret field and
  the rich-text editor take 12dp corners. Cards, popovers, menus, toasts and other containers take 16dp; dialogs,
  bottom sheets and picker dialogs 20dp. `MonarchSegmentedControl` was already a pill.

### Fixed

- Line, area and burndown charts choose their x labels from where each label really sits and how wide it is, so
  dates spaced unevenly and long labels no longer write over each other at the start of a phone-width axis
  ("Nov 2Nov 30").

## 0.14.9 - 2026-12-04

### Changed

- `MonarchSegmentedControl` looks current on Android: a soft pill track with a 3dp inset and a raised pill thumb
  that slides between segments, with the xs shadow and a subtle hairline in light themes and one surface step up in
  dark ones. Segments keep their full-height 48dp targets, equal widths with `fillWidth`, the radio-button
  semantics and the `icon` slot (an icon or a status dot). The API is unchanged; the web keeps its own corners.

### Fixed

- `MonarchMessageComposer` while editing: the "Editing message" context no longer draws an accent stripe and a band
  that the composer's rounded border cut, most visibly with `compact = true`. It is a muted pencil and label on the
  start edge of the text, as on the web. The reply quote draws its rule in the accent border colour as a rounded bar
  inside its band, and in the compact box the band keeps clear of the rounded corners.

## 0.14.8 - 2026-12-02

Released with Monarch for React 0.14.8; Monarch for Android has no code change.

## 0.14.7 - 2026-11-30

### Added

- A `MonarchMessageComposer` overload with `compact` (one line at rest, tools while writing) and `sendIcon` (a round
  send button).
- A `MonarchInboxRow` overload with `leading`, a mark in place of the avatar for rows that are not people.

### Changed

- `MonarchMessageComposer` shows the accent border while focused by touch; the focus ring is for keyboard use.

### Fixed

- `MonarchCallTile` fills the height it is given, so the name bar stays at the bottom edge and off the face.

## 0.14.6 - 2026-11-29

The first release of Monarch for Android, on Maven Central as `dev.monarchui`.
Work done before the version was unified was numbered `0.1.0` and was never
released.

### Changed

- Parity round 9 with the web examples: the glyphs the web draws itself are now the default of the icon
  parameters of the AI, scheduling, collaboration, billing and data components (check, close, plus, retry, bell,
  chevrons, status and claim marks); pass `null` to draw none. An AI choice mark (agent, model, tone, knowledge scope)
  uses the AI accent. `MonarchKanbanBoard` no longer draws a tab strip: the columns sit side by side and the board
  scrolls sideways, with the next column peeking in on a phone. The draft queue shows draft and regenerating in the
  AI tone. A confidence badge, external link and toggle block draw their glyph by default. The burndown chart axis
  writes plain numbers; `formatValue` is for the values.

### Added

- Optional artifact `dev.monarchui:monarch-fonts-poppins` (`MonarchPoppins`,
  `monarchPoppinsTypography()`): the Poppins typeface, SIL Open Font License 1.1,
  with the licence text. The default typeface stays the system font.
- Sample-only module `monarch-sample-icons` (outlined Material Icons, Apache
  License 2.0). It is not published and no library depends on it; the libraries
  bundle no icons.
- The Monarch visual layer, drawn from Compose foundation instead of stock
  Material widgets: the field box (`MonarchFieldSize` small, default and large,
  at 40, 48 and 52 dp), `MonarchDateField`, buttons, checkbox, radio and switch
  rows, segmented control, tabs, chips, badges, cards, banners, progress and
  list rows. Dialogs, sheets, menus, tooltips, pickers and the snackbar host
  stay platform surfaces, themed with Monarch's shape, colour and type. Material
  types are hidden from public signatures.
- `@ExperimentalMonarchApi` on the experimental components. Every inventory
  entry has a `status` (`available` or `experimental`) and a `layer`
  (`components` or `patterns`), checked by `npm run native:status:check`; the
  docs show a Pattern (experimental) badge.
- Primitive options: `MonarchCard` `selected` and `tone`, `MonarchTabs` rich
  tabs, `MonarchListRow.onClickLabel`, `MonarchChip` `secondaryText`,
  `MonarchDialog.startActions`, `MonarchButtonVariant.Inverse` and `Ai`,
  `MonarchIconButton` `tone` and `outlined`, `MonarchPopover.anchorX`.
- Screenshot tests (`verifyScreenshots`, Roborazzi on the JVM) and the docs
  previews (`recordPreviews`), at `previews/<id>.<theme>.png` in light and dark.
  The previews are set in Poppins.
- Dokka HTML of both libraries, published at `/android/api/` on the docs site.
- Release: signed publication to Maven Central through the Central Portal from
  `main` (skipped with a notice without its secrets), with a build provenance
  attestation of the published files.
- `monarch-tokens`: generated token constants (primitives, four themes with
  96 colour roles each, five shadow levels, 21 accents) as a pure Kotlin
  library.
- `monarch-compose`:
  - `MonarchTheme` with scheme, contrast and accent inputs, resolved by
    `resolveMonarchTheme`; system contrast detection; one mapping to the
    Material 3 colour scheme, typography and shapes; dynamic colour as an
    opt-in.
  - Foundations: `MonarchColors`, `MonarchTypography` and `MonarchTextStyle`,
    `MonarchSpacing`, `MonarchShapes`, `MonarchElevation` with
    `Modifier.monarchShadow`, `MonarchMotion`, `MonarchTone`.
  - Accessibility helpers: `Modifier.monarchMinimumTouchTarget`,
    `Modifier.monarchFocusRing`, `isReducedMotionEnabled`,
    `isSystemInHighContrast`.
  - Components: `MonarchText`, `MonarchButton`, `MonarchTextField`,
    `MonarchCheckboxRow`, `MonarchSwitchRow`, `MonarchRadioRow`,
    `MonarchCard`, `MonarchDivider`, `MonarchProgress`, `MonarchIcon`,
    `MonarchBadge`, `MonarchBanner`.
  - `@ExperimentalMonarchApi` opt-in annotation, on the experimental
    components.
- `sample`: catalogue app with a theme and accent switcher, and navigation
  by family: families, the pages of a family, one page per component.
- `inventory/<id>.json`: one documentation file per web component id, with
  the same schema as iOS. `components.json` is generated from them.
- Build: convention plugins, version catalog, unit and Compose UI tests on
  the JVM, public API check, detekt, Android lint, local Maven publication.
- Structure for adding components in parallel
  (`docs/ADDING-COMPONENTS.md`): family packages
  `dev.monarchui.components.<family>.<name>`, per-component strings,
  tests, fixtures, previews, catalogue pages and inventory files; generated
  example sources, fixture registry and catalogue navigation; the tasks
  `componentCheck`, `verifyLocal`, `mergeCheck` and `verifyMonarch`.
- Shared internals for component authors (`dev.monarchui.internal`):
  tone palette, surface modifier, control state, shared shapes, string
  lookup, image with placeholder, labelled control row.
- Dependencies available to components: Material 3 adaptive (`adaptive`,
  `adaptive-layout`, `adaptive-navigation`, `material3-adaptive-navigation-suite`)
  and `activity-compose`.

### Changed

- Shared names with iOS: the condition model is `MonarchCondition`,
  `MonarchConditionField`, `MonarchConditionFieldType`,
  `MonarchConditionOperator`, `MonarchConditionValue`,
  `MonarchConditionProblem` and `MonarchConditionMatch` (the query builder keeps
  `MonarchQueryGroup` and `MonarchQueryCombinator`), and the action editor's
  inputs are `parameters`, not `params`. MONARCH-COMPAT: source that used the
  earlier `MonarchQuery*` and `params` names does not compile; rename them.
- A component parameter that takes a time zone is the IANA identifier as
  `String?` (it was `java.util.TimeZone`); `null` is the device zone. Values
  that are stored or sent keep an IANA `String`. MONARCH-COMPAT: pass
  `zone.id` where a `TimeZone` was passed.
- The field label sits above the box, the focus ring alone shows focus (the
  border keeps its resting colour), disabled controls use opaque quiet colours,
  presented surfaces share one soft elevation, and every button label is
  14 sp. MONARCH-COMPAT: screenshot tests of an app that includes Monarch
  components need new baselines; no semantics, roles or parameters changed
  except where listed here.
- The dark theme's subtle background and default border are now distinct from
  the surface and muted fills (the tokens fix of `@rookcom/monarch-tokens`).
  MONARCH-COMPAT: dark screens show slightly different greys; no action needed.
- `MonarchNumberInput` and `MonarchCurrencyInput` pass every edit that reads
  as a number to `onValueChange` (and `onMinorUnitsChange`) at once, also a
  number outside `minimum`/`maximum`, so a button tapped right after typing
  reads what is on screen; the range message still appears when the field is
  left (C-021, same as iOS). MONARCH-COMPAT: a value out of range can now
  reach the app before the field is left; check the bounds before saving.
