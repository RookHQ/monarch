package dev.monarchui.components.collaboration.messagerow

/** The kind of a `MonarchMessageRow`. */
public enum class MonarchMessageRowVariant {
    /** A message in the conversation. */
    Standard,

    /** A note only teammates can see: a warning tint. Say so in words too, with a tag such as "Internal". */
    Internal,

    /** An event written by the server: a centered caption with the time, without avatar, author or actions. */
    System,
}
