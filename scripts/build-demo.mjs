import { mkdir, copyFile, writeFile } from 'node:fs/promises';
const root = new URL('../dist-demo/', import.meta.url);
for (const dir of ['demo/', 'src/', 'data/']) await mkdir(new URL(dir, root), { recursive: true });
for (const path of ['demo/index.html', 'demo/app.js', 'src/engine.js', 'data/knowledge-base.json']) {
  await copyFile(new URL('../' + path, import.meta.url), new URL(path, root));
}
await writeFile(new URL('index.html', root), '<!doctype html><html lang="ru"><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=./demo/"><title>Helio</title><a href="./demo/">Открыть демо Helio</a></html>');
