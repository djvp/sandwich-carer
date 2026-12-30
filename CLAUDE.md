# The Sandwich Carer

Website for The Sandwich Carer: plain-English posts and tools (guides, checklists, templates and
scripts) on disability, ageing and mental health support, written for carers. Built by
Diego (Clintel Systems).

Eleventy static site. A push to `main` deploys to GitHub Pages in about a minute
(`.github/workflows/deploy.yml`). Live: https://djvp.github.io/sandwich-carer/

## Commands

- Needs Node 22. On Diego's Mac `/usr/local/bin/node` is v16 and fails; use
  `/Users/admin/.nvm/versions/node/v22.16.0/bin` first on `PATH`.
- `npm run dev` serves http://localhost:8080 with live reload. `npm run build` writes `_site/`.

## Everyday jobs

Field-by-field details for posts and tools are in `README.md`.

- **Add a post:** one front-matter-only file in `src/posts/`, named `YYYY-MM-DD-short-name.md`.
  `category` is `disability`, `ageing` or `mental-health`. Set `url` to the Facebook or Instagram
  post once it exists. The four newest posts show on the home page automatically, each from its
  date (Sydney time; the site rebuilds every morning).
- **The owner posts with the post maker** (`/maker/`): she picks the kind, topic, design and Sam,
  fills in the words or pastes what her Claude Project wrote (it follows
  `/studio/claude-instructions.md`, built from `src/studio/claude-instructions.njk` plus the
  starters), makes the images, posts them, and emails the post file. Save it in `src/posts/` under
  its own name (from a phone it arrives as `<file name>.txt`: make it `.md`; the same name replaces
  a changed post; the note line `# <file name>.md` after its first `---` is that name, even when the
  post comes pasted into an email), check `/studio/<file name>/`, and push after the usual check. She asks by email
  to remove a post. When a rule here about posts, captions, voice or accuracy changes, change it in
  `claude-instructions.njk` too. The maker draws with the site's own slide templates; when a
  template's slides or "Fix this" messages change, change `src/assets/js/maker/fields.js` to match.
- **Designs:** a post picks one with `design:` (`src/_data/designs.json`, styles in
  `src/assets/css/slides/designs.css`); `classic` is the default. Designs change colours and
  decoration only, never sizes or positions, so the character limits hold in all of them.
- **Pick Sam for a post:** add `sam:` with a mood name from `src/_data/samMoods.json` (calm, chuffed,
  talking, side-eye, gobsmacked, over-it), or `none` to leave him off. Without it the post gets the
  usual Sam for its type. The moods are shown at `/sam/`. Side-eye is for jargon and policies, never
  for a post about a person.
- **Make a post's Instagram images:** start from the starter for its type in `templates/posts/` (every
  field's character limit is in its comments) and save it as the post. Check `/studio/<file name>/`:
  red means too much text (cut words, never shrink type) or something to fix (the banner says what).
  Then `npm run export -- <file name>` writes `exports/<file name>/` (feed PNGs at 1080×1350,
  `story.png`, `caption.txt`) and exits 1 if anything is red. Show the user the images before
  anything goes up. Online, the deploy does this itself for posts dated in the last 14 days or later.
- **Write a caption:** hook first, under 125 characters (all people see before "more"); say what the
  source says, then "here's what we'd do"; spell out acronyms; no emoji (the 🟢 🟡 🔴 lights in an
  update are the one exception); no promise of when the next post is coming; then
  `Source: <source>. General information, not advice for your situation.`, a save or share line,
  and `#Carers` plus the topic tag (`#Disability`, `#AgedCare` or `#MentalHealth`) and at most one more.
- **Add a tool:** one entry in `src/_data/tools.json`. `type` is `guide`, `checklist`, `template` or
  `script`; `url` is the product's store link. `featured: true` puts it on the home page; keep three
  featured, one per topic where possible.
- **Edit the About text:** `src/_includes/content/about.md`, plain Markdown. The three panels under
  it (Independent, Unaffiliated, Not advice) are in `src/index.njk`.
- **Real links:** `src/_data/site.json`, including `contact` (buyers' questions) and the Facebook,
  Instagram and TikTok links (their logos show a preview note until set). Set `"preview": false` at
  launch to remove the Preview badge, and `"sample": false` in `src/posts/posts.11tydata.json` once
  the posts are real. On a custom domain, change `url` in `site.json` and `PATH_PREFIX` in
  `.github/workflows/deploy.yml`.

## Before publishing

Run the dev server and show the user the change. Commit and push only after they say yes.

## Accuracy

Every post comes from a source the user gave you. Never invent figures, dates, page numbers,
quotes or eligibility rules. If the source doesn't say it, leave it out and ask. Link or name the
source so a reader can check it.

## Anonymity

The owner stays anonymous: Sam is the face of The Sandwich Carer, and the About text says "we".
Never put the owner's name, personal email or phone number in the site, this repo, commit messages,
captions or images. Buyers' questions go to `contact` in `src/_data/site.json`.

## Voice

- Plain English: warm, direct, occasionally funny. "Here's what we'd do" over "here are your options".
  Analogies over acronyms. Never make the reader feel uninformed.
- Spell out every acronym the first time it appears. Australian spelling.
- The edge (strikethrough, stamps, Sam's side-eye) lands on jargon, policies and forms, never on a
  person: not a planner, a worker or a family.
- Not legal, financial or medical advice. Say what the source says; don't promise anyone an outcome.

## Post types

| type | label on the tile | what it is |
|---|---|---|
| `breakdown` | What they just said | an update, flagged USEFUL / WATCH / BURIED |
| `translation` | What they said / What it means | one line of jargon, struck out and translated |
| `howto` | How not to stuff this up | step by step through a big moment |
| `hottake` | Hot take | an honest opinion; Sam talks on the tile |
| `tip` | Did you know? | one tip most people miss |
| `realtalk` | Looking after you | self-care, burnout and bureaucracy |

## Ask before changing

The design (colours, fonts, layout, Sam's drawing), the three topics, the post type names and the
word "Tools" were agreed with the owner. Don't change them as a side effect of another job.
