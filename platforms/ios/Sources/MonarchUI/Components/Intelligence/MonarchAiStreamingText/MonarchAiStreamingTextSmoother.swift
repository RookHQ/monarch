import Foundation

/// Evens out bursty chunks: how many characters of a growing text to draw. While it is on and the text
/// streams (or still has a backlog), the count rises every frame at a pace that clears the backlog in
/// about half a second and never drops below the given rate. Everything else is drawn at once.
struct MonarchAiStreamingTextSmoother: Equatable {
    /// How long the reveal takes to catch up with what has arrived, in seconds.
    static let catchUp: TimeInterval = 0.5
    /// The longest step of one frame, in seconds, so a pause (the app in the background) does not jump.
    static let longestFrame: TimeInterval = 0.1
    /// The time between frames of the reveal.
    static let frame: Duration = .milliseconds(16)

    /// The characters drawn so far. A fraction carries over to the next frame.
    private(set) var shown: Double
    /// The text as it arrived.
    private(set) var text: String
    /// The length of the text, in characters.
    private(set) var total: Int
    /// Whether the text has streamed here: text that never streamed is never replayed.
    private(set) var isActive: Bool

    /// A smoother for text that is already on screen: nothing is replayed.
    init(_ text: String = "", isStreaming: Bool = false) {
        self.text = text
        self.total = text.count
        self.shown = Double(text.count)
        self.isActive = isStreaming
    }

    /// Whether the drawn text trails what has arrived.
    var isTrailing: Bool { Int(shown) < total }

    /// The number of characters to draw.
    var shownCount: Int { min(total, max(0, Int(shown))) }

    /// Takes the text as it is now and returns how many characters to draw. With smoothing off (or
    /// Reduce Motion on) everything is drawn at once.
    mutating func sync(text newText: String, isStreaming: Bool, isEnabled: Bool) -> Int {
        if newText != text {
            // A different answer (regenerate, reset): start again from what both share.
            if !newText.hasPrefix(text.prefix(shownCount)) { shown = 0 }
            text = newText
            total = newText.count
        }
        if isStreaming { isActive = true }
        if !(isEnabled && isActive) || shown > Double(total) { shown = Double(total) }
        // Once everything is drawn and nothing more arrives, later text of this view is history again.
        if !isStreaming, !isTrailing { isActive = false }
        return shownCount
    }

    /// Moves the reveal on by one frame of `elapsed` seconds and returns how many characters to draw.
    mutating func advance(by elapsed: TimeInterval, rate: Double) -> Int {
        let backlog = Double(total) - shown
        guard backlog > 0 else { return shownCount }
        let step = min(Self.longestFrame, max(0, elapsed))
        let perSecond = max(rate, backlog / Self.catchUp)
        shown = min(Double(total), shown + max(1, perSecond * step))
        return shownCount
    }
}
