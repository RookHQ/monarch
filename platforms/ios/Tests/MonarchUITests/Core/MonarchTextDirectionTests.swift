import SwiftUI
import Testing

@testable import MonarchUI

@Suite("MonarchTextDirection")
struct MonarchTextDirectionTests {
    @Test("The first strongly directional character decides, as the web's dir=auto does")
    func firstStrong() {
        #expect(MonarchTextDirection.firstStrong("Hello") == .leftToRight)
        #expect(MonarchTextDirection.firstStrong("مرحبا") == .rightToLeft)
        #expect(MonarchTextDirection.firstStrong("שלום") == .rightToLeft)
        // Digits, punctuation and emoji before the first letter do not decide.
        #expect(MonarchTextDirection.firstStrong("123 — مرحبا world") == .rightToLeft)
        #expect(MonarchTextDirection.firstStrong("(1) Hello مرحبا") == .leftToRight)
        #expect(MonarchTextDirection.firstStrong("👋 שלום") == .rightToLeft)
        // Arabic-Indic digits take the direction around them.
        #expect(MonarchTextDirection.firstStrong("١٢٣") == nil)
        #expect(MonarchTextDirection.firstStrong("١٢٣ report") == .leftToRight)
        #expect(MonarchTextDirection.firstStrong("") == nil)
        #expect(MonarchTextDirection.firstStrong("12:30 …") == nil)
        #expect(MonarchTextDirection.firstStrong("日本語") == .leftToRight)
    }

    @Test("Text with no directional character keeps the direction of the interface")
    func resolved() {
        #expect(MonarchTextDirection.resolved("مرحبا", inherited: .leftToRight) == .rightToLeft)
        #expect(MonarchTextDirection.resolved("Hello", inherited: .rightToLeft) == .leftToRight)
        #expect(MonarchTextDirection.resolved("42", inherited: .rightToLeft) == .rightToLeft)
        #expect(MonarchTextDirection.resolved("", inherited: .leftToRight) == .leftToRight)
    }
}
