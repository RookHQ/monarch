package dev.monarchui.components.intelligence.aicredentialsetup

import androidx.compose.runtime.Immutable
import dev.monarchui.ExperimentalMonarchApi

/** Replacements for every built-in string of `MonarchAiCredentialSetup`; `null` keeps the built-in one. */
@ExperimentalMonarchApi
@Immutable
public class MonarchAiCredentialSetupLabels(
    public val title: ((service: String) -> String)? = null,
    public val open: ((service: String) -> String)? = null,
    public val where: ((label: String, place: String) -> String)? = null,
    public val optional: String? = null,
    public val paste: String? = null,
    public val connect: String? = null,
    public val verifying: String? = null,
    public val cancel: String? = null,
    public val moved: ((label: String) -> String)? = null,
    public val valid: String? = null,
    public val invalid: ((label: String, format: String?) -> String)? = null,
    public val missing: ((label: String) -> String)? = null,
    public val recognised: ((labels: List<String>) -> String)? = null,
    public val noneRecognised: String? = null,
    public val failed: ((service: String) -> String)? = null,
    public val connected: String? = null,
    public val saved: String? = null,
    public val replace: String? = null,
    public val disconnect: String? = null,
    public val disconnectTitle: ((service: String) -> String)? = null,
    public val disconnectDescription: String? = null,
    public val show: ((label: String) -> String)? = null,
    public val hide: ((label: String) -> String)? = null,
)
