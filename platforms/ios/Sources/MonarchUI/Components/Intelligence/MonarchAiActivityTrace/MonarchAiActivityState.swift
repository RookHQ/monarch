/// Where one line of an activity trace stands.
@_spi(Experimental) public enum MonarchAiActivityState: String, Sendable, Hashable, CaseIterable {
    /// Still going on.
    case running
    /// Finished.
    case done
    /// Failed.
    case failed
}
