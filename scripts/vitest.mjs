// Runs Vitest with an uppercase drive letter in the working directory.
// On Windows, VS Code terminals often start in "c:\..." and Vitest then loads two copies of
// itself: every test file fails with "Cannot read properties of undefined (reading 'config')".
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const upperDrive = (p) => p.replace(/^[a-z]:/, (d) => d.toUpperCase());
const bin = upperDrive(fileURLToPath(new URL('../node_modules/vitest/vitest.mjs', import.meta.url)));
const cwd = upperDrive(process.cwd());
const result = spawnSync(process.execPath, [bin, ...process.argv.slice(2)], { cwd, stdio: 'inherit' });
process.exit(result.status ?? 1);
