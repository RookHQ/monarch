---
'@rookcom/monarch-react': patch
---

New `AiCredentialSetup`: connect a service by pasting its keys in any order, one at a time or all at once. Each key is recognised by its pattern and placed in the right field, which says so. Keys are masked with a show button, live only in their input (never in the markup, an announcement or a log), and are checked for format with plain help and a link to where each is found. Covers verifying, refused, connected, replace and disconnect. `aiCredentialsIn` and `aiCredentialMatches` give the recognition on its own.
