// Loads the repository SSOT src/render-registry.js into Node ESM without duplicating definitions.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CANDIDATES = [
  process.env.RENDER_REGISTRY_PATH,
  path.resolve(HERE, '../../src/render-registry.js'),
  path.resolve(HERE, '../src/render-registry.js'),
  '/app/src/render-registry.js'
].filter(Boolean);

let registrySource = null;
for (const candidate of CANDIDATES) {
  try {
    registrySource = readFileSync(candidate, 'utf8');
    break;
  } catch {}
}
if (!registrySource) {
  throw new Error('Unable to locate src/render-registry.js');
}

const sandbox = { globalThis: {} };
sandbox.globalThis = sandbox;
vm.runInNewContext(registrySource, sandbox, { filename: 'src/render-registry.js' });

export const registry = sandbox.DeepChuniRenderRegistry;
export const {
  RENDER_PROTOCOL_VERSION,
  RENDER_SUPPORTED_PROTOCOLS,
  RENDER_VALID_THEMES,
  RENDER_IMAGE_REGISTRY,
  RENDER_KIND_LIST,
  getRenderKindSpec,
  listRenderKinds,
  isValidRenderKind,
  isPublicRenderKind,
  isLongImageRenderKind,
  resolveRenderPrivacy,
  validateRenderSpec,
  renderTimeoutBudgetMs,
  buildRenderCacheRevToken
} = registry;
