# Akili feed

A personal learning feed that makes you a little smarter with every scroll. Finance, economics and AI are broken into short packs of
five idea cards, in English and Swahili. It's built for one learner first, as a test of whether daily use actually sticks.

The live version runs as a Claude artifact. This repository holds the same page, its tests and a GitHub Pages deploy.

## What it does

| Part | What happens |
|---|---|
| **Feed** | Full-screen idea cards, one pack at a time: cover, five ideas (with a quick check after every three), recap, teach-back, then one real-world action. A pack is never interrupted by another. |
| **Learning paths** | Money foundations, Economics and AI, each in five stages. Stages without a written pack are written on demand by Claude, with web search to check facts. |
| **Memory** | Spaced repetition (Leitner boxes: 1, 3, 7, 16, 35 and 90 days). After a correct answer you grade it Hard, Good or Easy. |
| **Deep dive, Think, Simpler** | A structured nine-step lesson on one idea, an AI sparring partner that argues against it, and a simpler rewrite. |
| **Call** | A spoken conversation with a tutor. Hands-free: the mic opens when the tutor finishes and sends when you pause. Tap to cut in. |
| **Tutor memory** | After a call, a Think argument or an explain-it-back answer, Claude writes up to three short notes about how you learn (misconceptions, what clicked, stated goals) and a three-sentence profile. Call, Think and the daily brief read them, along with the ideas you keep missing. You can see, delete, pause or wipe them on **Me**. Personal details are excluded by instruction, but that is not guaranteed. |
| **Daily brief** | One tap on **Learn** (or automatically once a day): Claude searches the web for three finance, economics or AI news stories from the last seven days and turns each into a card that teaches a concept, with a quiz and an action. It is labelled as web-checked, like other packs. |
| **Library and Me** | Search your ideas and notes, weak spots, review history, minutes per day and recall rates. |

## Where it works

| Feature | In Claude (artifact) | On GitHub Pages or any browser |
|---|---|---|
| Seed packs, quizzes, spaced repetition, library, progress | Yes | Yes |
| Progress synced across devices | Yes, in your private Claude storage | No, this browser only |
| Writing new packs, Deep dive, Think, Simpler, teach-back feedback, tutor memory | Yes | No (the buttons are hidden) |
| Daily brief | Only when the platform grants web search | No |
| Listen and Call (voice out) | Yes | No |
| Voice input (mic) | Chrome-based browsers and the Claude desktop app only. The Claude phone app may not support it: use your phone keyboard's mic instead. | No |

The page asks for each capability through `window.claude.use(...)` and hides whatever isn't available, so it never breaks outside Claude.

## How data is handled

This is technical hygiene, not a legal compliance statement.

| What | Where |
|---|---|
| Progress, saved ideas, notes, history | Your browser (`localStorage`, key `akili.v1`). In Claude, also your private per-user storage, which only you can read. |
| Text sent to the AI | Pack topics, the idea you are working on, your teach-back answers and what you say in Call go to Claude when you use those features. When a pack is web-checked, Claude runs the searches. The page itself sends nothing to any other service. |
| Tutor memory | Short notes and a profile in the same progress record (field `mem`), synced like the rest. To build them, Claude reads the transcript of the session that just ended. Turn memory off on **Me** to stop both the note writing and its use in prompts. |
| Voice | Speech-to-text and text-to-speech are done by the Claude platform. The page never records or stores audio. |
| Fonts, analytics, trackers, CDNs | None. System fonts only, one HTML file, no third-party requests (checked by `tests/static.test.mjs`). |

To wipe your data in a browser, clear the site's storage. To export, use **Me → Copy backup**.

## Accuracy

The 20 seed cards were written by hand but are not source-checked. Generated packs show whether they were checked against web
sources, how many, and a confidence level per card. All Swahili text is AI-written and has not been checked by a native speaker yet.

## Develop

```bash
npm install
npm test
```

`npm test` runs three suites in headless Chromium:

- `static`: no external fonts, scripts, stylesheets or keys in the page.
- `families`: packs stay together through jumps, queued packs, a language switch and a reload.
- `call`: Call mode against a stand-in Claude runtime, including a browser that refuses to start the mic automatically.

To view the page locally, open `index.html` in a browser or run `npm run serve`.

## Deploy

Turn on GitHub Pages in **Settings → Pages → Source: GitHub Actions**. Every push to `main` runs the tests and publishes `index.html`.
The Pages copy has no AI, voice or sync (see the table above). The full version stays the Claude artifact.

## History

Until December 2026 this repository held Daftari Concierge, a tool for a WhatsApp concierge test with small sellers. That code is still
in git history (commit `6131489`).
