import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import {readFileSync,writeFileSync,cpSync,mkdirSync,mkdtempSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {setTimeout as wait} from 'node:timers/promises';

const root='http://localhost:3010', real=process.argv.includes('--existing');
const base=real?'http://localhost:3000':root;
let api,web,browser,step='startup',errors=[];
const launch=(bin,args,cwd)=>spawn(bin,args,{cwd,windowsHide:true,stdio:'ignore'});
async function ready(url,child){
  for(let i=0;i<60;i++){
    if(child?.exitCode!=null)throw Error('server stopped '+child.exitCode);
    try{if((await fetch(url)).ok)return}catch{}
    await wait(400);
  }
  throw Error('Server offline');
}
const go=async(p,path)=>{if(p.url().split('#')[0]===base+path.split('#')[0])await p.goto('about:blank');await p.goto(base+path)};
const btn=(p,name)=>p.getByRole('button',{name,exact:typeof name==='string'}).first();
const see=(p,t)=>p.getByText(t,{exact:typeof t==='string'}).filter({visible:true}).first().waitFor();
const click=(p,t)=>btn(p,t).click();
const check=t=>{step=t;console.log(t)};
try{
  let file='../WorkBridge-demo-logins.txt';
  if(!real){
    mkdirSync('.qa',{recursive:true});
    const dir=mkdtempSync('.qa/run-'),cwd=resolve(dir,'project/backend');
    mkdirSync(cwd,{recursive:true});
    for(const name of ['app','migrations','alembic.ini','demo.py'])cpSync('backend/'+name,cwd+'/'+name,{recursive:true,filter:path=>!path.includes('__pycache__')});
    for(const [path,before,after] of [['demo.py','port=8001','port=8011'],['app/database.py','localhost:3000','localhost:3010']]){
      const target=cwd+'/'+path;
      writeFileSync(target,readFileSync(target,'utf8').replaceAll(before,after));
    }
    file=dir+'/WorkBridge-demo-logins.txt';
    api=launch(resolve(process.platform==='win32'?'backend/.venv/Scripts/python.exe':'backend/.venv/bin/python'),['demo.py'],cwd);
    cpSync('.next/static','.next/standalone/.next/static',{recursive:true});
    web=spawn(process.execPath,['server.js'],{cwd:resolve('.next/standalone'),windowsHide:true,stdio:'ignore',env:{...process.env,PORT:'3010',HOSTNAME:'127.0.0.1'}});
    await ready('http://127.0.0.1:8011/api/v1/ready',api);
  }
  await ready(base+'/demo',web);
  browser=await chromium.launch({channel:'chrome',headless:true});
  const pages={};
  for(const line of readFileSync(file,'utf8').split(/\r?\n/).filter(l=>l.includes('@workbridge.test'))){
    const [role,email,password]=line.trim().split(/\s+/);
    check('Login '+role);
    const p=pages[role]=await browser.newPage({viewport:{width:1400,height:950}});
    p.setDefaultTimeout(9000);
    p.on('dialog',d=>d.accept());
    p.on('pageerror',e=>errors.push(role+' '+e.name+' '+e.message.slice(0,100)));
    if(!real)await p.route('http://127.0.0.1:8001/**',r=>r.continue({url:r.request().url().replace(':8001/',':8011/')}));
    await p.goto(base+'/demo');
    await p.locator('[name=email]').fill(email);
    await p.locator('[name=password]').fill(password);
    await click(p,'Sign in to demo');
    await see(p,new RegExp('Local demo · '+role,'i'));
    assert.equal(await btn(p,'Employer').count(),role==='Employer'?1:0);
    await click(p,'Events');
    await see(p,'Community events');
    assert.equal(await btn(p,'Publish event').count(),role==='Organizer'?1:0);
    if(real)await see(p,/2027-01-06/);
  }
  assert.equal(Object.keys(pages).length,5);
  const {Student:s,Employer:e,Tutor:t,Organizer:o,Contributor:c}=pages;
  if(!real){
    check('Publish, register and cancel event');
    await o.locator('[name=title]').fill('Campus Meetup');
    await o.locator('[name=day]').fill('2030-01-01');
    await o.locator('[name=venue]').fill('Auditorium');
    await click(o,'Publish event');await see(o,'Campus Meetup');
    await click(s,'Refresh');await click(s,'Register');await see(s,'Cancel registration');
    await click(o,'Refresh');await see(o,/1 registered.*Nina/);await click(s,'Cancel registration');await see(s,'Register');
    check('Volunteer, service and client briefs');
    for(const [id,owner,decision] of [['free-1',o,'Accept'],['vol-1',o,'Decline'],['srv-1',c,'Accept'],['brief-1',e,'Accept']]){
      check(id);
      await go(s,'/offers/'+id);
      await s.locator('[name=message]').fill('Available for the full project');
      await s.locator('[name=preferred]').fill('Tuesday');
      await click(s,id==='srv-1'?'Request booking':'Submit application');
      await see(s,/pending/i);await go(owner,'/#received');await click(owner,decision);
      await see(owner,decision==='Accept'?/^accepted$/i:/^declined$/i);
      await go(s,'/offers/'+id);await see(s,decision==='Accept'?/^accepted$/i:/^declined$/i);
    }
    check('Tutor booking');
    await go(s,'/tutors/sana');await click(s,'Book tutor');await see(s,/Request sent/);
    await go(t,'/#academic');await click(t,'Accept');await see(t,/confirmed/i);
    await go(s,'/#academic');await click(s,'Cancel booking');await see(s,/cancelled/i);
    check('Job and employer review');
    for(const person of [s,c]){
      await go(person,'/');await person.getByText('Create a monthly sales summary',{exact:true}).first().click();
      await click(person,'Apply Now');await see(person,'Pending review');
    }
    await go(e,'/');await click(e,'Applications');
    for(const [name,decision] of [['Ayaan Das','Reject'],['Nina Roy','Approve']]){
      const row=e.locator('article').filter({hasText:name}).first();
      await click(row,decision);await click(row,'Confirm');await see(row,decision==='Approve'?/approved/i:/rejected/i);
    }
    check('Work agreement and submission');
    const work=async p=>{await go(p,'/');await click(p,/^Work \(1\)/)};
    const act=async(p,b,txt,next)=>{if(txt)await p.locator('textarea:visible').first().fill(txt);await click(p,b);await see(p,next)};
    await work(s);await act(s,'Accept agreement','','In progress');
    await s.getByText('Message or raise a dispute').click();
    await s.getByLabel('Message or dispute details').fill('Check scope');
    await click(s,'Raise dispute');await see(s,/Paused · Open dispute/);
    await work(e);await e.getByLabel('Message or dispute details').fill('Scope confirmed');await click(e,'Send message');await see(e,'Scope confirmed');
    await work(s);await s.getByLabel('Message or dispute details').fill('Agreed');await click(s,'Resolve dispute');await see(s,'In progress');
    await act(s,'Submit work','Delivery','Ready for review');
    await work(e);await act(e,'Approve completion','Great work','Completed');
    await go(s,'/');await click(s,'Skill Passport');await see(s,'Create a monthly sales summary');
    check('Create a new employer listing');
    await go(e,'/');await click(e,'Post Work');
    await e.locator('textarea').first().fill('Build a React website for INR 3200 in 6 hours on Fridays');
    await click(e,'Draft assignment');
    await e.getByLabel('Title',{exact:true}).fill('Project showcase');
    await click(e,'Approve & Publish Listing');await see(e,/Task published/);
    await go(s,'/');await see(s,'Project showcase');
    check('Mobile navigation');
    await s.setViewportSize({width:390,height:844});await click(s,'Events');await click(s,'Volunteering');await click(s,'Free');
    await see(s,/Free volunteering/);
    assert.ok(await s.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  assert.deepEqual(errors,[]);
  console.log('PASS');
}catch(err){
  console.error('FAILED',step,err.name,step.startsWith('Login')?'':err.message.slice(0,400),errors);
  if(browser&&!real)for(const context of browser.contexts())for(const p of context.pages()){
    console.log(p.url().split('?')[0],(await p.locator('body').innerText().catch(()=>'')).slice(-260));
  }
  process.exitCode=1;
}finally{await browser?.close();api?.kill();web?.kill()}
