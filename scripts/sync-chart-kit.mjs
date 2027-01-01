// node scripts/sync-chart-kit.mjs <deepchuni-kit directory>
import {unlink} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {readViewerFiles,vendorDir,writeViewerFiles} from '../src/chart-kit-assets.mjs';

assert(process.argv[2],'Specify a deepchuni-kit directory');
const {commit,files,manifest}=await readViewerFiles(path.resolve(process.argv[2]));
// Only replace files that still match the previous release.
if(existsSync(path.join(vendorDir,'VERSION.json'))){
 const old=await readViewerFiles(vendorDir);
 for(const file of old.files.keys())if(!files.has(file))await unlink(path.join(vendorDir,file));
}
files.set('VERSION.json',manifest);
await writeViewerFiles(vendorDir,files);
console.log(`Synced ${files.size-1} viewer files and VERSION.json (${commit})`);
