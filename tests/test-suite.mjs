// The test tooling's own test: classification, change-based selection (what must never be skipped),
// and how failures, timeouts, retries and network access are reported.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdirSync,mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import {ROOT,matchNames,offSitePatterns,planBrowserTests,runTests,suiteConfig,suiteNames,testKind,references} from '../scripts/test-suite.mjs';

const names=suiteNames(),browser=names.filter(n=>testKind(n)!=='node'),source=n=>readFileSync(path.join(ROOT,'tests',n+'.mjs'),'utf8');
const {helpers,exclude,render}=suiteConfig();
// Every file in tests/ is a test, a helper or an exclusion with a reason; none is silently left out.
assert.deepEqual(readdirSync(path.join(ROOT,'tests')).filter(f=>f.endsWith('.mjs')).map(f=>f.slice(0,-4)).sort(),[...names,...helpers,...Object.keys(exclude)].sort());
for(const [name,reason] of Object.entries(exclude))assert.ok(reason.length>20,`${name}: an exclusion needs a reason`);
// Kind follows what the test does, not its name.
for(const n of names)if(!render.includes(n))assert.equal(testKind(n),/\blaunch(Browser|PersistentContext)?\(/.test(source(n))||n.endsWith('-browser')?'browser':'node',n);

// Selection. A file is off-site only when the production workflow says so; everything else, known or
// not, needs every browser test.
assert.ok(offSitePatterns().includes('docs/**'));
const scope=(...files)=>planBrowserTests(files).scope;
const tracked=execFileSync('git',['ls-files','-z'],{cwd:ROOT,encoding:'utf8',maxBuffer:2**26}).split('\0').filter(Boolean);
for(const f of tracked.filter(f=>/^(src|drizzle|services|deploy|ops)\/|^(package(-lock)?|VERSION)\.json$|^scripts\/(compose|build|build-cloudflare|prepare-[\w-]+|package-selfhost|d1-migrations|local-db|jacket-assets90|social-bucket100)\.mjs$/.test(f)&&!/\.md$/.test(f)))assert.equal(scope(f),'full',f);
for(const f of ['new-directory/file.js','.github/workflows/ci.yml','.github/workflows/deploy-prod.yml','.github/workflows/new.yml','scripts/dx-ci.mjs','scripts/test-suite.mjs','tests/suite.json','tests/no-network.mjs'])assert.equal(scope(f),'full',f);
assert.equal(scope('docs/UI_DESIGN_SYSTEM.md','src/domain.js'),'full','one site file is enough');
assert.equal(scope('docs/UI_DESIGN_SYSTEM.md','CHANGELOG.md','tests/domain.mjs'),'none');
// Off-site files that browser tests use select exactly those tests, also through helpers and scripts.
// A test that opens files under names only known at run time is selected with every helper or tool.
const picks=f=>planBrowserTests([f]).tests,opaque=picks('.github/dev/seed.mjs').filter(n=>picks('tools/deepchuni-sync/collector.js').includes(n)),chosen=f=>picks(f).filter(n=>!opaque.includes(n));
for(const n of ['style-golden','v147-filter-drawer-browser','export-fitted-range-browser'])assert.ok(opaque.includes(n),n);
assert.ok(opaque.length<30,'most tests say what they open: '+opaque.length);
assert.deepEqual(chosen('.github/dev/seed.mjs'),['dev-handoff-browser']);
assert.deepEqual(chosen('tools/deepchuni-sync/collector.js'),['v225-direct-collector']);
// A helper, fixture or tool that no test names may be used in a way the source does not show: run everything.
// (In parts, so that this file does not name them.)
for(const parts of [['tests','unknown-helper.mjs'],['tests','deleted-browser.mjs'],['tests','fixtures','scores.json'],['docs','new-data.json'],['tools','new-tool','index.js'],['scripts','dx-unknown.mjs']])assert.equal(scope(parts.join('/')),'full',parts.join('/'));
assert.equal(scope('CHANGELOG.md','docs/research/assets/picture.png'),'none','documents and their pictures');
// What the source says about the files it opens.
const refs=code=>{const {exact,prefixes,opaque}=references(code,'tests/a.mjs');return {exact:exact.filter(p=>p.startsWith('tests/')),prefixes,opaque};};
assert.deepEqual(refs("import x from './b.mjs';await import('./c.mjs')"),{exact:['tests/b.mjs','tests/c.mjs'],prefixes:[],opaque:false});
assert.deepEqual(refs("read('./fixtures/'+name)").prefixes,['tests/fixtures/','fixtures/']);
assert.deepEqual(refs('import(`./helper-${kind}.mjs`)'),{exact:[],prefixes:['tests/helper-','helper-'],opaque:true});
assert.deepEqual(refs("path.join(root,'tests','data',name)").prefixes.includes('tests/data/'),true);
assert.deepEqual(refs("path.join(root,'tests','data.json')").exact,['tests/data.json','tests/tests/data.json'].filter(p=>p==='tests/data.json'||p==='tests/tests/data.json').sort((a,b)=>b.length-a.length));
for(const code of ['import(file)','await import(pathToFileURL(file))','readdirSync(dir)','globSync(pattern)','readFileSync(file)','readFile(path.join(dir,name))','readFileSync(`${dir}/x.json`)'])assert.equal(refs(code).opaque,true,code);
assert.equal(refs("readFileSync('tests/b.json');readFile(new URL('./b.json',import.meta.url))").opaque,false);
assert.deepEqual(references("a.split('/');read(root+'/tests/b.json')",'.github/dev/x.mjs').exact,['','tests/b.json'].slice(1),'a lone slash is not a directory');
for(const n of browser)assert.ok(planBrowserTests([`tests/${n}.mjs`]).tests.includes(n),n);
const users=browser.filter(n=>source(n).includes('preview-server.mjs'));
assert.ok(users.length>50);
for(const n of users)assert.ok(planBrowserTests(['tests/preview-server.mjs']).tests.includes(n),n);
assert.equal(planBrowserTests(['.github/dev/config.mjs']).workerd,true);
assert.equal(planBrowserTests(['docs/DEV_SITE.md']).workerd,false);
assert.equal(planBrowserTests(['src/server.js']).workerd,true);
assert.deepEqual(matchNames(names,['domain']),['domain'],'an exact name is not a pattern');
assert.ok(matchNames(names,['tests/render-service.mjs','render-w']).includes('render-worker-e2e'));
assert.ok(planBrowserTests(['scripts/dx-runtime.mjs']).tests.includes('style-golden'),'through scripts/dx-style-golden.mjs');

// Execution.
mkdirSync(path.join(ROOT,'.work'),{recursive:true});
const dir=path.relative(ROOT,mkdtempSync(path.join(ROOT,'.work/test-suite-'))).replaceAll('\\','/');
try{
 const add=(name,code)=>writeFileSync(path.join(ROOT,dir,name+'.mjs'),code);
 add('pass',`console.log('fine')`);
 add('fail',`throw new Error('expected failure')`);
 add('hang',`setInterval(()=>{},1000)`);
 add('flaky',`import fs from 'node:fs';const f=new URL('./ran',import.meta.url);if(!fs.existsSync(f)){fs.writeFileSync(f,'');throw new Error('first run');}`);
 add('online',`import http from 'node:http';import assert from 'node:assert/strict';
const local=http.createServer((q,s)=>s.end('ok')).listen(0,'127.0.0.1',async()=>{
 assert.equal(await (await fetch('http://127.0.0.1:'+local.address().port)).text(),'ok');
 const error=await fetch('https://deepchuni.invalid/').then(()=>null,e=>e);
 assert.match(String(error?.cause?.message),/Test tried to reach deepchuni\\.invalid/);
 local.closeAllConnections();local.close();
});`);
 const seen=[],results=await runTests(['pass','fail','flaky','online'],{dir,jobs:4,timeoutMs:20000,retries:1,onResult:r=>seen.push(r.file)});
 const by=Object.fromEntries(results.map(r=>[path.basename(r.file,'.mjs'),r]));
 assert.equal(seen.length,4);
 assert.deepEqual(Object.entries(by).map(([n,r])=>[n,r.passed,Boolean(r.flaky),r.timedOut]),[['fail',false,false,false],['flaky',true,true,false],['online',true,false,false],['pass',true,false,false]],by.online?.output);
 assert.match(by.fail.output,/expected failure/);
 assert.match(by.flaky.firstOutput,/first run/,'a retry keeps the first failure visible');
 assert.match(by.fail.firstOutput,/expected failure/,'also when the retry fails');
 const [hung]=await runTests(['hang'],{dir,timeoutMs:1000});
 assert.deepEqual([hung.passed,hung.timedOut],[false,true]);
 // A retry waits for the other tests: this one passes only when the slow one is done.
 add('slow',`import fs from 'node:fs';setTimeout(()=>fs.writeFileSync(new URL('./slow-done',import.meta.url),''),1500);`);
 add('crowded',`import fs from 'node:fs';if(!fs.existsSync(new URL('./slow-done',import.meta.url)))throw new Error('too busy');`);
 const order=[],note=what=>r=>order.push(what+' '+path.basename(r.file,'.mjs')),alone=await runTests(['crowded','slow'],{dir,jobs:2,timeoutMs:20000,retries:1,onRetry:note('retry later'),onResult:note('done')});
 assert.deepEqual(order,['retry later crowded','done slow','done crowded'],'the first failure is shown at once');
 assert.deepEqual(alone.map(r=>[path.basename(r.file,'.mjs'),r.passed,Boolean(r.flaky)]),[['crowded',true,true],['slow',true,false]]);
}finally{rmSync(path.join(ROOT,dir),{recursive:true,force:true});}
console.log(`PASS test-suite: ${names.length} tests classified, off-site selection is fail-closed, failures, timeouts, retries and network access are reported.`);
