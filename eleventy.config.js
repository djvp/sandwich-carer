import path from "node:path";
import { HtmlBasePlugin, RenderPlugin } from "@11ty/eleventy";

const shortDate = new Intl.DateTimeFormat("en-AU", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export default function (eleventyConfig) {
  // Rewrites root-relative URLs (/assets/...) when the site is served under a
  // sub-path, e.g. GitHub Pages at /sandwich-carer/. Set PATH_PREFIX at build time.
  eleventyConfig.addPlugin(HtmlBasePlugin);
  // Lets pages pull in editable Markdown, e.g. the About text.
  eleventyConfig.addPlugin(RenderPlugin);

  eleventyConfig.addPassthroughCopy("src/assets");
  eleventyConfig.addWatchTarget("src/assets");
  // The starters are copied into Claude's instructions (src/studio/claude-instructions.njk).
  eleventyConfig.addWatchTarget("templates/posts");

  // Changes with every build, so links to the post studio's images (?v=…) fetch the new ones.
  eleventyConfig.addGlobalData("buildStamp", Date.now().toString(36));

  // Posts live in src/posts/*.md, newest first. The post studio shows every one.
  eleventyConfig.addCollection("postsNewest", (api) =>
    api.getFilteredByTag("posts").sort((a, b) => b.date - a.date)
  );
  // The home page and All posts show a post from its date (Sydney time) on, so a post saved ahead
  // appears on its day: the site rebuilds every morning (.github/workflows/daily.yml). Samples
  // always show. Left out: a file whose front matter wasn't read (no type: something above its
  // first ---), and a real post whose tile still shows a starter's [placeholder]. The post
  // studio shows both, in red.
  const placeholder = /\[[^\]\n]{1,80}\]/;
  const tileText = (d) => [d.title, d.subtitle, d.jargon, d.meaning, d.headline, d.text, d.quote,
    ...(Array.isArray(d.lights) ? d.lights.map((l) => l && l.text) : [])];
  eleventyConfig.addCollection("postsLive", (api) => {
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Sydney" }).format(new Date());
    return api
      .getFilteredByTag("posts")
      .filter((p) => p.data.type)
      .filter((p) => p.data.sample || (p.date.toISOString().slice(0, 10) <= today
        && !tileText(p.data).some((v) => placeholder.test(String(v ?? "")))))
      .sort((a, b) => b.date - a.date);
  });

  eleventyConfig.addFilter("head", (items, n) => items.slice(0, n));
  eleventyConfig.addFilter("byCategory", (posts, key) =>
    posts.filter((p) => p.data.category === key)
  );
  // Tools are plain data (src/_data/tools.json), not collection items.
  eleventyConfig.addFilter("inCategory", (items, key) => items.filter((i) => i.category === key));
  eleventyConfig.addFilter("featured", (items) => items.filter((i) => i.featured));
  eleventyConfig.addFilter("postDate", (d) => shortDate.format(d));
  eleventyConfig.addFilter("isoDate", (d) => d.toISOString().slice(0, 10));

  // Post studio and the Instagram slides (src/_includes/slides/).
  // A post's key is its file name without .md, e.g. 2026-10-21-what-the-ndis-just-said:
  // unique, even when a series reuses its short name.
  eleventyConfig.addFilter("postKey", (post) => path.parse(post.inputPath).name);
  // A front-matter field as trimmed text ("" when it's missing, so `if` tests work).
  eleventyConfig.addFilter("text", (v) => (v === undefined || v === null ? "" : String(v).trim()));
  // Typewriter quotes made real: "co-design" → “co-design”, you're → you’re.
  // An apostrophe that starts a word ('90s, 'tis) is a closing mark, not an opening one.
  // A day and its month stay on one line ("1 January", never "1" then "January").
  eleventyConfig.addFilter("smart", (v) =>
    String(v ?? "")
      .replace(/'(?=\d\d)/g, "’")
      .replace(/(^|[\s(\[—–…/])'(?=(?:tis|twas|em|cause|til|n)\b)/gi, "$1’")
      .replace(/(^|[\s(\[—–…/])"/g, "$1“")
      .replace(/"/g, "”")
      .replace(/(^|[\s(\[—–…/])'/g, "$1‘")
      .replace(/'/g, "’")
      .replace(/\b(\d{1,2}) (?=(?:January|February|March|April|May|June|July|August|September|October|November|December)\b)/g, "$1\u00A0")
  );
  // Fields longer than the character limits in src/_data/charLimits.json (the same numbers as
  // the starters in templates/posts/). The studio and the export show these as warnings: the
  // text may still fit, but it was measured to look right at the limit, not past it.
  eleventyConfig.addFilter("overLimits", (data, limits) => {
    const rules = (data && limits && limits[data.type]) || {};
    const chars = (v) => (v === undefined || v === null ? 0 : [...String(v).trim()].length);
    const names = { lights: "Light", points: "Point", steps: "Step", checklist: "Checklist item" };
    const out = [];
    for (const [field, limit] of Object.entries(rules)) {
      let max = limit;
      // A howto's cover text can run to 90 when its headline is 25 characters or fewer.
      if (data.type === "howto" && field === "text" && chars(data.headline) <= 25) max = 90;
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
  });
  // A line that opens with a quote mark hangs it in the margin: the class to add.
  eleventyConfig.addFilter("hang", (v) => {
    const c = String(v ?? "").trim()[0];
    if (c === "“" || c === '"') return " s-hang";
    if (c === "‘" || c === "'") return " s-hang-1";
    return "";
  });

  return {
    pathPrefix: process.env.PATH_PREFIX || "/",
    dir: {
      input: "src",
      output: "_site",
      includes: "_includes",
      data: "_data",
    },
    htmlTemplateEngine: "njk",
    markdownTemplateEngine: "njk",
  };
}
