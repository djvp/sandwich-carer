---
# DID YOU KNOW?: starter for one useful tip most people miss.
# It becomes one tile for the feed, plus a frame for Stories.
#
# 1. Save a copy in src/posts/, named YYYY-MM-DD-short-name.md (the day it goes up). Leave this
#    file as it is.
# 2. Work from one source: a page, letter, newsletter or guide. Every fact, number, date, page
#    number and rule comes from it. If the source doesn't say it, leave it out (or ask). Don't
#    promise anyone an outcome.
# 3. Plain English, Australian spelling, every acronym spelled out the first time.
# 4. Check it in the post studio at /studio/<file name>/ (run npm run dev first). Red means too
#    much text (cut words, don't shrink anything) or something to fix (the red banner says
#    what). Anything still in [square brackets] is a placeholder and is flagged until you
#    replace it (if your source really has square brackets, type them as round ones).
# 5. Export the images: npm run export -- short-name
#
# Character limits include spaces and were measured on the feed images and the Story frame with
# every field full. Everyday words fit; a run of very long words can still go over, which is why
# step 4 matters. Keep text inside "double quotes" (a quote mark inside the text: type a curly
# one, “ or ”). Type plain apostrophes if you like: the images curl them.

# The post's name in the post studio, e.g. Free counselling for carers. Not on the images or the
# website tile.
title: "[Short name for the studio]"
date:              # Leave blank: the date in the file name is used.
category:          # Required: disability | ageing | mental-health
type: tip          # leave as it is

# Sam: calm is the usual for "Did you know?".
# Pick another mood if the post calls for it, or none for no Sam on any image.
# See them all at /sam/.
#   calm        The default. Tips, updates, anything steady. (the usual)
#   chuffed     Good news, a win, something actually useful.
#   talking     Hot takes, or Sam saying the plain-English version.
#   side-eye    Jargon, a dodgy policy, a form that makes no sense. Never a person.
#   gobsmacked  The bit they buried. A surprise, good or bad.
#   over-it     Hard weeks, burnout, bureaucracy.
#   none        No Sam on any image.
sam: calm

# Design (optional): classic is the usual. The others change the colours, not the room for
# words, so every limit here is the same in all three.
#   classic     Each kind of post in its own colour. (the usual)
#   paper       Quiet: cream pages and a band of the topic's colour.
#   ink         Bold: dark pages and touches of the topic's colour.
design: classic

# The tip, said plainly. The big line on the tile, the Story and the website tile. Up to 50
# characters (3 lines).
headline: "[The tip, said plainly]"

# Who it's for, and how to ask. Under the headline, on a paper panel on the tile and the Story.
# Up to 120 characters (3 lines).
text: "[Who it's for, and how to ask]"

# Where it came from, so a reader can check it: who said it, which page, when you checked. On
# the tile's panel, with "Source: " added in front. Up to 50 characters (1 line).
source: "[Who said it], [page name], checked [date]"

# Pasted under the images. The first line is the hook people see before "more": under 125
# characters. Say what the source says, then how to use it ("Here's what we'd do"). Plain
# English, acronyms spelled out, no promised outcomes, no emoji, no promise of when the
# next post is coming, up to 3 hashtags. Type curly quotes and apostrophes here (’ “ ”): the
# caption isn't curled for you.
caption: |
  [Hook: under 125 characters.]

  [What the source says, in its own terms.]

  [Here’s what we’d do.]

  Source: [source]. General information, not advice for your situation.

  Save this for later, or send it to someone else in the middle.

  #Carers #[Disability, AgedCare or MentalHealth]

url: ""            # the Instagram or Facebook post, once it's up
sample: false      # leave as it is (true puts "Sample · not for posting" on every image)
---
