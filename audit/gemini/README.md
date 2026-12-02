# Gemini plan reviews

The owner's instruction (2 Dec 2026): Gemini checks every plan before it is
built. Each plan Claude sends is in `requests/`; Gemini's answer, word for
word, is in `responses/` under the same name. A request that could not be
reviewed is answered "NOT REVIEWED" with the reason, never as a pass.

Nothing from his journal (trades, money, keys) is ever put in a request:
this repository is public.

How it runs: `.github/workflows/gemini-review.yml`, on branches named
`gemini-review/...`, using the repository secret `GEMINI_API_KEY`.
