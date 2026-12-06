// The blank starter posts (templates/posts/), in the order Claude's instructions list them
// (src/studio/claude-instructions.njk), so Claude always gets the current fields and limits.
import { readFileSync } from "node:fs";

const order = ["breakdown", "translation", "howto", "hottake", "tip", "realtalk"];

export default function () {
  return order.map((type) => ({
    type,
    text: readFileSync(`templates/posts/${type}.md`, "utf8").trim(),
  }));
}
