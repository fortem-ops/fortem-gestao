# Portal do aluno

- Student calendar integration uses the existing personal ICS feed, server-generated tokens and account-scoped RPCs; recognized calendar GET requests record first access, manual confirmation is the fallback, and rotation invalidates the previous token. Why: consistent state across devices without retaining device identifiers or treating browser previews as subscriptions.
- Portal push activation shares device subscription state through TanStack Query; incentives use local dismissal and session context limits, and administrative adoption reads existing staff-protected tables without subscription keys. Why: prevent cross-device false positives and preserve notification triggers.
