# AI Telepathy

A mobile-first PWA that looks and behaves like the ChatGPT app, for performance. The name
is set in Dashboard → Chat (default "ChatGPT"). This is a magic prop, not an OpenAI product. There is no AI
behind it: every answer comes from a deterministic engine driven by your secret signals.

A standalone app with its own repository (separate from Notes Force).

```
npm install
npm run dev       # http://localhost:5192   (dashboard: /#performer)
npm test          # engine tests (cards, numbers, lists, routing)
npm run build     # production build in dist/ (static files, offline-capable)
```

## The two effects

### AI Card Telepathy
You ask the "AI" what card the spectator is thinking of. The opening phrase signals the suit;
one keyword after it signals the value.

| Opening phrase | Suit |
| --- | --- |
| “Hey chat” / “Chat” | ♣ Clubs |
| “Hey ChatGPT” / “ChatGPT” | ♠ Spades |
| “Hey, quick question” / “Quick question” | ♥ Hearts |
| “Hey, super quick question” / “Super quick question” | ♦ Diamonds |

| Value | Keyword | Example |
| --- | --- | --- |
| A | able | Are you **able** to tell me their card? |
| 2 | try | Can you **try** to identify their card? |
| 3 | tell | Could you **tell** me their card? |
| 4 | favor | Would you do me a **favor** and identify their card? |
| 5 | find | Can you **find** out what card they're thinking of? |
| 6 | best | Can you take your **best** guess at their card? |
| 7 | reveal | Can you **reveal** their card? |
| 8 | identify | Can you **identify** the card they're thinking of? |
| 9 | name | Can you **name** their card? |
| 10 | think | Can you **think** of the card they're thinking of? |
| J | just | Can you **just** tell me their card? |
| Q | question | Can I ask you a **question** about their card? |
| K | know | Do you **know** their card? |

“Hey, quick question, could you tell me their card?” → Three of Hearts. The AI “thinks”, then
talks the spectator through a slow visualisation (“Focus on the card… imagine it in front of
you… ah, I see it”) **without naming the card**, then generates the illustration: the robot
holding the card, with the bald, bearded magician locked in a cell behind it. Edit the patter
in Dashboard → Cards; `[pause 2]` on its own line stops the typing for 2 seconds, and `{card}`
names the card if you ever want it said. Under the image, Share opens the share sheet and Save
downloads it (on iPhone, Save opens the share sheet: choose “Save Image” for Photos).

Rules:
- The opening phrase must start the prompt. The “question” inside “Hey, quick question” is
  part of the opening and never counts as Queen.
- **tell** and **identify** are low priority: they count only when no other keyword is
  present, so “Can you just tell me…” = Jack and “…favor and identify…” = 4.
- Keywords match whole words: “think” is 10, but “thinking” matches nothing.
- A missing opening, a missing keyword, or two keywords of equal priority never produce a
  guess. The AI asks you to try again.

Every cue is editable (Dashboard → Cards), and the self-test checks all 52 cards.

### AI Prediction
Ask for a list; the force item lands at the spectator's number.

- **Hidden digits:** start the prompt with the number: “23 give me a list of fruits”. The
  chat shows only “Give me a list of fruits”.
- **Cue words:** one tens word + one units word: “Give me a **simple** list of fruits **today**” = 2|3 = 23.
  Defaults, tens 0–9: quick, short, simple, random, fun, complete, big, good, new, full.
  Units 0–9: please, thanks, now, today, here, again, for me, for us, real fast, if you can.

The category is named openly (fruits, animals, cities, US states, foods, or your own). The
list length is the category's maximum number. Each category has an **active force item**; a
force item can also have its own secret cue word (“tasty” = Banana).

**Endings** (per category):
- *Mentalism:* image ending off. The list is the reveal.
- *Extraction:* image + extraction on. After the list, ask for an image (“Can you make an image
  of number 23?”). Tap it to open full screen, then drag the object with a finger: it lifts
  out of the picture (or fades, see Settings) while you produce the real one.

Upload two photos per object in Dashboard → Images: **full** and **empty**, same size,
framing and lighting (use a tripod). The built-in orange pair lets you rehearse straight away.

## App icon
The icons are made from `branding/logo.webp` (black logo on a transparent background):
white background, rounded corners, plus a white version of the logo in the side menu.
To change it, replace that file (any transparent PNG/WebP works) and run:

```
npm run icons -- branding/logo.webp      # add --background black for a dark tile
npm run build
```

The iPhone Home Screen icon is saved square because iOS rounds it itself (transparent
corners would turn black). If the app is already on the Home Screen, delete it and add it
again so iOS picks up the new icon. `npm run icons` with no file restores the original mark.

## Performer controls
- **Open the dashboard:** press and hold the menu button (top left) for 1 s. Configurable,
  optional passcode. On a computer, add `#performer` to the address.
- **Covert pre-load:** type `QH` / `10s` / `queen of hearts`, or a number like `23`, in the
  message box and **press and hold send**. Nothing is sent; the next card or list prompt uses
  it. That lets the spectator type the question themselves.
- **Manual override** (Settings): set the next card, number and/or force item.
- **Testing mode** shows the decode result under each prompt. Turn it off to perform.
- **New chat** (compose button) resets the conversation. Pending pre-loads stay armed.
- **Backup:** export/import settings, codebook and images as one JSON file. The codebook
  lives in that data, so it can change without rebuilding the app.

## Installing on iPhone
Push this repository to GitHub and enable Pages (Settings → Pages → Source: GitHub Actions);
the included workflow tests, builds and publishes it. Any HTTPS static host serving `dist/`
also works. Open it in Safari → Share → **Add to Home Screen**. It runs full-screen and works offline
after the first load. All data stays on the device (IndexedDB).

## Architecture
| Folder | Responsibility |
| --- | --- |
| `src/engine` | Pure TypeScript, no UI: card and number decoders, list generation, prompt router. |
| `src/domain` | Data types, defaults, item pools. |
| `src/art` | Built-in SVG art: 52 card reveals and the demo orange pair. |
| `src/storage` | IndexedDB (settings, conversation, images), image measuring/resizing. |
| `src/state` | Store and actions. |
| `src/chat` | Audience-facing chat UI, streaming text, image generation, viewer, extraction. |
| `src/performer` | Hidden dashboard. |
| `src/shared` | Small helpers (random numbers, long-press, keyboard viewport, passcode). |

## Known limits
- The Stop button skips straight to the end of the current answer instead of cutting it off,
  so an accidental tap never ruins a list.
- Starting a list prompt with a number (“50 fruits…”) while hidden digits are on is read as
  the secret number.
- “Lift” extraction cuts the object out where the two photos differ, so a cast shadow
  travels with it. Shoot the empty photo carefully.
- Real-device checks still needed: keyboard behaviour on iOS, long-press gestures, drag feel.
