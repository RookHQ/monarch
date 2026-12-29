import Foundation
import MonarchTokens

/// Component tokens and pure logic of ``MonarchAiAutomationSentence``.
enum MonarchAiAutomationSentenceTokens {
    /// The gap between the parts of the card.
    static let spacing: CGFloat = MonarchTokens.Space.space3
    /// The gap between words of the sentence.
    static let wordSpacing: CGFloat = MonarchTokens.Space.space1
    /// The gap between lines of the sentence.
    static let lineSpacing: CGFloat = MonarchTokens.Space.space1
    /// The inner padding of a tag, from side to side.
    static let tagInset: CGFloat = MonarchTokens.Space.space2
    /// The height of a tag.
    static let tagHeight: CGFloat = 32
    /// How far a step of a branch is indented in the list.
    static let branchIndent: CGFloat = MonarchTokens.Space.space4
    /// The most suggestions listed at once.
    static let maxSuggestions = 8
    static let missingSymbol = "exclamationmark.triangle"
    static let passedSymbol = "checkmark.circle"
    static let failedSymbol = "xmark.circle"

    /// The icon of a step in a test, the same as in the flow.
    static func runSymbol(_ state: MonarchAiAutomationRunState) -> String {
        switch state {
        case .waiting: "clock"
        case .running: "circle.dotted"
        case .done: passedSymbol
        case .failed: failedSymbol
        case .skipped: "minus"
        }
    }

    /// Words typing may start with that are not part of what is searched for.
    static func query(_ text: String, skip: [String]) -> String {
        var rest = text[...]
        func trim() {
            while let first = rest.first, first.isWhitespace || first == "," || first == ";" { rest.removeFirst() }
        }
        trim()
        var again = true
        while again {
            again = false
            for word in skip.sorted(by: { $0.count > $1.count }) where !word.isEmpty {
                let lower = rest.lowercased()
                if lower.hasPrefix(word.lowercased()), lower.dropFirst(word.count).first?.isWhitespace == true {
                    rest = rest.dropFirst(word.count)
                    trim()
                    again = true
                    break
                }
            }
        }
        return rest.trimmingCharacters(in: .whitespacesAndNewlines)
    }

    /// Whether every word of the query appears in the text, ignoring case and accents.
    static func matches(_ text: String, _ query: String) -> Bool {
        let plain = { (value: String) in
            value.folding(options: [.diacriticInsensitive, .caseInsensitive], locale: nil)
        }
        let haystack = plain(text)
        return plain(query).split(whereSeparator: \.isWhitespace).allSatisfy { haystack.contains($0) }
    }

    /// Where the next step goes, when the person said so.
    enum Tail: Equatable {
        case otherwise, either
    }

    /// The place typing adds to: the end of the last open branch, else the end of the sentence.
    static func end(of steps: [MonarchAiAutomationStep], tail: Tail?) -> MonarchAiAutomationSlot {
        if case .condition(let last) = steps.last, tail != .either {
            let branch: MonarchAiAutomationBranch =
                tail == .otherwise || !last.otherwise.isEmpty ? .otherwise : .then
            let list = branch == .then ? last.then : last.otherwise
            let inner = end(of: list, tail: nil)
            return inner.parent != nil
                ? inner : MonarchAiAutomationSlot(parent: last.id, branch: branch, index: list.count)
        }
        return MonarchAiAutomationSlot(index: steps.count)
    }

    /// An editable part of the sentence.
    struct Tag: Hashable {
        /// The step's id, with the part's id after a colon when it is one part of it.
        var key: String
        var text: String
        var isMissing = false
        /// Optional and not set: its words say what happens without it.
        var isQuiet = false
        /// The step, or nil while there is no trigger.
        var stepId: String?
        var paramId: String?
    }

    /// A word of the sentence, or a tag with the punctuation that stays beside it.
    enum Piece: Hashable {
        case word(String)
        case tag(Tag, mark: String)
    }

    /// The words the sentence is built from.
    struct Words {
        var when: String
        var ifWord: String
        var next: String
        var otherwise: String
        var either: String
        var something: String
        var nothing: String
        var anyCase: String
        var unknown: String
    }

