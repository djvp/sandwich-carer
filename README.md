# The Sandwich Carer — landing page

Eleventy static site: one landing page, plus All posts (`/posts/`) and All tools (`/tools/`) pages, and
Sam's moods (`/sam/`), the Post studio (`/studio/`) and the post maker (`/maker/`), none of them
linked from the menu. No backend.
Deploys to GitHub Pages on every push to `main` (`.github/workflows/deploy.yml`), and again every
morning (`.github/workflows/daily.yml` starts the deploy), so posts saved ahead appear on their day.
GitHub switches scheduled workflows off after 60 days without a commit; re-enable it under Actions.

Live: https://sandwichcarer.com/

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

**The owner's way:** she makes each post in the post maker (below), often from what her Claude
Project wrote, and emails the post file to be put on the website. The Project follows Claude's
instructions (`/studio/claude-instructions.md` on the live site, linked from `/studio/`), built
from `src/studio/claude-instructions.njk` plus the starters in `templates/posts/` and the designs,
so they always match the site; keep the rules in that file in step with `CLAUDE.md`.

The easy way: copy the starter for its type from `templates/posts/` (one per type, every field
explained, with its character limit). The bare minimum looks like this:

```yaml
---
title: Short name for the archive
date: 2026-10-21
category: disability        # disability | ageing | mental-health
type: tip                   # breakdown | translation | howto | hottake | tip | realtalk
sam: chuffed                # optional: which Sam (see /sam/); leave out for the usual one, none to hide him
design: classic             # optional: classic | paper | ink (colours only); leave out for classic
headline: The big line on the tile.
text: The smaller line under it.
url: "https://instagram.com/p/..."   # the original post; empty = no "View post" link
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

Posts are real unless their own file says `sample: true` (a sample stays off the live site).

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

## Automatic posting

With `"autoPost": true` in `src/_data/site.json`, a post goes on Facebook and Instagram by itself, a few
minutes after it goes on the website: its feed images with the caption, then its Story (with no link
sticker: Meta doesn't let apps add one). A post saved ahead goes out on its morning.

- **What goes:** posts dated today or yesterday (Sydney time), with nothing red. Left alone: samples, a
  post with `social: false`, and a post whose `url` is filled in (somebody posted it by hand).
- **Never twice:** `src/_data/socialPosts.json` records each post on each place. The website's "View
  post" uses the links in it. Editing a post on the website doesn't change what's already on Facebook or
  Instagram, and Instagram posts can only be deleted by hand.
- **If something fails,** an issue is opened for `djvp`, saying what to do. A clear refusal is tried
  again at the next deploy. If Meta's answer was lost, the entry stays `"started"` and isn't tried again:
  look at the account, then delete that entry (to try again) or set it to `{ "status": "done" }`.
- **Files:** `scripts/post-social.mjs`, `.github/workflows/social.yml` (started by `deploy.yml`).
  `npm run test:social` tests it against a pretend Meta.

### Setting it up

It needs a Facebook **Page** (Meta doesn't let apps post to a personal profile) with a professional
Instagram account linked to it. Meta moves its menus around, so names may differ a little.

1. At developers.facebook.com, signed in as somebody who runs the Page, create an app of the Business
   type. It never needs App Review: it only posts to accounts its own people run.
2. In the app's settings, set the privacy policy to https://sandwichcarer.com/privacy/ and switch the app
   to **Live**. In Development mode, only the app's own people can see what it posts.
3. In the Graph API Explorer, choose the app, then get a **User token** with `pages_show_list`,
   `pages_read_engagement`, `pages_manage_posts`, `instagram_basic`, `instagram_content_publish` (and
   `business_management` if the Page is in a business portfolio). Pick the Page and the Instagram account.
4. Open that token in the Access Token Debugger and press **Extend**. Put the extended token back in the
   Explorer and run `me/accounts`: the Page's own `access_token` is the key. It has no end date, but
   stops working if that person changes their password or removes the app.
5. Save the key, pasting it when asked: `gh secret set META_PAGE_TOKEN -R djvp/sandwich-carer`. Never put
   it in a file, a chat or an issue.
6. Set `links.instagram` in `site.json` (posting only goes to that account). Run Actions → Post to
   Facebook and Instagram, on **check**: it names the two accounts and posts nothing.
7. Set `"autoPost": true` and push.

## Post maker

`/maker/` (linked from the post studio) is where the owner makes a post: she picks the kind,
topic, design and Sam, then fills in the words, pastes what her Claude Project wrote, opens a post
file, or starts from a published post. The images change as she types, red where something needs
fixing. When nothing is red she makes the images in the browser (the same feed PNGs, `story.png`
and `caption.txt` as the export, as a zip, or on a phone straight to Photos or Instagram), posts
them, and puts the post live: "Copy the post", then "Open Put it live" (her Claude at claude.ai/code,
following "Working with the owner" in `CLAUDE.md`). If that isn't working she emails the post file:
on a phone, "Share the post file" opens the share sheet with it as `<file name>.txt` (phones won't
share `.md`); on a computer, "Download the post file" saves `<file name>.md` to attach.

It draws with the site's own templates: `src/maker/slide-templates.11ty.js` precompiles
`src/_includes/slides/` for nunjucks-slim in the browser, with the same filters
(`src/assets/js/slide-filters.js`, also used by `eleventy.config.js`) and red checks
(`src/assets/js/slide-check.js`) as the studio. Page: `src/maker/index.njk`; scripts:
`src/assets/js/maker/`; styles: `src/assets/css/maker.css`. Its form,
`src/assets/js/maker/fields.js`, follows the starters' fields and each template's slide order and
"Fix this" messages: change it when they change.

**A post file she sends goes live** like any post: save it in `src/posts/` under its own name
(rename a `.txt` from a phone to `.md`). Its name is also its first line after `---`, a note
the site skips (`# 2026-11-03-plan-review-tips.md`), so a post pasted into an email still has it.
A changed post keeps its file name, so it replaces the old file. On GitHub: open `src/posts`, then Add file > Upload files, drop it in and commit. Or ask
Claude Code to add it and push. It shows on the site from its date. To remove a post she asks;
delete its file.

