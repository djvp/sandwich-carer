---
# WHAT THEY SAID / WHAT IT MEANS: starter for one line of jargon, struck out and translated.
# It becomes a carousel: a cover, "What this means for you", "What to do next" and a closing
# slide (with no points and no next, just the cover), plus a frame for Stories.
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

# The post's name in the post studio, e.g. Reasonable and necessary, translated. Not on the
# images or the website tile.
title: "[Jargon], translated"
date:              # Leave blank: the date in the file name is used.
category:          # Required: disability | ageing | mental-health
type: translation  # leave as it is

# Sam: side-eye is the usual for "What they said / What it means".
# Pick another mood if the post calls for it, or none for no Sam on any image.
# See them all at /sam/.
#   calm        The default. Tips, updates, anything steady.
#   chuffed     Good news, a win, something actually useful.
#   talking     Hot takes, or Sam saying the plain-English version.
#   side-eye    Jargon, a dodgy policy, a form that makes no sense. Never a person. (the usual)
#   gobsmacked  The bit they buried. A surprise, good or bad.
#   over-it     Hard weeks, burnout, bureaucracy.
#   none        No Sam on any image.
sam: side-eye

# Design (optional): classic is the usual. The others change the colours, not the room for
# words, so every limit here is the same in all three.
#   classic     Each kind of post in its own colour. (the usual)
#   paper       Quiet: cream pages and a band of the topic's colour.
#   ink         Bold: dark pages and touches of the topic's colour.
design: classic

# What they said: the exact words from the source, copied word for word, with no extra quote
# marks (the cover shows them struck out). If the sentence is longer, keep the jargon and mark
# the cut with … at the start or end. On the cover, the Story and the website tile. Up to 95
# characters (3 lines).
jargon: "[The exact words from the source]"

# What it means: the plain-English version, one or two short sentences. The big line on the
# cover, the Story and the website tile. Up to 75 characters (4 lines). One edge: when nearly
# every word in both the jargon and the meaning is long, the Story frame can run one line over
# and is flagged: shorten the meaning.
meaning: "[What it means, in plain English]"

# Optional: "What this means for you", 2 to 4 points, each up to 70 characters (2 lines). Each
# comes from the source, or is plainly true for anyone ("Ask for it in writing"). Don't say who
# is or isn't eligible for anything. Fewer than 2 or more than 4 is flagged: add or delete
# "- " lines, or delete points and its lines to skip the slide.
points:
  - "[First point]"
  - "[Second point]"

# Optional: "What to do next", one practical action, starting with a verb (Ask, Check, Write
# down, Keep). Up to 60 characters (4 lines). Delete the line to skip the slide.
next: "[One thing to do next]"

# Where the jargon came from, so a reader can check it: the name of the letter, document or web
# page, and its date. On the last slide (with no points and no next there isn't one, so it's
# only in the caption). Up to 110 characters (2 lines).
source: "[Name of the document or page], [date]"

# Pasted under the images. The first line is the hook people see before "more": under 125
# characters. Say what the source says, then how to use it ("Here's what we'd do"). Plain
# English, acronyms spelled out, no promised outcomes, no emoji, no promise of when the
# next post is coming, up to 3 hashtags. Type curly quotes and apostrophes here (’ “ ”): the
# caption isn't curled for you.
caption: |
  [Hook: under 125 characters.]

  [What it means, in the source’s own terms: two or three plain-English sentences.]

  [Here’s what we’d do: the next step.]

  Source: [source]. General information, not advice for your situation.

  Save this for later, or send it to someone else in the middle.

  #Carers #[Disability, AgedCare or MentalHealth]

url: ""            # the Instagram or Facebook post, once it's up
sample: false      # leave as it is (true puts "Sample · not for posting" on every image)
---
