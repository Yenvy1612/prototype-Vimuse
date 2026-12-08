import { build } from "esbuild";
import { appendFile, readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

const bundle = "../../assets/js/chat-composer.js";
const result = await build({
  entryPoints: ["composer.tsx"],
  outfile: bundle,
  bundle: true,
  minify: true,
  format: "iife",
  platform: "browser",
  jsx: "automatic",
  target: "es2022",
  supported: { "template-literal": false },
  define: { "process.env.NODE_ENV": '"production"' },
  legalComments: "linked",
  metafile: true,
});

const packages = new Set(["tailwindcss"]);
for (const input of Object.keys(result.metafile.inputs)) {
  const match = input.match(/^node_modules\/((?:@[^/]+\/)?[^/]+)\//);
  if (match) packages.add(match[1]);
}

const notices = new Set([(await readFile("NOTICE.txt", "utf8")).trim()]);
for (const name of Array.from(packages).sort()) {
  const directory = join("node_modules", name);
  for (const file of (await readdir(directory)).sort()) {
    if (/^(license|licence|copying|notice)(\.(md|txt))?$/i.test(file)) {
      notices.add((await readFile(join(directory, file), "utf8")).trim());
    }
  }
}
await appendFile(`${bundle}.LEGAL.txt`, `\n\n${Array.from(notices).join("\n\n")}\n`);
