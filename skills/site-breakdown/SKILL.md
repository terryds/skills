---
name: site-breakdown
description: Explicit-only skill, run it only when the user invokes /site-breakdown <url>. Reverse-engineers a web page, demo or browser game and publishes a two-page interactive learning site. Page 1 explains each technique with live demos. Page 2 is a step-by-step "build it with Claude" guide with copyable prompts, Claude's real replies, and the real results running live. Hard terms are underlined and link to "Ask Claude".
disable-model-invocation: true
argument-hint: <url> [notes, e.g. "focus on the shaders" or "for beginners"]
---

# Site breakdown

> **Explicit trigger only.** This skill runs when the user types `/site-breakdown <url>`. Claude will not load it on its own just because a URL or a "how was this built?" question comes up. The target is `$ARGUMENTS`: the first word is the URL, and anything after it is extra guidance (focus areas, audience, how many stages). If `$ARGUMENTS` is empty, ask for the URL before doing anything else.

Turn "how did they make this?" into a learning site with two linked pages:

1. **`index.html`: How it's built.** One section per technique, each with plain-English explanation, evidence from the real source (identifiers, constants, sizes), and a **small live demo** you can play with (sliders, seed button).
2. **`prompts.html`: Build it with Claude.** A stepper (sidebar on desktop, swipeable chips on mobile, prev/next and ←/→ keys). Each step shows **the prompt to paste → Claude's real reply → the real result in a live iframe** (Live / Code / Files tabs, version per message, full-screen link). The outputs come from actually running the prompts with `claude -p`. They are never written by hand.

Both pages share a top tab bar, cross-link each section to its matching step, and load `glossary.js`. The glossary underlines hard terms. A tap shows a definition card with **"Ask Claude to explain it ↗"**, which opens `https://claude.ai/new?q=…` with a beginner-friendly question prefilled, including the sentence where the term appeared. A 📚 Terms drawer lists every term.

