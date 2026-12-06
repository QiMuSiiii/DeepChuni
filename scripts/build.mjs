import {mkdir,copyFile} from 'node:fs/promises';

// One build path works on Windows and Linux, without a Bash dependency.
await import('./compose.mjs');
const root=new URL('../',import.meta.url);
await mkdir(new URL('dist/server/',root),{recursive:true});
await mkdir(new URL('dist/.openai/',root),{recursive:true});
await copyFile(new URL('worker/index.js',root),new URL('dist/server/index.js',root));
await copyFile(new URL('deploy/hosting.json',root),new URL('dist/.openai/hosting.json',root));
console.log('Built dist/server/index.js');
