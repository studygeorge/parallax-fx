// npm reads the README from the package directory, but the one people actually
// see lives at the root of the repo. Copy it in just before packing so there is
// only ever one source of truth.
import { copyFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const packageDir = dirname(dirname(fileURLToPath(import.meta.url)));
const repoRoot = join(packageDir, '..', '..');

for (const file of ['README.md', 'LICENSE']) {
  copyFileSync(join(repoRoot, file), join(packageDir, file));
}
