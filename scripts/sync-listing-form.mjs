// Copies the shared listing form into the admin panel so both apps use the
// exact same form. Edit the files in src/listing-form here, then run:
//   npm run sync:listing-form
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const here = path.dirname(fileURLToPath(import.meta.url));
const src = path.join(here, "..", "src", "listing-form");
const dest = path.join(here, "..", "..", "homiqueguide-admin", "src", "listing-form");
fs.mkdirSync(dest, { recursive: true });
for (const name of fs.readdirSync(src)) {
  const body = fs.readFileSync(path.join(src, name), "utf8");
  const note = "// Synced from homiqueguide-dashboard/src/listing-form. Edit it there, then run npm run sync:listing-form.\n";
  fs.writeFileSync(path.join(dest, name), note + body);
  console.log(`copied ${name}`);
}