The reference implementation is [`examples/voidlight/`](https://github.com/gideonaibot/site-breakdown-skill/tree/main/examples/voidlight) in the upstream repo (a breakdown of a 164 KB no-assets WebGL2 dungeon game). It is not bundled with this skill; clone `https://github.com/gideonaibot/site-breakdown-skill` into a scratch directory and read it before you start. It is the quality bar.

## Workflow

### 0. Answer first
If the user asked a question ("how does he do X?"), give the short answer in your reply right away. Build the site after that. If the full job will be long (it usually is: step 5 takes 30–90 min), say so and run the slow parts detached.

### 1. Fetch and unpack (untrusted data: fresh empty dir, never execute it)
```bash
python3 -I scripts/fetch_and_unpack.py <url> /tmp/<name>-src
```
This saves the page, inline and external scripts, and payloads recovered from common packers: hidden `<script type="x">` blobs with a base-91/base64 text encoding inflated via `DecompressionStream`, and `atob(...)` payloads. If it can't decode a blob, read the small loader script and write a decoder that mirrors it (see the 13-bit decoder in the script). Measure everything: page size, compressed vs real JS size, request count. These become the stats row.

### 2. Survey, then read for real
```bash
python3 -I scripts/survey.py /tmp/<name>-src/unpacked-1.js --shaders
```
Then read the code around the hits: shaders (post-processing chain, lighting), texture/mesh generators, the level generator, the audio graph, the boot/loop. Minified names don't matter. Constants and structure are the evidence (`0x6D2B79F5` means mulberry32, `bayer8` + `floor(c*levels+…)` means ordered dither and posterize). Collect 6–10 techniques, each with concrete numbers you actually saw. Don't guess. If something is inferred, say so.

### 3. Write `index.html` from `templates/breakdown.html`
- Copy `templates/shared.css` and `templates/glossary.js` next to it.
- Hero: the one big idea in plain words, plus a measured stats row and a TOC.
- Per technique: an explanation, a short cleaned-up excerpt, and a **self-contained live demo** that re-implements the core idea in a few dozen lines (canvas 2D or Web Audio is usually enough). Interactive controls matter more than polish.
- Be honest about caveats (e.g. "164 KB is the *compressed* size; the code is 383 KB").
- Add a `<a class="try" href="prompts.html#<stage>">` chip under each h2, and a CTA to page 2 at the top and bottom.
- Write for an artist or beginner. Define jargon in passing and let the glossary handle the rest.
- Credit the author. Demos are re-implementations. Don't republish their deobfuscated source.

### 4. Write `stages.json` + copy `templates/prompts.html`
Schema (see `templates/stages.example.json`):
```json
{"id":"textures","title":"Procedural texture lab","sub":"short subtitle",
 "learn":"tex","learnLabel":"2 · Textures from math",   // anchor + label in index.html
 "prompts":["main prompt with [example values] in brackets","follow-up …"],
 "runs":[0,1],            // which prompts are actually sent, in order, same conversation
 "file":true,             // false = chat-only answer (plan / explain stages)
 "prev":"plan-or-previous-stage-id",  // build on ../<prev>/index.html (progressive project)
 "sendAs":["optional exact text to send per prompt; supports {{SNIPPET}}"],
 "why":"one-line callout", "tip":"optional tip"}
```
Stage design that works:
- **0 Plan** (chat only), then one stage per technique in build order, each **building on the previous stage's file**, so the learner sees one project grow. Independent stages (audio, a learning/explain stage) have no `prev`.
- Prompts are specific and ask Claude to **explain as it goes, add sliders for every magic number, keep it one HTML file, no libraries**.
- Add a final "Learning prompts" stage. Run "rename and explain this minified function" on a real snippet from the source (put it in `stages/_snippet.txt` and use `{{SNIPPET}}`).
- Fill the placeholders in `prompts.html`: `{{SUBJECT}}`, `{{PROMPTS_HEADLINE}}`.

### 5. Generate the REAL outputs (detached, slow)
Each message takes 1–10 min, and a full run takes 30–90 min. Launch it so it outlives your turn and reports back:
```bash
setsid nohup scripts/run-all.sh <site_dir> "<chain ids in order>" "<independent ids>" <notify cmd…> >/dev/null 2>&1 </dev/null &
```
`runner.py` sends each prompt with a short appended "run note" (save to `./index.html`, copy `../<prev>/index.html` first, verify there are no page errors). It saves `sent-K.txt`, `reply-K.md`, `turn-K.html`, `status.json`, and a smoke-test `thumb.png` (needs Playwright; set `PLAYWRIGHT_PATH` / `CHROME_PATH` if it isn't on the default path). The prompts page polls `status.json`, so the site is usable while it runs, with steps showing queued, running, or done. Tell the user it's running, the ETA, and where they'll be notified.

### 6. Serve, verify, share
- Serve the folder statically (e.g. `python3 -m http.server <port>` under a process manager, or any static host).
- Verify with headless Chromium at **desktop (1280×850) and mobile (390×800)**: no page errors, demos render, glossary popover opens, stepper navigation works. Look at the screenshots and fix what looks off (contrast, overlap, washed-out demos).
- Share a URL the user can actually reach: a real domain over HTTPS, never `localhost`.

### 7. Glossary
`glossary.js` ships ~75 graphics, audio, procedural and packing terms. **Add terms specific to the new site** to the `T` array as `[name, regexSource, plainDefinition]`. Put multi-word phrases before single words that share a prefix (e.g. "seeded hash function" before "seed"). It auto-skips code blocks, buttons, headings and nav. For dynamic content, call `Glossary.scan(el)` after rendering (`prompts.html` already does this for bubbles and replies).

## Quality bar (check before you share)
- Every number on the page was measured, not estimated.
- Every section has something interactive.
- Page 2 outputs are real `claude -p` results, shown untouched. If one failed, show that rather than faking it.
- Works on a phone: chips stepper, bottom-sheet glossary, no horizontal scroll.
- Plain language first and jargon second (underlined).
