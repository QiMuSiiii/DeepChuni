#!/usr/bin/env node
// Rebuilds src/assets/help-sc-{medium,bold}.woff2: 975Yuan SC reduced to the characters printed on the QQ help image.
// Run after changing QQ_HELP_SHEET text (tests/help-sheet.mjs fails when a character is missing):
//   1. download LXGW975YuanSC-500W.ttf and LXGW975YuanSC-700W.ttf from https://github.com/lxgw/975Yuan/releases (26.07.26 was used)
//   2. npm install --no-save subset-font@2.10.0
//   3. node scripts/subset-help-font.mjs <directory with the two .ttf files>
// Then raise the version in the help font URL (qqHelpLoadFont) so that cached copies are replaced.
import {readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

export async function helpSheetCharacters(){
 const source=await readFile(new URL('../src/qqbot-help-commands.js',import.meta.url),'utf8');
 const [sheet,params]=new Function(source+';return [QQ_HELP_SHEET,QQ_HELP_PARAMS];')();
 const ascii=Array.from({length:95},(_,i)=>String.fromCharCode(32+i)).join('');
 const texts=[],webOnly=new Set(['id','words','info','ex','mention','more','build','slots','params']);
 (function collect(value){if(typeof value==='string')texts.push(value);else if(value&&typeof value==='object')for(const [key,item] of Object.entries(value))if(!webOnly.has(key))collect(item);})(sheet);
 // The renderer adds 「或」 between synonyms and 「可加」 before parameter names.
 return [...new Set(ascii+'或可加、'+texts.join('')+Object.values(params).map(p=>p.label).join(''))].filter(c=>!'‹›'.includes(c)).join('');
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const dir=process.argv[2];
 if(!dir){console.error('Usage: node scripts/subset-help-font.mjs <directory with LXGW975YuanSC-500W.ttf and -700W.ttf>');process.exit(2);}
 const {default:subsetFont}=await import('subset-font');
 const chars=await helpSheetCharacters();
 for(const [weight,name] of [[500,'medium'],[700,'bold']]){
  const out=await subsetFont(await readFile(path.join(dir,`LXGW975YuanSC-${weight}W.ttf`)),chars,{targetFormat:'woff2'});
  const file=fileURLToPath(new URL(`../src/assets/help-sc-${name}.woff2`,import.meta.url));
  await writeFile(file,out);
  console.log(`${path.basename(file)}: ${[...chars].length} characters, ${out.length} bytes`);
 }
}
