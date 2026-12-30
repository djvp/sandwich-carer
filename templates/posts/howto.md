---
# HOW NOT TO STUFF THIS UP: starter for a step-by-step guide through a big moment.
# It becomes a carousel: a cover, one slide per step and a checklist to screenshot, which closes
# it, plus a frame for Stories.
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

# The post's name in the post studio, e.g. Plan review in six weeks. Not on the images or the
# website tile.
title: "[Short name for the studio]"
date:              # Leave blank: the date in the file name is used.
category:          # Required: disability | ageing | mental-health
type: howto        # leave as it is

# Sam: none is the usual for "How not to stuff this up".
# Pick another mood if the post calls for it, or none for no Sam on any image.
# See them all at /sam/.
#   calm        The default. Tips, updates, anything steady.
#   chuffed     Good news, a win, something actually useful.
#   talking     Hot takes, or Sam saying the plain-English version.
#   side-eye    Jargon, a dodgy policy, a form that makes no sense. Never a person.
#   gobsmacked  The bit they buried. A surprise, good or bad.
#   over-it     Hard weeks, burnout, bureaucracy.
#   none        No Sam on any image. (the usual)
sam: none

# Design (optional): classic is the usual. The others change the colours, not the room for
# words, so every limit here is the same in all three.
#   classic     Each kind of post in its own colour. (the usual)
#   paper       Quiet: cream pages and a band of the topic's colour.
#   ink         Bold: dark pages and touches of the topic's colour.
design: classic

# Optional: the issue number, shown as Nº5 on the cover and the website tile. Digits only, or
# delete the line.
issue: "[Digits only]"

# The big moment, often as a question. The big line on the cover, the Story and the website
# tile, with "Swipe →" at the bottom (and Sam beside it, if you picked one). Up to 34 characters
# (3 lines), and no single word of 15 or more letters: "recommendations" won't fit a line at
# that size, so say it another way.
headline: "[The big moment, as a question]"

# What this gets them through, under the headline. Up to 72 characters (2 lines), or up to 90
# when the headline is 25 characters or fewer.
text: "[What this gets them through]"

# The steps: 1 to 8 (more is flagged; 4 to 6 reads best), one slide each, numbered for you.
# Steps are practical: what to gather, who to bring, what to write down, what to ask.
#   title   Required. The step, as an instruction. Up to 24 characters (2 lines).
#   text    How to do it, in a sentence or two. Up to 105 characters (3 lines).
#   jargon  Optional. The official term for this step, struck through under "You might hear".
#           Only a term the source uses. Up to 38 characters (2 lines). Delete the line if
#           there isn't one.
steps:
  - title: "[Step one, as an instruction]"
    text: "[How to do it, in a sentence or two]"
    jargon: "[Their word for this step]"
  - title: "[Step two]"
    text: "[How to do it]"
  - title: "[Step three]"
    text: "[How to do it]"
  - title: "[Step four]"
    text: "[How to do it]"

# Optional: the closing slide, tick boxes to screenshot for the day (Sam is chuffed on it if
# you picked one). Things to have, bring or ask. Up to 6 items (a 7th is flagged), each up to
# 36 characters (1 line). Delete checklist and its lines for none: the source then sits under
# the last step.
checklist:
  - "[Something to have or do]"
  - "[Something to have or do]"
  - "[Something to have or do]"
  - "[Something to have or do]"

# Where it came from, so a reader can check it: who, which page or document, when you checked.
# At the foot of the checklist. Up to 110 characters (2 lines).
source: "[Who said it], [page or document], checked [date]"

# Pasted under the images. The first line is the hook people see before "more": under 125
# characters. Say what the source says, then how to use it ("Here's what we'd do"). Plain
# English, acronyms spelled out, no promised outcomes, no emoji, no promise of when the
# next post is coming, up to 3 hashtags. Type curly quotes and apostrophes here (’ “ ”): the
# caption isn't curled for you.
caption: |
  [Hook: under 125 characters.]

  [What the source says this is, and why it matters now.]

  Swipe through the steps, then screenshot the checklist for the day.

  Source: [source]. General information, not advice for your situation.

  Save this for later, or send it to someone else in the middle.

  #Carers #[Disability, AgedCare or MentalHealth]

url: ""            # the Instagram or Facebook post, once it's up
sample: false      # leave as it is (true puts "Sample · not for posting" on every image)
---
