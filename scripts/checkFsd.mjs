#!/usr/bin/env node
/**
 * Проверка правил Feature-Sliced Design:
 *  1. слой импортирует только нижележащие слои;
 *  2. срезы одного слоя не импортируют друг друга;
 *  3. в срез снаружи заходят только через публичный API (index.ts), без «глубоких» импортов.
 * Запуск: npm run lint:fsd
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'src');
const LAYERS = ['app', 'pages', 'widgets', 'features', 'entities', 'shared'];
const SLICELESS = new Set(['app', 'shared']); // в этих слоях срезов нет, только сегменты

const walk = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : /\.(ts|tsx)$/.test(name) ? [p] : [];
  });

/** '/abs/src/features/x/ui/A.tsx' → { layer: 'features', slice: 'x' } */
function locate(abs) {
  const [layer, slice] = relative(ROOT, abs).split(sep);
  if (!LAYERS.includes(layer)) return null;
  return { layer, slice: SLICELESS.has(layer) ? null : slice };
}

const COMPONENT_FACTORIES = new Set(['forwardRef', 'memo', 'withClassName']);

function findComponents(file, source) {
  const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const names = [];
  const isComponentName = (name) => name && ts.isIdentifier(name) && /^[A-Z][a-zA-Z0-9]*$/.test(name.text);
  for (const statement of ast.statements) {
    if (ts.isFunctionDeclaration(statement) && isComponentName(statement.name)) {
      names.push(statement.name.text);
    }
    if (!ts.isVariableStatement(statement)) continue;
    for (const { name, initializer } of statement.declarationList.declarations) {
      if (!isComponentName(name) || !initializer) continue;
      if (ts.isArrowFunction(initializer) || ts.isFunctionExpression(initializer)
          || (ts.isCallExpression(initializer) && COMPONENT_FACTORIES.has(initializer.expression.getText(ast)))) {
        names.push(name.text);
      }
    }
  }
  return names;
}

const IMPORT_RE = /(?:import|export)\s[^'"]*?from\s+['"]([^'"]+)['"]|import\s+['"]([^'"]+)['"]/g;
const errors = [];

for (const file of walk(ROOT)) {
  const from = locate(file);
  if (!from) continue;
  const relativeFile = relative(ROOT, file);
  if (relativeFile.split(sep).some((part) => /[_-]/.test(part))) {
    errors.push(`[имена файлов] ${relativeFile}: используй camelCase или PascalCase`);
  }
  const src = readFileSync(file, 'utf8');
  if (file.endsWith('.tsx')) {
    const components = findComponents(file, src);
    if (components.length !== 1) {
      errors.push(`[компоненты] ${relative(ROOT, file)}: ожидался один компонент, найдено ${components.length} (${components.join(', ') || '—'})`);
    }
  }
  for (const m of src.matchAll(IMPORT_RE)) {
    const spec = m[1] ?? m[2];
    let target;
    if (spec.startsWith('@/')) target = join(ROOT, spec.slice(2));
    else if (spec.startsWith('.')) target = resolve(dirname(file), spec);
    else continue;
    if (/\.(css|svg|png)$/.test(spec)) continue;
    const to = locate(target);
    if (!to) continue;
    const where = `${relative(ROOT, file)} → ${spec}`;

    const fromIdx = LAYERS.indexOf(from.layer);
    const toIdx = LAYERS.indexOf(to.layer);
    if (toIdx < fromIdx) errors.push(`[слои] нижний слой «${from.layer}» импортирует верхний «${to.layer}»: ${where}`);
    else if (toIdx === fromIdx && from.slice !== to.slice && from.slice !== null)
      errors.push(`[срезы] «${from.layer}/${from.slice}» импортирует соседний срез «${to.layer}/${to.slice}»: ${where}`);

    // публичный API: из другого среза (или другого слоя) — только через корень среза
    const crossing = from.layer !== to.layer || from.slice !== to.slice;
    if (crossing && to.slice !== null) {
      const rest = relative(ROOT, target).split(sep).slice(2);
      if (rest.length > 0 && rest[0] !== 'index') errors.push(`[public API] глубокий импорт среза «${to.layer}/${to.slice}»: ${where}`);
    }
  }
}

if (errors.length) {
  console.error(`FSD: найдено нарушений — ${errors.length}\n` + errors.map((e) => ' • ' + e).join('\n'));
  process.exit(1);
}
console.log('FSD: нарушений нет');
