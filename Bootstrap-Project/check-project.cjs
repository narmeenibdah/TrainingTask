// Dependency-free checks for this static, eleven-page training project.
const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const pages = fs.readdirSync('.').filter(p=>p.endsWith('.html'));
let problems=[];
const expect=(condition,message)=>{if(!condition)problems.push(message);};
const documents=Object.fromEntries(pages.map(p=>[p,fs.readFileSync(p,'utf8')]));
for(const [file,html] of Object.entries(documents)) {
  const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
  expect(ids.length===new Set(ids).size,`${file}: duplicate IDs`);
  expect((html.match(/<h1\b/g)||[]).length===1,`${file}: expected one h1`);
  expect(html.includes('id="main-content"'),`${file}: main landmark missing`);
  expect((html.match(/bootstrap\.bundle/g)||[]).length===1,`${file}: Bootstrap bundle count`);
  expect((html.match(/src="site.js"/g)||[]).length===1,`${file}: shared JS count`);
  expect(html.includes('site-footer'),`${file}: shared footer missing`);
  expect((html.match(/aria-current="page"/g)||[]).length===2,`${file}: desktop/mobile current page`);
  for(const m of html.matchAll(/(?:href|src|data-bs-target)="([^"]+)"/g)) {
    const url=m[1];
    if(/^(https?:|mailto:|tel:)/.test(url))continue;
    const [target,hash]=url.split('#');
    const local=target.split('?')[0];
    expect(!local||fs.existsSync(local),`${file}: missing ${url}`);
    if(hash)expect((local?documents[local]:html)?.includes(`id="${hash}"`),`${file}: missing anchor ${url}`);
  }
  for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(m[1],{filename:file});
}
for(const file of ['site.js','content-data.js'])new vm.Script(fs.readFileSync(file,'utf8'),{filename:file});
const context={window:{}}; vm.runInNewContext(fs.readFileSync('content-data.js','utf8'),context);
for(const [file,html] of Object.entries(documents))for(const m of html.matchAll(/data-detail-kind="([^"]+)" data-detail-index="(\d+)"/g))expect(!!context.window.techPointContent[m[1]]?.[Number(m[2])],`${file}: missing modal data`);
expect(pages.length===11,'Expected eleven pages');
if(problems.length){console.error(problems.join('\n'));process.exitCode=1;}else console.log('PASS: 11 pages; local links and anchors; unique IDs; navigation states; script syntax; detail records.');