    /// The automation as words and tags. Empty until something is in it.
    static func pieces(
        _ value: MonarchAiAutomation,
        catalog: MonarchAiAutomationCatalog,
        words: Words,
        automation: MonarchAiAutomationWords,
        tail: Tail?,
        isReadOnly: Bool
    ) -> [Piece] {
        guard value.trigger != nil || !value.steps.isEmpty else { return [] }
        var pieces: [Piece] = []
        let problems = value.problems(catalog: catalog)

        func word(_ text: String) {
            // A comma or semicolon stays with the tag before it when the line wraps.
            if case .tag(let tag, let mark) = pieces.last, let first = text.first, ",;".contains(first) {
                pieces[pieces.count - 1] = .tag(tag, mark: mark + String(first))
                let rest = text.dropFirst().trimmingCharacters(in: .whitespaces)
                if !rest.isEmpty { addWords(rest) }
                return
            }
            addWords(text)
        }
        func addWords(_ text: String) {
            pieces += text.split(separator: " ").map { .word(String($0)) }
        }
        func plain(
            _ id: String,
            _ type: String,
            _ params: [String: MonarchAiAutomationValue],
            in blocks: [MonarchAiAutomationBlock]
        ) {
            let block = blocks.first { $0.type == type }
            let text = block.map { $0.phrase ?? $0.label } ?? words.unknown
            pieces.append(.tag(Tag(key: id, text: text, isMissing: block == nil, stepId: id), mark: ""))
            for param in block?.params ?? [] {
                let shown = param.text(of: params[param.id])
                if let before = param.before { addWords(before) }
                pieces.append(
                    .tag(
                        Tag(
                            key: "\(id):\(param.id)",
                            text: shown.isEmpty ? param.placeholder : shown,
                            isMissing: shown.isEmpty && param.isRequired,
                            isQuiet: shown.isEmpty && !param.isRequired,
                            stepId: id,
                            paramId: param.id
                        ),
                        mark: ""
                    )
                )
            }
        }
        func add(_ steps: [MonarchAiAutomationStep], atEnd: Bool) {
            for (index, step) in steps.enumerated() {
                if index > 0 {
                    if case .condition = steps[index - 1] {
                        word("; \(words.either)")
                    } else {
                        word(", \(words.next)")
                    }
                }
                switch step {
                case .action(let action):
                    plain(action.id, action.type, action.params, in: catalog.actions)
                case .condition(let condition):
                    let missing = problems.contains { $0.kind == .condition && $0.stepId == condition.id }
                    let joined = condition.conditions.map { automation.test($0, fields: catalog.fields).text }
                        .joined(separator: " \(automation.joining(condition.match)) ")
                    word(words.ifWord)
                    pieces.append(
                        .tag(
                            Tag(
                                key: condition.id,
                                text: joined.isEmpty ? words.anyCase : joined,
                                isMissing: missing,
                                stepId: condition.id
                            ),
                            mark: ""
                        )
                    )
                    let last = atEnd && index == steps.count - 1
                    // The end of the sentence is where typing goes on, so an empty branch there is not filled.
                    let openThen = last && condition.otherwise.isEmpty && tail == nil && !isReadOnly
                    word(",")
                    if !condition.then.isEmpty {
                        add(condition.then, atEnd: openThen)
                    } else if !openThen {
                        word(words.nothing)
                    }
                    if !condition.otherwise.isEmpty || (last && tail == .otherwise) {
                        word("; \(words.otherwise)")
                        add(condition.otherwise, atEnd: last)
                    }
                }
            }
        }

        addWords(words.when)
        if let trigger = value.trigger {
            plain(trigger.id, trigger.type, trigger.params, in: catalog.triggers)
        } else {
            pieces.append(.tag(Tag(key: "trigger", text: words.something, isMissing: true), mark: ""))
        }
        if !value.steps.isEmpty || !isReadOnly { word(",") }
        add(value.steps, atEnd: true)
        if tail == .either { word("; \(words.either)") }
        return pieces
    }

    /// A step of the summary list.
    struct Row: Hashable {
        var id: String
        /// "Yes" or "Otherwise" for the first step of a branch.
        var branch: String?
        var depth: Int
        var isCondition: Bool
        var title: String
        var values: String
    }

    static func rows(
        _ value: MonarchAiAutomation,
        catalog: MonarchAiAutomationCatalog,
        pieces: [Piece],
        yes: String,
        otherwise: String
    ) -> [Row] {
        var rows: [Row] = []
        let tags = pieces.compactMap { if case .tag(let tag, _) = $0 { tag } else { nil } }
        func plain(
            _ id: String,
            _ type: String,
            _ params: [String: MonarchAiAutomationValue],
            in blocks: [MonarchAiAutomationBlock],
            branch: String?,
            depth: Int
        ) {
            let block = blocks.first { $0.type == type }
            let set = (block?.params ?? []).map { $0.text(of: params[$0.id]) }.filter { !$0.isEmpty }
            rows.append(
                Row(
                    id: id,
                    branch: branch,
                    depth: depth,
                    isCondition: false,
                    title: block?.label ?? type,
                    values: set.joined(separator: " · ")
                )
            )
        }
        func walk(_ steps: [MonarchAiAutomationStep], branch: String?, depth: Int) {
            for (index, step) in steps.enumerated() {
                let lead = index == 0 ? branch : nil
                switch step {
                case .action(let action):
                    plain(action.id, action.type, action.params, in: catalog.actions, branch: lead, depth: depth)
                case .condition(let condition):
                    rows.append(
                        Row(
                            id: condition.id,
                            branch: lead,
                            depth: depth,
                            isCondition: true,
                            title: tags.first { $0.key == condition.id }?.text ?? "",
                            values: ""
                        )
                    )
                    walk(condition.then, branch: yes, depth: depth + 1)
                    walk(condition.otherwise, branch: otherwise, depth: depth + 1)
                }
            }
        }
        if let trigger = value.trigger {
            plain(trigger.id, trigger.type, trigger.params, in: catalog.triggers, branch: nil, depth: 0)
        }
        walk(value.steps, branch: nil, depth: 0)
        return rows
    }
}
