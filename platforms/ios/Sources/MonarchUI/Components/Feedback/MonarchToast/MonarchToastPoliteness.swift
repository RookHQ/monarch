/// How VoiceOver announces a toast.
public enum MonarchToastPoliteness: Sendable, Hashable, CaseIterable {
    /// After what is being spoken. The default for solid toasts and toasts at the top.
    case polite
    /// At once, interrupting speech. Only for an error that blocks the person.
    case assertive
}
