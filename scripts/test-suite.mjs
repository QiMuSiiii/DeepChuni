// The test suite is every tests/*.mjs except shared helpers and the reasoned exclusions in
// tests/suite.json. New test files run automatically; nothing has to be listed by hand.
import {readdirSync,readFileSync} from 'node:fs';
import path from 'node:path';
const root=path.resolve(import.meta.dirname,'..');
export function suiteConfig(){return JSON.parse(readFileSync(path.join(root,'tests/suite.json'),'utf8'));}
export function suiteNames(){
 const {helpers=[],exclude={}}=suiteConfig();
 return readdirSync(path.join(root,'tests')).filter(n=>n.endsWith('.mjs')).map(n=>n.slice(0,-4))
  .filter(n=>!helpers.includes(n)&&!Object.hasOwn(exclude,n)).sort();
}
