import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join, posix, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'apps', 'site', 'public', 'r');

// Where each folder of the library lands in somebody else's project, and the
// alias their imports have to point at once it is there.
const PLACES = {
  core: { dir: 'lib/parallax-fx', alias: '@/lib/parallax-fx' },
  hooks: { dir: 'hooks/parallax-fx', alias: '@/hooks/parallax-fx' },
  components: { dir: 'components/parallax-fx', alias: '@/components/parallax-fx' },
};

const SRC = 'packages/parallax-fx/src/';

/** Split `packages/parallax-fx/src/core/engine.ts` into `core` and `engine.ts`. */
function locate(path) {
  const inside = path.slice(SRC.length);
  const slash = inside.indexOf('/');
  const folder = inside.slice(0, slash);
  if (!PLACES[folder]) throw new Error(`No place for ${path}`);
  return { folder, file: inside.slice(slash + 1) };
}

/**
 * Rewrite the library's relative imports into the aliases a shadcn project
 * uses. The library keeps `../core/engine` because that is what a published
 * package needs; a copied file has to say `@/lib/parallax-fx/engine` instead.
 */
function rewrite(source, folder) {
  return source.replace(/(from\s+')(\.[^']+)(')/g, (whole, head, specifier, tail) => {
    const resolved = posix.normalize(posix.join(folder, specifier));
    const slash = resolved.indexOf('/');
    const place = PLACES[resolved.slice(0, slash)];
    if (!place) throw new Error(`Cannot map import ${specifier} from ${folder}`);
    return `${head}${place.alias}/${resolved.slice(slash + 1)}${tail}`;
  });
}

const registry = JSON.parse(await readFile(join(root, 'registry.json'), 'utf8'));
const base = `${registry.homepage.replace(/\/$/, '')}/r`;
const names = new Set(registry.items.map((item) => item.name));

await rm(outDir, { recursive: true, force: true });
await mkdir(outDir, { recursive: true });

const built = [];

for (const item of registry.items) {
  const files = [];
  for (const entry of item.files) {
    const { folder, file } = locate(entry.path);
    files.push({
      path: entry.path,
      type: entry.type,
      target: `${PLACES[folder].dir}/${file}`,
      content: rewrite(await readFile(join(root, entry.path), 'utf8'), folder),
    });
  }

  const dependencies = (item.registryDependencies ?? []).map((dep) =>
    names.has(dep) ? `${base}/${dep}.json` : dep,
  );

  const output = {
    $schema: 'https://ui.shadcn.com/schema/registry-item.json',
    name: item.name,
    type: item.type,
    title: item.title,
    description: item.description,
    ...(dependencies.length > 0 ? { registryDependencies: dependencies } : {}),
    files,
  };

  await writeFile(join(outDir, `${item.name}.json`), `${JSON.stringify(output, null, 2)}\n`);
  built.push({ ...item, built: files });
}

// An item is only useful if everything it imports arrives with it. Walk the
// dependency chain and make sure every alias import lands on a file somebody in
// the chain actually ships, so a broken item is caught here and not by whoever
// runs the CLI.
const provided = new Map(built.map((item) => [item.name, item]));
for (const item of built) {
  const seen = new Set();
  const targets = new Set();
  const walk = (name) => {
    if (seen.has(name)) return;
    seen.add(name);
    const current = provided.get(name);
    for (const file of current.built) targets.add(file.target);
    for (const dep of current.registryDependencies ?? []) if (provided.has(dep)) walk(dep);
  };
  walk(item.name);

  for (const file of item.built) {
    for (const [, specifier] of file.content.matchAll(/from\s+'(@\/[^']+)'/g)) {
      const stem = specifier.slice(2);
      if (!targets.has(`${stem}.ts`) && !targets.has(`${stem}.tsx`)) {
        throw new Error(`${item.name} imports ${specifier} but nothing in its chain provides it`);
      }
    }
  }
}

await writeFile(
  join(outDir, 'registry.json'),
  `${JSON.stringify(
    {
      $schema: registry.$schema,
      name: registry.name,
      homepage: registry.homepage,
      items: built.map((item) => ({
        name: item.name,
        type: item.type,
        title: item.title,
        description: item.description,
        url: `${base}/${item.name}.json`,
      })),
    },
    null,
    2,
  )}\n`,
);

const lines = [
  '# parallax-fx',
  '',
  '> Fifteen pointer and scroll effects for React that share a single requestAnimationFrame loop. No dependencies, no stylesheet to import, no provider, server rendering safe. Works with or without Tailwind, since every component styles itself inline.',
  '',
  'Two ways to use it. Install the package and import the components, or copy a single effect into your own project with the shadcn CLI and own the code.',
  '',
  '```bash',
  'npm i parallax-fx',
  `npx shadcn@latest add ${base}/tilt-3d.json`,
  '```',
  '',
  'Every effect writes CSS custom properties as well as its transform, so you can compose your own motion on top: `--pfx-x` and `--pfx-y` in pixels for pointer effects, `--pfx-scroll` for scroll offset, `--pfx-progress` from 0 to 1 for anything that scrubs.',
  '',
  '## Registry items',
  '',
  ...built.map((item) => `- [${item.title}](${base}/${item.name}.json): ${item.description}`),
  '',
  '## Docs',
  '',
  `- [Live demo, every effect on real photos](${registry.homepage})`,
  '- [README with examples and the reasoning](https://github.com/studygeorge/parallax-fx/blob/main/README.md)',
  '- [Source](https://github.com/studygeorge/parallax-fx)',
  '',
];

await writeFile(join(root, 'apps', 'site', 'public', 'llms.txt'), lines.join('\n'));

console.log(`registry: ${built.length} items into ${relative(root, outDir)}`);
