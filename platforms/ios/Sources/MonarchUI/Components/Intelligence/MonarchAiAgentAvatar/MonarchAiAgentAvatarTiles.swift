import SwiftUI

/// What the face of ``MonarchAiAgentAvatar`` shows when the agent has no image.
public enum MonarchAiAgentAvatarLook: Sendable, Hashable, CaseIterable {
    /// The agent's initials. The default.
    case initials
    /// A flat pattern of four shapes, always the same for the same agent id.
    case tiles
}

/// The pattern that belongs to an agent's id: the same on every platform.
enum MonarchAiAgentTiles {
    /// The shapes, on a 20 by 20 cell.
    enum Shape: Int, CaseIterable {
        case quarter, leaf, half, disc, triangle, arch
    }

    struct Cell: Equatable {
        var shape: Shape
        /// Quarter turns, 0 to 3.
        var turn: Int
        /// The full tone, or the soft one.
        var isStrong: Bool
    }

    static let tones = 6

    /// FNV-1a with a final mix, so ids that differ by one letter end far apart.
    static func hash(_ text: String) -> UInt32 {
        var value: UInt32 = 0x811c_9dc5
        for unit in text.utf16 { value = (value ^ UInt32(unit)) &* 0x0100_0193 }
        value = (value ^ (value >> 15)) &* 0x85eb_ca6b
        value = (value ^ (value >> 13)) &* 0xc2b2_ae35
        return value ^ (value >> 16)
    }

    static func pattern(_ id: String) -> (tone: Int, cells: [Cell]) {
        let first = hash(id)
        let flip = Int(first & 1)
        var previous = -1
        let cells = (0..<4).map { index -> Cell in
            let value = hash("\(id)/\(index)")
            var shape = Int(value % UInt32(Shape.allCases.count))
            // Neighbours never repeat a shape.
            if shape == previous { shape = (shape + 1) % Shape.allCases.count }
            previous = shape
            // A checkerboard of the two inks keeps every pattern balanced.
            let diagonal = index == 0 || index == 3 ? 0 : 1
            return Cell(
                shape: Shape(rawValue: shape) ?? .quarter,
                turn: Int((value >> 8) & 3),
                isStrong: diagonal == flip
            )
        }
        return (Int((first >> 4) % UInt32(tones)), cells)
    }

    static func path(_ shape: Shape) -> Path {
        var path = Path()
        switch shape {
        case .quarter:
            path.move(to: .zero)
            path.addLine(to: CGPoint(x: 20, y: 0))
            path.addArc(
                center: .zero,
                radius: 20,
                startAngle: .degrees(0),
                endAngle: .degrees(90),
                clockwise: false
            )
        case .leaf:
            path.move(to: .zero)
            path.addLine(to: CGPoint(x: 10, y: 0))
            path.addArc(
                center: CGPoint(x: 10, y: 10),
                radius: 10,
                startAngle: .degrees(-90),
                endAngle: .degrees(0),
                clockwise: false
            )
            path.addLine(to: CGPoint(x: 20, y: 20))
            path.addLine(to: CGPoint(x: 10, y: 20))
            path.addArc(
                center: CGPoint(x: 10, y: 10),
                radius: 10,
                startAngle: .degrees(90),
                endAngle: .degrees(180),
                clockwise: false
            )
        case .half:
            path.addArc(
                center: CGPoint(x: 0, y: 10),
                radius: 10,
                startAngle: .degrees(-90),
                endAngle: .degrees(90),
                clockwise: false
            )
        case .disc:
            path.addEllipse(in: CGRect(x: 3, y: 3, width: 14, height: 14))
        case .triangle:
            path.move(to: .zero)
            path.addLine(to: CGPoint(x: 20, y: 0))
            path.addLine(to: CGPoint(x: 0, y: 20))
        case .arch:
            path.move(to: CGPoint(x: 0, y: 20))
            path.addLine(to: CGPoint(x: 0, y: 10))
            path.addArc(
                center: CGPoint(x: 10, y: 10),
                radius: 10,
                startAngle: .degrees(180),
                endAngle: .degrees(360),
                clockwise: false
            )
            path.addLine(to: CGPoint(x: 20, y: 20))
        }
        path.closeSubpath()
        return path
    }

    /// The angle of a tile while the agent works: a quarter turn, a rest,
    /// another quarter turn, a rest. Each tile starts a little after the last.
    static func angle(at time: TimeInterval, cell: Int, period: TimeInterval) -> Double {
        // Clockwise from the top left, as the eye reads it.
        let delay = [0.0, 0.3, 0.9, 0.6][cell]
        let phase = (max(0, time - delay) / period).truncatingRemainder(dividingBy: 1)
        func eased(_ from: Double, _ to: Double) -> Double {
            let t = min(max((phase - from) / (to - from), 0), 1)
            return t * t * (3 - 2 * t)
        }
        return 90 * eased(0.08, 0.3) + 90 * eased(0.5, 0.72)
    }
}

/// The four tiles of an agent, drawn flat: two inks on one ground.
struct MonarchAiAgentTilesView: View {
    let id: String
    let isWorking: Bool

    @Environment(\.monarchTheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.monarchHoldsMotion) private var holdsMotion

    var body: some View {
        if isWorking, !reduceMotion, !holdsMotion {
            TimelineView(.animation) { context in
                canvas(time: context.date.timeIntervalSinceReferenceDate)
            }
        } else {
            canvas(time: nil)
        }
    }

    /// The colours that make the tone, each with its share of the one before it.
    private func inks(_ tone: Int) -> [(Color, Double)] {
        let colors = theme.colors
        return switch tone {
        case 1: [(colors.data1, 1)]
        case 2: [(colors.data2, 1)]
        case 3: [(colors.data4, 1)]
        case 4: [(colors.successSolid, 1), (colors.data1, 0.45)]
        case 5: [(colors.data4, 1), (colors.data2, 0.55)]
        default: [(colors.textDefault, 1)]
        }
    }

    private func canvas(time: TimeInterval?) -> some View {
        let pattern = MonarchAiAgentTiles.pattern(id)
        let inks = inks(pattern.tone)
        let surface = theme.colors.bgSurface
        return Canvas { context, size in
            context.scaleBy(x: size.width / 40, y: size.height / 40)
            let whole = Path(CGRect(x: 0, y: 0, width: 40, height: 40))
            context.fill(whole, with: .color(surface))
            func paint(_ path: Path, _ share: Double) {
                context.drawLayer { layer in
                    layer.opacity = share
                    layer.drawLayer { tone in
                        for (color, part) in inks {
                            var step = tone
                            step.opacity = part
                            step.fill(path, with: .color(color))
                        }
                    }
                }
            }
            paint(whole, 0.18)
            for (index, cell) in pattern.cells.enumerated() {
                let turn =
                    Double(cell.turn * 90)
                    + (time.map { MonarchAiAgentTiles.angle(at: $0, cell: index, period: MonarchPulse.period * 2) }
                        ?? 0)
                let place = CGAffineTransform(
                    translationX: CGFloat(index % 2) * 20 + 10,
                    y: CGFloat(index / 2) * 20 + 10
                )
                .rotated(by: turn * .pi / 180)
                .translatedBy(x: -10, y: -10)
                paint(MonarchAiAgentTiles.path(cell.shape).applying(place), cell.isStrong ? 1 : 0.58)
            }
        }
    }
}
