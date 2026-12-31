import fs from "node:fs";
import { indexSelectors } from "./indexSelectorsTransform";

/** Lets the browser find the rules of each stylesheet it is given by their classes, in place. */

for (const file of process.argv.slice(2)) {
  fs.writeFileSync(file, indexSelectors(fs.readFileSync(file, "utf8")));
}
