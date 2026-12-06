package dev.monarchui.components.feedback.snackbarhost

import androidx.compose.material3.SnackbarHostState
import java.util.Collections
import java.util.WeakHashMap

/**
 * The host states whose `MonarchSnackbarHost` shows one message at a time (solid or top): showing a new message
 * on them dismisses the one on screen instead of queueing behind it.
 */
internal object MonarchSnackbarReplacement {
    private val states: MutableSet<SnackbarHostState> = Collections.newSetFromMap(WeakHashMap())

    fun register(state: SnackbarHostState) {
        synchronized(states) { states.add(state) }
    }

    fun unregister(state: SnackbarHostState) {
        synchronized(states) { states.remove(state) }
    }

    fun replaces(state: SnackbarHostState): Boolean = synchronized(states) { state in states }
}
