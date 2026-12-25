import Foundation

/// What every approval card of a ``MonarchAiToolApprovalQueue`` or a
/// ``MonarchAiMessage`` shows and offers. The strings and the tool names are
/// set where the cards are drawn.
@_spi(Experimental) public struct MonarchAiToolApprovalOptions: Sendable {
    /// Labels for argument keys. Unlisted keys are humanized.
    public var argumentLabels: [String: String]
    /// The argument keys to show first, in this order.
    public var argumentOrder: [String]
    /// Offers Edit arguments.
    public var isEditable: Bool
    /// Shows the arguments.
    public var showsArguments: Bool
    /// Offers Add a reason for a denial.
    public var allowsReason: Bool
    /// Shows the risk badge.
    public var showsRisk: Bool
    /// The choices of how long an approval holds, in order. Empty offers no choice.
    public var scopes: [MonarchAiToolApprovalScope]
    /// Lets Command-Return on a hardware keyboard approve a low or medium risk call.
    public var allowsApproveShortcut: Bool

    /// Options for approval cards. Every option has the card's own default.
    ///
    /// - Parameters:
    ///   - argumentLabels: Labels for argument keys.
    ///   - argumentOrder: The argument keys to show first, in this order.
    ///   - isEditable: Offers Edit arguments.
    ///   - showsArguments: Shows the arguments.
    ///   - allowsReason: Offers Add a reason for a denial.
    ///   - showsRisk: Shows the risk badge.
    ///   - scopes: The choices of how long an approval holds, in order.
    ///   - allowsApproveShortcut: Lets Command-Return approve a low or medium risk call.
    public init(
        argumentLabels: [String: String] = [:],
        argumentOrder: [String] = [],
        isEditable: Bool = true,
        showsArguments: Bool = true,
        allowsReason: Bool = true,
        showsRisk: Bool = true,
        scopes: [MonarchAiToolApprovalScope] = [],
        allowsApproveShortcut: Bool = false
    ) {
        self.argumentLabels = argumentLabels
        self.argumentOrder = argumentOrder
        self.isEditable = isEditable
        self.showsArguments = showsArguments
        self.allowsReason = allowsReason
        self.showsRisk = showsRisk
        self.scopes = scopes
        self.allowsApproveShortcut = allowsApproveShortcut
    }
}

extension MonarchAiToolApproval {
    /// An approval card drawn from shared options, as the queue and the message draw it. The scope
    /// reported is `once` when no scope is offered.
    init(
        _ part: MonarchAiToolCallPart,
        options: MonarchAiToolApprovalOptions,
        summary: String? = nil,
        toolLabels: [String: String],
        labels: MonarchAiToolApprovalLabels,
        onAlwaysAllow: (@MainActor (String) -> Void)?,
        onExpire: (@MainActor () -> Void)?,
        onAskAgain: (@MainActor (MonarchAiToolCallPart) -> Void)? = nil,
        onDeny: @escaping @MainActor (String?) -> Void,
        onApprove: @escaping @MainActor (MonarchAiJSON?, MonarchAiToolApprovalScope) -> Void
    ) {
        self.init(
            part,
            scopes: options.scopes,
            summary: summary,
            risk: part.risk,
            toolLabels: toolLabels,
            argumentLabels: options.argumentLabels,
            argumentOrder: options.argumentOrder,
            isEditable: options.isEditable,
            showsArguments: options.showsArguments,
            allowsReason: options.allowsReason,
            showsRisk: options.showsRisk,
            allowsApproveShortcut: options.allowsApproveShortcut,
            labels: labels,
            onAlwaysAllow: onAlwaysAllow,
            onExpire: onExpire,
            onAskAgain: onAskAgain,
            onDeny: onDeny,
            onApprove: onApprove
        )
    }
}
