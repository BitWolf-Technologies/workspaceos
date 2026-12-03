import { readFile } from "node:fs/promises";
import YAML from "yaml";
import Ajv from "ajv/dist/2020.js";
let schemaText;
try {
  schemaText = await readFile(".demo/render-schema.json", "utf8");
} catch {
  const response = await fetch("https://render.com/schema/render.yaml.json");
  if (!response.ok)
    throw new Error("Could not retrieve official Render schema");
  schemaText = await response.text();
}
const schema = JSON.parse(schemaText);
const ajv = new Ajv({ strict: false, allErrors: true, validateFormats: false });
const validate = ajv.compile(schema);
const config = YAML.parse(await readFile("render.yaml", "utf8"));
if (!validate(config)) {
  console.error(validate.errors);
  process.exit(1);
}
console.log("Render Blueprint validates against official JSON Schema.");
for (const file of ["compose.yaml", ".github/workflows/ci.yml"]) {
  YAML.parse(await readFile(file, "utf8"));
  console.log(`${file}: valid YAML`);
}
const web = JSON.parse(await readFile("apps/web/vercel.json", "utf8"));
if (web.framework !== "nextjs") throw new Error("Invalid web framework");
console.log("Vercel configuration parsed.");
