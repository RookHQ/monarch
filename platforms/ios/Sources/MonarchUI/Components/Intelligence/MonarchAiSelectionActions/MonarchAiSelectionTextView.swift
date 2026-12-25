import SwiftUI

#if canImport(UIKit)
    import UIKit

    /// The text people select from: a system text view, so selection, handles, the edit menu and typing are
    /// the platform's own. It reports the selection in characters and adds the actions to the edit menu.
    struct MonarchAiSelectionTextView: UIViewRepresentable {
        @Binding var text: String
        let isEditable: Bool
        let isLocked: Bool
        let marked: Range<Int>?
        let actions: [MonarchAiSelectionAction]
        let font: UIFont
        let textColor: UIColor
        let markColor: UIColor
        let onSelect: @MainActor (Range<Int>?) -> Void
        let onAction: @MainActor (MonarchAiSelectionAction) -> Void

        func makeCoordinator() -> Coordinator { Coordinator(self) }

        func makeUIView(context: Context) -> UITextView {
            let view = UITextView()
            view.delegate = context.coordinator
            view.isScrollEnabled = false
            view.backgroundColor = .clear
            view.textContainerInset = .zero
            view.textContainer.lineFragmentPadding = 0
            view.adjustsFontForContentSizeCategory = true
            view.setContentCompressionResistancePriority(.defaultLow, for: .horizontal)
            return view
        }

        func updateUIView(_ view: UITextView, context: Context) {
            context.coordinator.parent = self
            view.isEditable = isEditable && !isLocked
            view.isSelectable = true
            let styled = NSMutableAttributedString(
                string: text,
                attributes: [.font: font, .foregroundColor: textColor]
            )
            if let marked, marked.upperBound <= text.count {
                let lower = text.index(text.startIndex, offsetBy: marked.lowerBound)
                let upper = text.index(text.startIndex, offsetBy: marked.upperBound)
                styled.addAttribute(.backgroundColor, value: markColor, range: NSRange(lower..<upper, in: text))
            }
            if !view.attributedText.isEqual(to: styled), view.markedTextRange == nil {
                let selected = view.selectedRange
                context.coordinator.isUpdating = true
                view.attributedText = styled
                if NSMaxRange(selected) <= styled.length { view.selectedRange = selected }
                context.coordinator.isUpdating = false
            }
        }

        func sizeThatFits(_ proposal: ProposedViewSize, uiView: UITextView, context: Context) -> CGSize? {
            let width = proposal.width.flatMap { $0.isFinite ? $0 : nil } ?? 320
            let fitted = uiView.sizeThatFits(CGSize(width: width, height: .greatestFiniteMagnitude))
            return CGSize(width: width, height: fitted.height)
        }

        @MainActor
        final class Coordinator: NSObject, UITextViewDelegate {
            var parent: MonarchAiSelectionTextView
            var isUpdating = false

            init(_ parent: MonarchAiSelectionTextView) {
                self.parent = parent
            }

            func textViewDidChange(_ textView: UITextView) {
                parent.text = textView.text
            }

            func textViewDidChangeSelection(_ textView: UITextView) {
                guard !isUpdating, !parent.isLocked else { return }
                guard textView.selectedRange.length > 0,
                    let range = Range(textView.selectedRange, in: textView.text)
                else {
                    // Keeps the passage when focus moves to the bar's own field.
                    if textView.isFirstResponder { parent.onSelect(nil) }
                    return
                }
                let start = textView.text.distance(from: textView.text.startIndex, to: range.lowerBound)
                parent.onSelect(start..<(start + textView.text.distance(from: range.lowerBound, to: range.upperBound)))
            }

            func textView(
                _ textView: UITextView,
                editMenuForTextIn range: NSRange,
                suggestedActions: [UIMenuElement]
            ) -> UIMenu? {
                guard range.length > 0, !parent.isLocked else { return nil }
                let own = parent.actions.map { action in
                    UIAction(title: action.label) { [weak self] _ in self?.parent.onAction(action) }
                }
                return UIMenu(children: own + suggestedActions)
            }
        }
    }
#endif
