import fs from 'node:fs/promises';
const backup='src/admin.mjs';
let code=await fs.readFile(backup,'utf8');
code=code.replace("import {readFileSync, unlinkSync, existsSync} from 'node:fs';", "import {cloudBackupFiles} from './backup.mjs';");
const start=code.indexOf('      const tmp = `./data/export-'),end=code.indexOf('      const zip = zipStore(files);',start);
if(start<0||end<0)throw Error('Backup conversion marker missing');
code=code.slice(0,start)+'      const files = await cloudBackupFiles(env);\n'+code.slice(end);
await fs.writeFile('deploy/cloudflare/admin.mjs',code);
