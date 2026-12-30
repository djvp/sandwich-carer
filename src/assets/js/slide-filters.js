// The filters the Instagram slides use (src/_includes/slides/), in one place for both the
// website's build (eleventy.config.js) and the post maker in the browser (/maker/), so the two
// always draw a post the same way. Plain JavaScript: nothing here may need Node or a browser.

// A post's key is its file name without .md, e.g. 2026-10-21-what-the-ndis-just-said: unique,
// even when a series reuses its short name. Takes a collection item ({ inputPath }) or, in the
// post maker, a plain object with the same inputPath or just a key.
export function postKey(post) {
  const path = String((post && (post.inputPath ?? post.key)) ?? "");
  const file = path.slice(path.lastIndexOf("/") + 1);
  const dot = file.lastIndexOf(".");
  return dot > 0 ? file.slice(0, dot) : file;
}

// A front-matter field as trimmed text ("" when it's missing, so `if` tests work).
export function text(v) {
  return v === undefined || v === null ? "" : String(v).trim();
}

// Typewriter quotes made real: "co-design" → “co-design”, you're → you’re.
// An apostrophe that starts a word ('90s, 'tis) is a closing mark, not an opening one.
// A day and its month stay on one line ("1 January", never "1" then "January").
export function smart(v) {
  return String(v ?? "")
    .replace(/'(?=\d\d)/g, "’")
    .replace(/(^|[\s(\[—–…/])'(?=(?:tis|twas|em|cause|til|n)\b)/gi, "$1’")
    .replace(/(^|[\s(\[—–…/])"/g, "$1“")
    .replace(/"/g, "”")
    .replace(/(^|[\s(\[—–…/])'/g, "$1‘")
    .replace(/'/g, "’")
    .replace(/\b(\d{1,2}) (?=(?:January|February|March|April|May|June|July|August|September|October|November|December)\b)/g, "$1\u00a0");
}

// A line that opens with a quote mark hangs it in the margin: the class to add.
export function hang(v) {
  const c = String(v ?? "").trim()[0];
  if (c === "“" || c === '"') return " s-hang";
  if (c === "‘" || c === "'") return " s-hang-1";
  return "";
}

// Characters as the starters count them: spaces included, an emoji or an accented letter as one.
export function chars(v) {
  return v === undefined || v === null ? 0 : [...String(v).trim()].length;
}

// A field's character limit from src/_data/charLimits.json (the same numbers as the starters in
// templates/posts/), e.g. limitFor(data, limits, "lights[].text"), or undefined when it has none.
// A howto's cover text can run to 90 when its headline is 25 characters or fewer.
export function limitFor(data, limits, field) {
  const rules = (data && limits && limits[data.type]) || {};
  const limit = rules[field];
  if (limit === undefined) return undefined;
  if (data.type === "howto" && field === "text" && chars(data.headline) <= 25) return 90;
  return limit;
}

// Fields longer than their character limits. The studio, the export and the post maker show
// these as warnings: the text may still fit, but it was measured to look right at the limit,
// not past it.
export function overLimits(data, limits) {
  const rules = (data && limits && limits[data.type]) || {};
  const names = { lights: "Light", points: "Point", steps: "Step", checklist: "Checklist item" };
  const out = [];
  for (const field of Object.keys(rules)) {
    const max = limitFor(data, limits, field);
    const list = field.match(/^(\w+)\[\](?:\.(\w+))?$/);
    if (list) {
      const items = Array.isArray(data[list[1]]) ? data[list[1]] : [];
      items.forEach((item, i) => {
        const n = chars(list[2] ? item && item[list[2]] : item);
        if (n > max) out.push(`${names[list[1]]} ${i + 1}${list[2] ? " " + list[2] : ""}: ${n} characters, limit ${max}`);
      });
    } else if (chars(data[field]) > max) {
      out.push(`${field}: ${chars(data[field])} characters, limit ${max}`);
    }
  }
  return out;
}
