package dev.monarchui.components.intelligence.aicredentialsetup

import dev.monarchui.ExperimentalMonarchApi

/** Where connecting the service stands. */
@ExperimentalMonarchApi
public enum class MonarchAiCredentialSetupState { Idle, Verifying, Failed, Connected }
