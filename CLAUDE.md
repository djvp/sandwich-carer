# The Sandwich Carer

Website for The Sandwich Carer: plain-English posts and tools (guides, checklists, templates and
scripts) on disability, ageing and mental health support, written for carers. Built by
Diego (Clintel Systems).

Eleventy static site. A push to `main` deploys to GitHub Pages in about a minute
(`.github/workflows/deploy.yml`). Live: https://sandwichcarer.com/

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
  starters), makes the images, posts them, and puts the post live with Claude Code (see "Working with
  the owner") or emails the post file. Save it in `src/posts/` under
  its own name (from a phone it arrives as `<file name>.txt`: make it `.md`; the same name replaces
  a changed post; the note line `# <file name>.md` after its first `---` is that name, even when the
  post comes pasted into an email), check `/studio/<file name>/`, and push after the usual check. She takes
  a post down with Claude Code, or asks by email. When a rule here about posts, captions, voice or accuracy changes, change it in
  `claude-instructions.njk` too. The maker draws with the site's own slide templates; when a
  template's slides or "Fix this" messages change, change `src/assets/js/maker/fields.js` to match.
- **Designs:** a post picks one with `design:` (`src/_data/designs.json`, styles in
  `src/assets/css/slides/designs.css`); `classic` is the default. Designs change colours and
  decoration only, never sizes or positions, so the character limits hold in all of them.
- **Facebook and Instagram:** when `autoPost` is `true` in `src/_data/site.json`, a post dated today goes
  on both by itself a few minutes after it goes on the website, and a post dated ahead goes out on its
  morning. It never goes twice. `social: false` in a post keeps it off both; a filled-in `url` means it was
  posted by hand, so it's left alone. When `autoPost` is `false`, posting is by hand. README, "Automatic
  posting", has the setup and what to do if one fails. Never ask for or accept Meta's key in a chat.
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
  `Source: <source>. General information, not advice for your situation.` (without the Source part if a
  Hot take or Looking after you post states no facts), a save or share line,
  and `#Carers` plus the topic tag (`#Disability`, `#AgedCare` or `#MentalHealth`) and at most one more.
- **Add a tool:** one entry in `src/_data/tools.json`. `type` is `guide`, `checklist`, `template` or
  `script`; `url` is the product's store link. `featured: true` puts it on the home page; keep three
  featured, one per topic where possible.
- **Privacy page:** `src/privacy.njk`. Every line must stay true: update it in the same change as
  anything that handles people's details (visitor stats, an email sign-up form, the shop).
- **Edit the About text:** `src/_includes/content/about.md`, plain Markdown. The three panels under
  it (Independent, Unaffiliated, Not advice) are in `src/index.njk`.
- **Real links:** `src/_data/site.json`, including `contact` (buyers' questions) and the Facebook,
  Instagram and TikTok links. The site is live (`"preview": false`): a tool with no store link says
  "Coming soon", and a social logo or "View post" with no link is left out until its link is set.
  The domain is set in the repo's Pages settings and as `url` in `site.json`; its DNS is at
  Crazy Domains.

## Working with the owner

Diego works from `/Users/admin/sandwich-carer` on his Mac. Anywhere else (claude.ai/code, another
computer), assume you're helping the owner. She isn't technical: one step at a time, plain words, no
Git terms. She pastes, attaches or links something and says "put this live". You do the rest.
She can change anything on the site, not just posts: her yes is enough, and nothing waits for Diego.

**1. Get the whole thing.** For a Claude artifact link, open it if you can. If you can't, ask her to
copy its text into the chat or download it and attach it. Never guess at what you can't see.

**2. Check it for private details, before writing anything.** Her name, or anything that could identify
her family, a client or anyone else: names, NDIS numbers, addresses, letters, photos. If you find
any, say what they are, offer to take them out, and carry on once she agrees. "Mum" or "my brother"
with no name is fine.

**3. Work out what it is.** Choose the post type and topic yourself and say which you chose: she can
change them. Only ask when you can't tell a post from something to sell or a web page.

| She gives you | What you do |
|---|---|
| A finished post file (starts with `---`) | Save it in `src/posts/` under its own file name, words unchanged |
| An artifact, notes or a draft for a post | Write the post from the starter for its type in `templates/posts/`, following Accuracy, Voice and "Write a caption" |
| A change to a post, or a post to take down | Edit or delete that one file |
| A tool to sell (guide, checklist, template, script) | Never put the file itself in this repo: everything here is public, so it would be free to anyone. Add only its entry in `src/_data/tools.json`, with "Price to be confirmed" if she hasn't set a price. The file itself goes in her store |
| A web page, or a change to the site's text, links, design or code | Rebuild it with the site's own templates and styles. Never paste an artifact's HTML, scripts or fonts in. For a new page, ask her where it should be linked from |

With no day given, a post goes up today, Sydney time (`TZ=Australia/Sydney date +%F`). If she tells her
own story as "I", ask whether to keep "I" or make it "we".

**4. Check it works.** Use Node 22: `npm ci`, then `npm run build`. A passing build doesn't check for too
much text. For any new or changed post, also run `npm run export -- <file name>`, which fails if
anything is red. If it can't run (no Chrome, or the fonts didn't load), count every field against the
limits in its starter instead. Red must be fixed: if the words are hers, suggest a shorter version and
let her choose. For anything on a web page, open the built page in Chrome and look at it too.

**5. Show her, in the chat.** This replaces the dev server step in "Before publishing".

- **A post:** the headline, the words, the caption, the type and topic, and the day it will show, with
  its images from `exports/<file name>/` if you can show pictures. If `autoPost` is on, say it will go on
  Facebook and Instagram too, and that an Instagram post can only be deleted by hand. Ask "Shall I put it live?"
- **Anything else:** what will change and on which pages, before and after, with a picture of the page if
  you can show one. Say so if it changes the look of the whole site, or could stop the site or the post
  maker working. Ask "Shall I put it live?"

Wait for a yes.

**6. Send it.** Commits must not carry her name or email. Before committing, look at `git config
user.name` and `user.email`. Unless they're "The Sandwich Carer" or "Claude" with a noreply address, set
them for this repo to "Claude" and `noreply@anthropic.com`. Keep her name out of branch names and
pull requests too.

Commit, get the latest `main`, build again if that brought anything in, and push to `main`. Do this for
every kind of change. If the push is refused, open a pull request and walk her through pressing "Merge
pull request" herself: nobody has to approve it. Never force-push.

**7. Tell her what happened.**

- **A post:** it's on the home page and at /posts/ about a minute after the push, or on the morning of
  its date if that's later. Give her the link to /posts/. Its Instagram images are at
  `/studio/<file name>/` a few minutes after that. If `autoPost` is on, it's on Facebook and Instagram a
  few minutes later too.
- **Anything else:** it's live about a minute after the push. Give her the link to the page. If you can,
  check that the deploy finished; if it failed, the site stays as it was, so fix it or undo the change.

**If she says "undo that":** undo the last thing she asked for in this chat, and nothing else. Say what
will change and wait for a yes. Then revert that commit and push to `main`. If it was a post that's already
on Facebook or Instagram (`src/_data/socialPosts.json`), tell her to delete it there herself. If you're not sure what
"that" is, ask. If something is broken and you can't fix it, or it's about the domain or GitHub's
settings, tell her to contact Diego.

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
