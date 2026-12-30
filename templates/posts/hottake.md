---
# HOT TAKE: starter for an honest opinion, with Sam saying it.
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

# The post's name in the post studio, e.g. On waiting lists. Not on the images or the website
# tile.
title: "[Short name for the studio]"
date:              # Leave blank: the date in the file name is used.
category:          # Required: disability | ageing | mental-health
type: hottake      # leave as it is

# Sam: talking is the usual for "Hot take".
# Pick another mood if the post calls for it, or none for no Sam on any image.
# See them all at /sam/.
#   calm        The default. Tips, updates, anything steady.
#   chuffed     Good news, a win, something actually useful.
#   talking     Hot takes, or Sam saying the plain-English version. (the usual)
#   side-eye    Jargon, a dodgy policy, a form that makes no sense. Never a person.
#   gobsmacked  The bit they buried. A surprise, good or bad.
#   over-it     Hard weeks, burnout, bureaucracy.
#   none        No Sam on any image.
sam: talking

# Design (optional): classic is the usual. The others change the colours, not the room for
# words, so every limit here is the same in all three.
#   classic     Each kind of post in its own colour. (the usual)
#   paper       Quiet: cream pages and a band of the topic's colour.
#   ink         Bold: dark pages and touches of the topic's colour.
design: classic

# The take, in your own words: one or two short sentences, aimed at a policy, a process or the
# jargon, never at a person. On the tile, the Story and the website tile. The take is an
# opinion; any fact in it comes from the source. Up to 70 characters (5 lines), and keep every
# word under 15 letters: a word too wide for its line is flagged. A take of 36 characters or
# fewer, with no word of 14 or more letters, is set bigger.
quote: "[The take, in your own words]"

# No source field: the take is an opinion. If the post states a fact, name where it came from
# in the caption's Source line; if it states none, delete "Source: [source]." and keep the rest
# of that line.

# Pasted under the images. The first line is the hook people see before "more": under 125
# characters. Say what the source says, then how to use it ("Here's what we'd do"). Plain
# English, acronyms spelled out, no promised outcomes, no emoji, no promise of when the
# next post is coming, up to 3 hashtags. Type curly quotes and apostrophes here (’ “ ”): the
# caption isn't curled for you.
caption: |
  [Hook: under 125 characters.]

  [Why you think it, in two or three short lines. Any fact says what the source says.]

  [Here’s what we’d do.]

  Hot take, so it’s an opinion. [A question back to readers.]

  Source: [source]. General information, not advice for your situation.

  Save this for later, or send it to someone else in the middle.

  #Carers #[Disability, AgedCare or MentalHealth]

url: ""            # the Instagram or Facebook post, once it's up
sample: false      # leave as it is (true puts "Sample · not for posting" on every image)
---
