import SwiftUI

/// Draws the toasts of a center over the content, at one edge.
struct MonarchToastHostModifier: ViewModifier {
    let center: MonarchToastCenter
    let position: MonarchToastPosition
    let appearance: MonarchToastAppearance
    let topInset: CGFloat
    let haptics: Bool
    let dismissLabel: String?

    @Environment(\.monarchTheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    /// Solid toasts and toasts at the top slide from their edge with the
    /// emphasised curve; Reduce Motion leaves a fade.
    private var modern: Bool {
        MonarchToastTokens.showsOneAtATime(appearance: appearance, position: position)
    }

    private var edge: Edge { position == .bottom ? .bottom : .top }

    private var transition: AnyTransition {
        reduceMotion ? .opacity : .move(edge: edge).combined(with: .opacity)
    }

    private var animation: Animation? {
        if reduceMotion { return .easeInOut(duration: MonarchMotionDuration.fast.seconds) }
        return theme.motion.animation(.base, easing: modern ? .emphasized : .enter, reduceMotion: false)
    }

    func body(content: Content) -> some View {
        content
            .environment(center)
            .overlay(alignment: position == .bottom ? .bottom : .top) {
                VStack(spacing: MonarchToastTokens.stackSpacing) {
                    ForEach(center.toasts) { toast in
                        MonarchToastView(toast: toast, dismissLabel: dismissLabel, hostAppearance: appearance) {
                            center.dismiss(toast.id)
                        }
                        .transition(transition)
                        .gesture(
                            DragGesture(minimumDistance: MonarchToastTokens.swipeDistance)
                                .onEnded { value in
                                    let drag = value.translation.height
                                    if MonarchToastTokens.dragDismisses(translation: drag, position: position) {
                                        center.dismiss(toast.id)
                                    }
                                }
                        )
                    }
                }
                .padding(MonarchToastTokens.screenMargin)
                .padding(.top, position == .top ? topInset : 0)
                .animation(animation, value: center.toasts.map(\.id))
            }
            .modifier(MonarchToastHaptics(enabled: haptics, trigger: center.toasts.last?.id))
            .onAppear { sync() }
            .onChange(of: appearance) { sync() }
            .onChange(of: position) { sync() }
    }

    private func sync() {
        center.appearance = appearance
        center.position = position
    }
}

/// A light impact when a toast appears, on iOS, when the app asks for it.
private struct MonarchToastHaptics: ViewModifier {
    let enabled: Bool
    let trigger: UUID?

    func body(content: Content) -> some View {
        #if os(iOS)
            if enabled {
                content.sensoryFeedback(.impact(weight: .light), trigger: trigger) { _, new in new != nil }
            } else {
                content
            }
        #else
            content
        #endif
    }
}

extension View {
    /// Shows the toasts of a center over this view, and puts the center in
    /// the environment so descendants can show toasts.
    ///
    /// Apply it once, to the root view of a scene. The toasts sit inside the
    /// safe area, so they move above the keyboard at the bottom and below the
    /// status bar or the Dynamic Island at the top. A sheet or a full-screen
    /// cover is a separate presentation that covers this view: apply the
    /// modifier to its content too, with a center of its own, to show toasts
    /// over it.
    ///
    /// ```swift
    /// ContentView()
    ///     .monarchToastHost(toasts, position: .top, appearance: .solid, haptics: true)
    /// ```
    ///
    /// A solid toast or a toast at the top is shown one at a time (a new one
    /// replaces it), slides in from its edge, is dismissed by a swipe towards
    /// that edge, stays 2.5 seconds (5 with an action, twice as long while
    /// VoiceOver runs) and is announced politely. It never takes focus.
    ///
    /// - Parameters:
    ///   - center: The center that holds the toasts.
    ///   - position: The edge where toasts appear (the web's `placement`).
    ///   - appearance: How toasts without their own appearance are drawn.
    ///   - topInset: Extra space above toasts at the top, such as the height
    ///     of a navigation bar drawn over this view.
    ///   - haptics: Plays a light impact when a toast appears, on iOS.
    ///   - dismissLabel: Replaces the built-in "Dismiss" spoken name of the close button.
    /// - Returns: The view with the toasts over it.
    public func monarchToastHost(
        _ center: MonarchToastCenter,
        position: MonarchToastPosition = .bottom,
        appearance: MonarchToastAppearance = .standard,
        topInset: CGFloat = 0,
        haptics: Bool = false,
        dismissLabel: String? = nil
    ) -> some View {
        modifier(
            MonarchToastHostModifier(
                center: center,
                position: position,
                appearance: appearance,
                topInset: topInset,
                haptics: haptics,
                dismissLabel: dismissLabel
            )
        )
    }
}
