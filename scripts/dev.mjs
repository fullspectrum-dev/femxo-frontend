// `npm run dev`: both sites at once (npm has no parallel run of its own). Ctrl+C stops both.
import { spawn } from "node:child_process";

for (const app of ["web", "web-customer"]) spawn(`npm run dev -w @femxo/${app}`, { stdio: "inherit", shell: true });
