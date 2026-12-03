// Worker Playwright local : jamais de JavaScript, sélecteur ou URL fourni par le scénario.
import { chromium, expect } from '@playwright/test';
const result={passed:0,total:0};let browser;
try {
 const {origin,scenarios}=JSON.parse(process.argv[2]);
 if(!/^http:\/\/(?:127\.0\.0\.1|localhost)(?::[1-9]\d{0,4})?$/.test(origin)||!Array.isArray(scenarios)||!scenarios.length||scenarios.length>16)throw new Error();
 const open=async(page,path)=>{await page.goto(origin+path);await expect(page.locator('header time')).toHaveText(/^\d{2}:\d{2}:\d{2}$/);};
 const actions=new Map(Object.entries({cockpit:p=>open(p,'/cockpit'),dashboard:p=>open(p,'/'),inspector:p=>p.getByTestId('inspector-toggle').click(),preview:p=>p.keyboard.press('v'),report:p=>p.getByRole('tab',{name:'Rapport PO'}).click(),mirrorVisible:p=>expect(p.getByRole('region',{name:'Miroir du device'})).toBeVisible(),previewVisible:p=>expect(p.getByRole('region',{name:'Verdict à confirmer'})).toBeVisible(),pdfVisible:p=>expect(p.getByRole('button',{name:'Télécharger .pdf'})).toBeVisible(),pipelineVisible:p=>expect(p.getByTestId('fold-pipeline')).toBeVisible()}));
 for(const s of scenarios)if(!Array.isArray(s.steps)||!s.steps.length||s.steps.length>40||!['dashboard','cockpit'].includes(s.steps[0])||!s.steps.some(k=>typeof k==='string'&&k.endsWith('Visible'))||s.steps.some(k=>!actions.has(k)))throw new Error();
 result.total=scenarios.length;browser=await chromium.launch({headless:true});for(const s of scenarios){const ctx=await browser.newContext({serviceWorkers:'block'});await ctx.route('**/*',route=>{const url=new URL(route.request().url());return url.origin===origin&&route.request().method()==='GET'&&!url.pathname.startsWith('/api/')?route.continue():route.abort();});const page=await ctx.newPage();page.setDefaultTimeout(5000);try{for(const k of s.steps)await actions.get(k)(page);result.passed++;}finally{await ctx.close();}}
} catch { process.exitCode=1; }finally{await browser?.close();console.log(JSON.stringify(result));}
