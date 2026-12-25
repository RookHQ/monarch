/// The two sides of a `MonarchAiCodeBlock` with `previousCode`.
public enum MonarchAiCodeBlockView: Sendable, Hashable, CaseIterable {
    /// The code as it is now.
    case code
    /// What changed since the previous code.
    case changes
}

/// `code` against `previous`, line by line, with long unchanged runs folded.
struct MonarchAiCodeBlockComparison: Equatable {
    var lines: [MonarchCodeBlockLine]
    var added: Int
    var removed: Int

    /// Lines around a change that stay in view.
    static let context = 3

    init(previous: String, code: String) {
        func split(_ text: String) -> [String] {
            var source = MonarchCodeBlockTokenizer.normalized(text)
            if source.hasSuffix("\n") { source.removeLast() }
            return source.split(separator: "\n", omittingEmptySubsequences: false).map(String.init)
        }
        var added = 0
        var removed = 0
        let all = MonarchTextDiff.sequences(split(previous), split(code), maxPairs: 4_000_000).map {
            operation -> (kind: MonarchCodeBlockLine.DiffKind, text: String) in
            switch operation {
            case .equal(let text): return (.context, text)
            case .insert(let text):
                added += 1
                return (.add, text)
            case .delete(let text):
                removed += 1
                return (.remove, text)
            }
        }
        var near = Set<Int>()
        for (index, line) in all.enumerated() where line.kind != .context {
            near.formUnion((index - Self.context)...(index + Self.context))
        }
        var lines: [MonarchCodeBlockLine] = []
        for (index, line) in all.enumerated() {
            if near.contains(index) {
                lines.append(
                    MonarchCodeBlockLine(
                        diff: line.kind,
                        tokens: line.text.isEmpty ? [] : [.init(kind: .plain, text: line.text)]
                    )
                )
            } else if lines.last?.diff != .hunk {
                lines.append(MonarchCodeBlockLine(diff: .hunk, tokens: [.init(kind: .plain, text: "⋯")]))
            }
        }
        self.lines = lines
        self.added = added
        self.removed = removed
    }
}