**Designs:** a post picks one with `design:`; `classic`, the default, is the original look. To add
or change one, edit its entry in `src/_data/designs.json` (`name` and `note` show in the maker's
picker; `themes` gives each slide role a colour theme from `src/assets/css/slides/base.css`) and
its styles under `.design-<key>` in `src/assets/css/slides/designs.css`. Change colours and
decoration only, never sizes or positions, so the character limits hold. A new design shows in the
maker and Claude's instructions by itself; add it to the design list in each starter in
`templates/posts/` too.

## Wire up the real links

- `src/_data/site.json` → `links.shop`, `links.facebook`, `links.instagram`, `links.tiktok`,
  `contact` (the email for buyers' questions). Facebook, Instagram and TikTok show as logos in the
  header and footer (`src/_data/socials.json`); each one is left out until its link is set.
  A post's "View post" goes to its `url`, else the Instagram page, else the Facebook page.
  The site is live (`"preview": false`): a tool with no store link says "Coming soon", and a logo or
  "View post" with no link is left out. `true` brings back the PREVIEW pill and the preview notes.
- `url` in `site.json` goes into Claude's instructions (the post maker link). The
  domain itself is set in the repo's Pages settings, with its DNS at Crazy Domains.
- `src/_data/tools.json` → per-tool store `url` (overrides the store link); `type` is `guide`,
  `checklist`, `template` or `script`. Set `samplePrice: false` once prices are real.
  `featured: true` shows a tool on the home page (keep three); every tool is on `/tools/`.
- Each post's `url` → the original Facebook/Instagram post, if it was posted by hand.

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
- `src/maker/` and `src/assets/js/maker/` — the post maker (see "Post maker"); post designs in
  `src/_data/designs.json` and `src/assets/css/slides/designs.css`
- `templates/posts/` — blank starter posts, one per type

Design source: `Main.dc.html` (core design canvas). Sam's geometry is the v1 core design.
