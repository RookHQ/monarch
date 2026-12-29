package dev.monarchui.components.intelligence.aiagentavatar

/** The pattern of an agent's id, the same as the web draws. */
internal object AiAgentTiles {
    /** Shapes on a 20 by 20 cell, as SVG path data. */
    val Shapes: List<String> = listOf(
        "M0 0H20A20 20 0 0 1 0 20Z",
        "M0 0H10A10 10 0 0 1 20 10V20H10A10 10 0 0 1 0 10Z",
        "M0 0A10 10 0 0 1 0 20Z",
        "M10 3A7 7 0 1 1 10 17A7 7 0 1 1 10 3Z",
        "M0 0H20L0 20Z",
        "M0 20V10A10 10 0 0 1 20 10V20Z",
    )

    private const val TONES = 6u

    /** One of the four cells: its shape, its quarter turns and whether it has the full ink. */
    data class Cell(val shape: Int, val turn: Int, val full: Boolean)

    data class Pattern(val tone: Int, val cells: List<Cell>)

    /** FNV-1a with a final mix, so ids that differ by one letter end far apart. */
    @Suppress("MagicNumber") // The constants of the hash.
    private fun hash(text: String): UInt {
        var h = 0x811c9dc5u
        for (c in text) h = (h xor c.code.toUInt()) * 0x01000193u
        h = (h xor (h shr 15)) * 0x85ebca6bu
        h = (h xor (h shr 13)) * 0xc2b2ae35u
        return h xor (h shr 16)
    }

    @Suppress("MagicNumber") // Bit positions of the hash, as on the web.
    fun of(id: String): Pattern {
        val first = hash(id)
        val flip = first and 1u == 1u
        var previous = -1
        val cells = List(4) { i ->
            val h = hash("$id/$i")
            var shape = (h % Shapes.size.toUInt()).toInt()
            // Neighbours never repeat a shape, so the pattern stays lively.
            if (shape == previous) shape = (shape + 1) % Shapes.size
            previous = shape
            // A checkerboard of the two inks keeps every pattern balanced.
            val diagonal = i == 0 || i == 3
            Cell(shape, ((h shr 8) and 3u).toInt(), full = diagonal != flip)
        }
        return Pattern(((first shr 4) % TONES).toInt(), cells)
    }
}
