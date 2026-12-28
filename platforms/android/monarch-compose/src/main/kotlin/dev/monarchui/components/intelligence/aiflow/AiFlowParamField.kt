@file:OptIn(ExperimentalMonarchApi::class)

package dev.monarchui.components.intelligence.aiflow

import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.KeyboardType
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.components.forms.select.MonarchSelect
import dev.monarchui.components.forms.textfield.MonarchTextField

/** One part of a trigger or action: a menu when it has options, else a text field. */
@Composable
internal fun AiFlowParamField(
    param: MonarchAiAutomationParam,
    value: String?,
    choose: String,
    onChange: (String?) -> Unit,
) {
    if (param.options.isNotEmpty()) {
        MonarchSelect(
            options = param.options,
            selected = value,
            onSelect = { onChange(it) },
            modifier = Modifier.fillMaxWidth(),
            label = param.label,
            placeholder = choose,
        )
    } else {
        MonarchTextField(
            value = value.orEmpty(),
            onValueChange = { onChange(it.ifEmpty { null }) },
            modifier = Modifier.fillMaxWidth(),
            label = param.label,
            placeholder = param.placeholder,
            keyboardOptions = KeyboardOptions(
                keyboardType = if (param.number) KeyboardType.Decimal else KeyboardType.Text,
            ),
        )
    }
}
