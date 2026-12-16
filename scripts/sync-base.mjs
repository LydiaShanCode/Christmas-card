// Keep standalone builds reproducible when the Base repository isn't checked out.
import { cpSync } from "node:fs";
const source = new URL("../../design-system-base/src/", import.meta.url);
const target = new URL("../base/", import.meta.url);
cpSync(source, target, { recursive: true });
