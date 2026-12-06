# The Sandwich Carer — landing page

Eleventy static site: one landing page, plus All posts (`/posts/`) and All tools (`/tools/`) pages, and
Sam's moods (`/sam/`, not linked from the menu). No backend.
Deploys to GitHub Pages on every push to `main` (`.github/workflows/deploy.yml`), and again every
morning (`.github/workflows/daily.yml` starts the deploy), so posts saved ahead appear on their day.
GitHub switches scheduled workflows off after 60 days without a commit; re-enable it under Actions.

Live demo: https://djvp.github.io/sandwich-carer/

## Run it

```bash
# needs Node 22
npm install
npm run dev        # http://localhost:8080
npm run build      # writes _site/
```

## Add a post

One file per post in `src/posts/`, named `YYYY-MM-DD-short-name.md`. The landing page shows the
four newest; `/posts/` lists them all, filterable by topic. Front matter only, no body. A post
shows on the site from its date (Sydney time): the site rebuilds every morning, so a post saved
ahead appears on its day. The post studio shows every post straight away.

**The owner's way, in Claude chat:** a Claude Project with Claude's instructions
(`/studio/claude-instructions.md` on the live site, linked from `/studio/`) writes the post file
from a source and walks them through saving it on GitHub (Add file in `src/posts/`). The website
then makes the images (below). The instructions are built from `src/studio/claude-instructions.njk`
plus the starters in `templates/posts/`, so they always match the site; keep the rules in that
file in step with `CLAUDE.md`.

The easy way: copy the starter for its type from `templates/posts/` (one per type, every field
explained, with its character limit). The bare minimum looks like this:

```yaml
---
title: Short name for the archive
date: 2026-10-21
category: disability        # disability | ageing | mental-health
type: tip                   # breakdown | translation | howto | hottake | tip | realtalk
sam: chuffed                # optional: which Sam (see /sam/); leave out for the usual one, none to hide him
headline: The big line on the tile.
text: The smaller line under it.
url: "https://instagram.com/p/..."   # the original post; empty = preview note
---
```

Fields by `type`:

| type | website tile | adds for the Instagram images |
|---|---|---|
| `breakdown` | `subtitle`, `issue`, `lights` (list of `level: useful/watch/buried` + `text`) | each light's `detail`, `means`, `take`, `source` |
| `translation` | `jargon`, `meaning` | `points`, `next`, `source` |
| `howto` | `headline`, `text`, `issue` | `steps` (each `title`, `text`, optional `jargon`), `checklist`, `source` |
| `hottake` | `quote` | |
| `tip` | `headline`, `text` | `source` |
| `realtalk` | `headline`, `text` | |

Every type also takes `caption`: the words pasted under the images (exported as `caption.txt`).
In `means` and `take`, `~~two tildes~~` strike a word through.

Every post in `src/posts/` is marked SAMPLE (set in `src/posts/posts.11tydata.json`). Set
`"sample": false` there once the posts are real.

## Make the Instagram images

Every post is also drawn as its Instagram images: portrait feed slides (1080×1350, Instagram's 4:5)
in carousel order, plus a tall Story frame (1080×1920). See them all at `/studio/` (the Post studio,
not linked from the menu). A slide outlined in red has too much text, or something to fix: a red
banner across the top says what (a missing field, an unknown topic or type, or a `[placeholder]`
still in a real post).

```bash
npm run export                    # every post
npm run export -- plan-review     # only posts whose file name contains "plan-review"
```

**On the live site they're made for you.** After every deploy, GitHub Actions runs the export for
every post dated in the last 14 days or later (and the samples): `--recent 14 --zip`. Each post's
page in the studio (`/studio/<file name>/`) then has a Download box: a zip of everything, each
image, the caption, and on phones a button that saves the images to Photos or shares them to
Instagram. A post with anything red gets no images until it's fixed.

Locally, the images land in `exports/<file name>/` (`feed-01.png`, `feed-02.png`, … and `story.png`) next to
the post's `caption.txt`. Upload the feed slides in order and paste the caption; share `story.png`
to your Story and add the link sticker in its empty lower third. The export needs Google Chrome
(or Chromium, Edge or Brave; set `CHROME_PATH` to use another). It saves the images either way, but
fails, naming the slide, if any slide is outlined in red or a real post's caption still has
`[brackets]` in it.

Blank starter posts for every type are in `templates/posts/`: copy one into `src/posts/`, rename it
`YYYY-MM-DD-short-name.md` and fill it in. The comment on each field gives its character limit.
Sample posts carry a "Sample · not for posting" ribbon; the starter templates set `sample: false`.
A field longer than its limit gets an amber note in the studio and a line in the export: it fits
(or the slide would be red), but it may look crowded. The limits the studio checks live in
`src/_data/charLimits.json`; keep them in step with the starters' comments.

## Wire up the real links

Everything that isn't built yet is a facade: the click shows a "Preview" note instead of a dead link.

- `src/_data/site.json` → `links.shop`, `links.facebook`, `links.instagram`, `links.tiktok`,
  `contact` (the email for buyers' questions). Facebook, Instagram and TikTok show as logos in the
  header and footer (`src/_data/socials.json`); each one is a preview note until its link is set.
  A post's "View post" goes to its `url`, else the Instagram page, else the Facebook page.
  Set `"preview": false` to remove the PREVIEW pill in the nav.
- `url` and `repo` in `site.json` go into Claude's instructions (the studio and GitHub links). On a
  custom domain, change `url` there and `PATH_PREFIX` in `.github/workflows/deploy.yml` (to `/`).
- `src/_data/tools.json` → per-tool store `url` (overrides the store link); `type` is `guide`,
  `checklist`, `template` or `script`. Set `samplePrice: false` once prices are real.
  `featured: true` shows a tool on the home page (keep three); every tool is on `/tools/`.
- Each post's `url` → the original Facebook/Instagram post.

## Where things live

- `src/index.njk` — the landing page; `src/posts.njk` and `src/tools.njk` — the All posts and All tools pages;
  `src/sam.njk` — Sam's moods; `src/guides-moved.njk` forwards the old `/guides/` address to `/tools/`
- `src/_includes/content/about.md` — the About text (plain Markdown, add to it any time)
- `src/_includes/partials/` — header, footer, post card, tool card, Sam (`sam-hero.njk` the animated hero,
  `sam-brand.njk` the live header Sam, `sam-defs.njk` the drawings for every mood)
- `src/_data/` — site links, topics (`categories.json`), post type labels, tools and tool types, Sam's moods
  (`samMoods.json`: names, animations, and the usual Sam for each post type), the hero's "what you'll find" list
- `src/assets/css/site.css` — design tokens and all styles
- `src/assets/js/site.js` — preview notes, Sam's moves, topic filter
- `src/_includes/slides/` — the Instagram templates: one file per family (`breakdown`, `translation`,
  `howto`, `single` for hot takes, tips and Looking after you, `story`), plus shared `_macros.njk`
  and `_end.njk`; styles in `src/assets/css/slides/`
- `src/studio/` — the Post studio pages, the post list the export reads (`manifest.njk`) and Claude's
  instructions (`claude-instructions.njk`); `scripts/export-posts.mjs` — `npm run export`
- `templates/posts/` — blank starter posts, one per type

Design source: `Main.dc.html` (core design canvas). Sam's geometry is the v1 core design.
