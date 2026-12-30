---
# WHAT THEY JUST SAID: starter for an update, each change in it flagged USEFUL, WATCH or BURIED.
# It becomes a carousel: a cover, one slide per light, "What this means for you", "My take" and
# a closing slide, plus a frame for Stories.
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

# The headline on the cover, the Story and the website tile (the archive), and the post's name
# in the post studio, e.g. What the NDIS just said. Up to 28 characters (2 lines).
title: "[The headline]"
date:              # Leave blank: the date in the file name is used.
category:          # Required: disability | ageing | mental-health
type: breakdown    # leave as it is

# Sam: calm is the usual for "What they just said".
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

# Optional: the issue number, shown as Nº14 on the cover and the website tile. Digits only, or
# delete the line.
issue: "[Digits only]"

# Optional: one line under the headline, e.g. The latest, in 90 seconds. Up to 36 characters
# (1 line).
subtitle: "[One line under the headline]"

# The lights: 1 to 3 (the cover fits three), usually one of each, in this order. Every light is
# on the cover and the Story, and gets its own slide, where Sam reacts by himself: chuffed at
# USEFUL, side-eye at WATCH, gobsmacked at BURIED (at the policy, never a person). To drop a
# light, delete its three lines.
#   level   useful (a change that helps), watch (coming soon, or not clear yet) or buried (the
#           bit they buried: say where, e.g. page 14, only if the source shows it)
#   text    Required. The change, in plain English. Up to 60 characters (2 lines on the
#           cover and the Story).
#   detail  Optional. On the light's slide, under "Why it matters" (useful), "What to keep an
#           eye on" (watch) or "Why it should've been up front" (buried). Up to 160
#           characters (4 lines).
lights:
  - level: useful
    text: "[The change that helps]"
    detail: "[Why it matters]"
  - level: watch
    text: "[What's coming, or not clear yet]"
    detail: "[What to keep an eye on]"
  - level: buried
    text: "[The bit they buried, and where]"
    detail: "[Why it should've been up front]"

# Optional: "What this means for you", what to do about it. Up to 150 characters (7 lines).
# Delete the line and the slide is skipped.
means: "[What this means for you]"

# Optional: "My take", an honest opinion about the policy, never a person. Up to 90 characters
# (5 lines). Delete the line and the slide is skipped. In means and take, ~~two tildes~~
# round a word strike it through: jargon only.
take: "[Your take]"

# Required: what you broke down, by its name and the date on it, so a reader can check it, e.g.
# NDIS newsletter, 21 October 2026. On the last slide. Up to 110 characters (2 lines).
source: "[Name of the update], [date on it]"

# Pasted under the images. The first line is the hook people see before "more": under 125
# characters. Say what the source says, then how to use it ("Here's what we'd do"). Plain
# English, acronyms spelled out, no promised outcomes, no emoji except the 🟢 🟡 🔴 lights, no
# promise of when the next post is coming, up to 3 hashtags. Type curly quotes and apostrophes
# here (’ “ ”): the caption isn't curled for you.
caption: |
  [Hook: under 125 characters.]

  🟢 Useful: [The change, then what to do about it.]

  🟡 Watch: [What’s coming or not clear yet, and what to do meanwhile.]

  🔴 Buried: [The bit they buried, where it is, and what to do.]

  My take: [Your take.]

  Source: [source]. General information, not advice for your situation.

  Save this for later, or send it to someone else in the middle.

  #Carers #[Disability, AgedCare or MentalHealth]

url: ""            # the Instagram or Facebook post, once it's up
sample: false      # leave as it is (true puts "Sample · not for posting" on every image)
---
