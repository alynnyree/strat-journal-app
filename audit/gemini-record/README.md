# Gemini plan reviews

The owner's instruction (2 Dec 2026): Gemini checks every plan before it is
built. Each plan Claude sends is in `requests/`; Gemini's answer, word for
word, is in `responses/` under the same name. A request that could not be
reviewed is answered "NOT REVIEWED" with the reason, never as a pass.

Nothing from his journal (trades, money, keys) is ever put in a request:
this repository is public.

How it runs: `.github/workflows/gemini-review.yml`, on branches named
`gemini-review/...`, using the repository secret `GEMINI_API_KEY`.

## The record on main (copied 2 Dec 2026)

Kept in `audit/gemini-record/`, NOT in `audit/gemini/`: the review
pipeline asks Gemini about every request under `audit/gemini/requests/`
that has no answer of the same name, so a review branch started from main
would otherwise ask every one of these again and spend the free daily
allowance.


Each review was run on its own `gemini-review/<name>` branch. Every request
and every answer from those branches is copied here word for word. Answers
are named `<request>--on-branch-<name>.md`, because a request that sat on a
later branch was asked again there, and every answer is kept, never only
the favourable one. "NOT REVIEWED" answers (Gemini busy or out of its free
daily allowance) are kept too. A change waits for a review that did answer.
