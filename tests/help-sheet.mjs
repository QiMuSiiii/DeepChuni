// Every trigger word printed on the QQ help image must be recognised, must also work in a group without mentioning the bot,
// synonyms shown side by side must run the same command, and the subset fonts must contain every printed character.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {brotliDecompressSync} from 'node:zlib';
import {helpSheetCharacters} from '../scripts/subset-help-font.mjs';
const read=name=>readFileSync(new URL('../src/'+name,import.meta.url),'utf8');
const sheet=new Function(read('qqbot-help-commands.js')+';return QQ_HELP_SHEET;')();
const bot=read('qqbot132.js');
const slice=(from,to)=>{const a=bot.indexOf(from),b=bot.indexOf(to,a);assert.ok(a>=0&&b>a,'missing in qqbot132.js: '+from);return bot.slice(a,b);};
const {parse,allowBare}=new Function([
 slice('const QQ132_COMMANDS=','const QQ153_SONG_VERSIONS'),
 slice('const QQ133_MENU_PRESETS=','\n};')+'\n};',
 slice('const QQ195_BARE_CHAT_BLOCK','\nfunction '),
 slice('function qq195AllowBareGroup(','\nfunction '),
 slice('const qq154WebCodePattern','\n'),
 slice('function qq132Parse(','\nfunction ')
].join('\n')+';return {parse:qq132Parse,allowBare:qq195AllowBareGroup};')();
const known=sent=>{
 const got=parse(sent);
 assert.ok(got?.name&&got.name!=='help','help lists an unknown command: '+sent);
 return got;
};
let n=0;
for(const section of sheet.sections)for(const row of section.rows){
 const shown=sent=>{
  const got=known(sent);
  if(row.mention?.includes(sent))assert.ok(!allowBare(sent,got),sent+' works without a mention; remove it from mention');
  else assert.ok(allowBare(sent,got),'command on the help image needs a mention in groups: '+sent);
  n++;return got;
 };
 const sent=row.cmds.map(cmd=>cmd.replace(/[‹›]/g,'')),main=sent.map(shown)[0];
 const withWord=word=>sent[0].replace(/^[^ ]+/,word);
 for(const word of row.also||[])assert.deepEqual(shown(withWord(word)),main,`${word} is not a synonym of ${sent[0]}`);
 // Shown on the /qq-bot page only.
 for(const word of row.words||[])known(withWord(word));
 for(const ex of row.ex||[])known(ex);
}
// Reads the character map (cmap format 4 or 12) of a WOFF2 file.
function woff2Characters(buf){
 let pos=48;
 const base128=()=>{let v=0,b;do{b=buf[pos++];v=v*128+(b&127);}while(b&128);return v;};
 const tables=[];
 for(let i=buf.readUInt16BE(12);i>0;i--){
  const flags=buf[pos++],index=flags&63,version=flags>>6;
  if(index===63)pos+=4;
  const length=base128(),glyphs=index===10||index===11;
  tables.push({index,length:(glyphs?version!==3:version!==0)?base128():length});
 }
 const data=brotliDecompressSync(buf.subarray(pos,pos+buf.readUInt32BE(20)));
 let start=0;for(const table of tables){if(table.index===0)break;start+=table.length;}
 const cmap=data.subarray(start),found=new Set();
 for(let i=0;i<cmap.readUInt16BE(2);i++){
  const at=cmap.readUInt32BE(4+i*8+4),format=cmap.readUInt16BE(at);
  if(format===12)for(let g=0;g<cmap.readUInt32BE(at+12);g++){
   for(let c=cmap.readUInt32BE(at+16+g*12);c<=cmap.readUInt32BE(at+20+g*12);c++)found.add(c);
  }
  if(format===4){
   const seg=cmap.readUInt16BE(at+6);
   for(let g=0;g<seg;g+=2)for(let c=cmap.readUInt16BE(at+16+seg+g);c<=cmap.readUInt16BE(at+14+g)&&c<0xffff;c++)found.add(c);
  }
 }
 return found;
}
const chars=await helpSheetCharacters();
for(const name of ['medium','bold']){
 const has=woff2Characters(readFileSync(new URL(`../src/assets/help-sc-${name}.woff2`,import.meta.url)));
 assert.deepEqual([...chars].filter(c=>!has.has(c.codePointAt(0))),[],`help-sc-${name}.woff2 lacks characters; run scripts/subset-help-font.mjs`);
}
console.log('PASS help sheet: '+n+' commands on the image recognised, usable without a mention unless marked');
