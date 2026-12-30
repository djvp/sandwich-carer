// The Instagram slide templates (src/_includes/slides/), precompiled for the post maker (/maker/),
// which draws a post in the browser with exactly the templates the website uses. Starts from
// slides/slides.njk and follows every include, import and from, so a template the slides start
// using is picked up without a change here. Built with the nunjucks Eleventy uses (3.2.4); the
// page runs them with nunjucks-slim from the same package (see eleventy.config.js), with the
// filters in src/assets/js/slide-filters.js and autoescaping on, as in Eleventy.
//
// Also sets window.slideGlobals: the global data (src/_data/) the templates name, e.g.
// categories, samMoods, postTypes and designs, as this build has it.
import { readdirSync, readFileSync } from "node:fs";
import nunjucks from "nunjucks";
import * as slideFilters from "../assets/js/slide-filters.js";

const includes = new URL("../_includes/", import.meta.url);
const dataDir = new URL("../_data/", import.meta.url);
const entry = "slides/slides.njk";
const reference = /\{%-?\s*(?:include|import|from)\s+(["'])([^"']+)\1/g;
const comment = /\{#[\s\S]*?#\}/g;
// Filters nunjucks has itself (nunjucks-slim has them too).
const builtIn = new Set(Object.keys(new nunjucks.Environment([]).filters));

export const data = {
  permalink: "/maker/slide-templates.js",
  eleventyExcludeFromCollections: true,
};

export function render(data) {
  const env = new nunjucks.Environment([]);
  const names = [entry];
  const compiled = [];
  let code = "";
  for (let i = 0; i < names.length; i++) {
    const name = names[i];
    const source = readFileSync(new URL(name, includes), "utf8");
    // Comments left out: Eleventy ignores an include a comment mentions, so the maker does too.
    const live = source.replace(comment, "");
    for (const [, , ref] of live.matchAll(reference)) if (!names.includes(ref)) names.push(ref);
    compiled.push(nunjucks.precompileString(source, { name, env }));
    code += live;
  }

  // The global data the templates use.
  const globals = {};
  for (const file of readdirSync(dataDir)) {
    const key = file.replace(/\.[^.]+$/, "");
    if (key in data && new RegExp(`\\b${key}\\b`).test(code)) globals[key] = data[key];
  }

  // A filter the maker doesn't have would stop it drawing: say so at build time.
  for (const [, filter] of code.matchAll(/\|\s*([A-Za-z_]\w*)/g)) {
    if (!builtIn.has(filter) && typeof slideFilters[filter] !== "function") {
      console.warn(`[maker] The slides use a filter the post maker doesn't have: ${filter}. Add it to src/assets/js/slide-filters.js.`);
    }
  }

  return `// Made by src/maker/slide-templates.11ty.js from ${names.join(", ")}.
${compiled.join("")}
window.slideGlobals = ${JSON.stringify(globals)};
`;
}
