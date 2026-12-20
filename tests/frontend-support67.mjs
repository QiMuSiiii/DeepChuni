import {readFileSync} from 'node:fs';
// Older focused VM harnesses do not load the full browser bundle. Include the
// actual v67 readers/markup they now depend on; browser tests cover DOM wiring.
const src=new URL('../src/',import.meta.url),read=name=>readFileSync(new URL(name,src),'utf8');
export const frontendSupport67=read('score-domain.js')+'\n'+read('score-editor.js').split('function detailScoreEditorSection(')[0]+'\n'+read('interface67.js');
