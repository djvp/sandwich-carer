import { readFileSync } from "node:fs";
import { HtmlBasePlugin, RenderPlugin } from "@11ty/eleventy";
import { hang, overLimits, postKey, smart, text } from "./src/assets/js/slide-filters.js";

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
  // The post maker (/maker/) runs in the browser with the packages the build uses, copied from
  // node_modules (pinned in package.json; no CDN): nunjucks-slim runs the slide templates
  // (precompiled by src/maker/slide-templates.11ty.js), js-yaml reads a post file the way
  // Eleventy does, and modern-screenshot makes the images.
  eleventyConfig.addPassthroughCopy({
    "node_modules/nunjucks/browser/nunjucks-slim.min.js": "assets/vendor/nunjucks-slim.min.js",
    "node_modules/nunjucks/browser/nunjucks-slim.min.js.map": "assets/vendor/nunjucks-slim.min.js.map",
    "node_modules/nunjucks/LICENSE": "assets/vendor/nunjucks.LICENSE.txt",
    "node_modules/js-yaml/dist/js-yaml.mjs": "assets/vendor/js-yaml.js",
    "node_modules/js-yaml/dist/js-yaml.mjs.map": "assets/vendor/js-yaml.mjs.map",
    "node_modules/js-yaml/LICENSE": "assets/vendor/js-yaml.LICENSE.txt",
    "node_modules/modern-screenshot/dist/index.mjs": "assets/vendor/modern-screenshot.js",
    "node_modules/modern-screenshot/LICENSE": "assets/vendor/modern-screenshot.LICENSE.txt",
  });
  // The post maker offers every post to start from, as its file is written.
  eleventyConfig.addFilter("fileText", (inputPath) => readFileSync(inputPath, "utf8"));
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
  // show only while the site is a preview (site.json). Left out: a file whose front matter wasn't read (no type: something above its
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
      .filter((p) => (p.data.sample ? p.data.site.preview : p.date.toISOString().slice(0, 10) <= today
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
  // Tools people can buy now: with their own store link, or all of them once the shop has one.
  eleventyConfig.addFilter("onSale", (items, shop) => items.filter((i) => i.url || shop));
  eleventyConfig.addFilter("postDate", (d) => shortDate.format(d));
  eleventyConfig.addFilter("isoDate", (d) => d.toISOString().slice(0, 10));

  // Post studio and the Instagram slides (src/_includes/slides/). The filters the slides use live
  // in src/assets/js/slide-filters.js, shared with the post maker (/maker/), which draws the same
  // slides in the browser:
  //   postKey      a post's file name without .md, e.g. 2026-10-21-what-the-ndis-just-said
  //   text         a front-matter field as trimmed text ("" when it's missing)
  //   smart        typewriter quotes made real; a day and its month kept on one line
  //   hang         " s-hang" when a line opens with a quote mark, so the mark hangs in the margin
  //   overLimits   fields longer than src/_data/charLimits.json (a warning in the studio and the export)
  eleventyConfig.addFilter("postKey", postKey);
  eleventyConfig.addFilter("text", text);
  eleventyConfig.addFilter("smart", smart);
  eleventyConfig.addFilter("hang", hang);
  eleventyConfig.addFilter("overLimits", overLimits);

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
