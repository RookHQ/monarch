---
'@rookcom/monarch-react': patch
---

New `AiQuestion`: the card for a question the assistant asks the person before it goes on. Single choice, multiple choice (with an optional "Something else" field) and free text; several questions show one at a time with their position ("1 of 3"), Back and Next; a question that is not required can be skipped. The message model gains a `question` part (`AiQuestionPart`, `AiQuestionItem`, `AiQuestionOption`, `AiQuestionAnswer`), the reducer merges it by id, and `useAiConversation` gains `answerQuestion(id, answers)` and `skipQuestion(id)`, which continue the reply through the optional `transport.respondToQuestion`, call `onQuestionResponse`, or send the answer as the next message (`questionAnswerText`). `AiMessageView` renders the part (`onAnswerQuestion`, `onSkipQuestion`, `questionProps`).
