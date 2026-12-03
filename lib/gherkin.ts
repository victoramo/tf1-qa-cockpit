// Sous-ensemble BDD volontairement explicite : aucune URL, commande ou expression JS issue du texte.
export const SAMPLE_FEATURE = 'Fonctionnalité: Recette du cockpit\n  Scénario: Vérifier le miroir\n    Étant donné que le cockpit est ouvert\n    Alors le miroir est visible';
export const stepBook = {
  cockpit: {fr:'que le cockpit est ouvert',en:'the cockpit is open',code:"await page.goto('/cockpit');\n  await expect(page.locator('header time')).toHaveText(/^\\d{2}:\\d{2}:\\d{2}$/);"},
  dashboard: {fr:'que le dashboard est ouvert',en:'the dashboard is open',code:"await page.goto('/');"},
  inspector:{fr:'je déplie l’inspecteur',en:'I open the inspector',code:"await page.getByTestId('inspector-toggle').click();"},
  preview:{fr:'je prépare un verdict',en:'I prepare a verdict',code:"await page.keyboard.press('v');"},
  report:{fr:'j’ouvre le rapport PO',en:'I open the PO report',code:"await page.getByRole('tab', {name:'Rapport PO'}).click();"},
  mirrorVisible:{fr:'le miroir est visible',en:'the device mirror is visible',code:"await expect(page.getByRole('region', {name:'Miroir du device'})).toBeVisible();"},
  previewVisible:{fr:'l’aperçu du verdict est visible',en:'the verdict preview is visible',code:"await expect(page.getByRole('region', {name:'Verdict à confirmer'})).toBeVisible();"},
  pdfVisible:{fr:'le téléchargement PDF est proposé',en:'the PDF download is available',code:"await expect(page.getByRole('button', {name:'Télécharger .pdf'})).toBeVisible();"},
  pipelineVisible:{fr:'le pipeline est visible',en:'the pipeline is visible',code:"await expect(page.getByTestId('fold-pipeline')).toBeVisible();"},
} as const;
export type StepKey=keyof typeof stepBook;
const norm=(s:string)=>s.toLowerCase().replace(/[’']/g,"'").replace(/[.!]$/,'').trim();
export function convertFeature(text:string){
 const diagnostics:string[]=[],scenarios:{name:string;steps:StepKey[]}[]=[];let feature='',current:typeof scenarios[number]|undefined;
 if(text.length>32768)diagnostics.push('Limite : 32 K caractères.');else for(const [i,raw] of text.split(/\r?\n/).entries()){
  const line=raw.trim();if(!line||line.startsWith('#')||/^@[\w-]+(?:\s+@[\w-]+)*$/.test(line))continue;
  const problem=(why:string)=>diagnostics.push('Ligne '+(i+1)+' : '+why);
  const title=/^(?:Fonctionnalité|Feature)\s*:\s*(.+)$/i.exec(line);if(title){if(feature||current)problem('Une seule fonctionnalité par fichier.');feature=title[1];continue;}
  const scenario=/^(?:Scénario|Scenario)\s*:\s*(.+)$/i.exec(line);if(scenario){if(!feature)problem('Fonctionnalité manquante.');if(scenarios.some(s=>s.name===scenario[1]))problem('Nom de scénario déjà utilisé.');current={name:scenario[1],steps:[]};scenarios.push(current);continue;}
  const m=/^(?:Étant donné|Etant donné|Soit|Quand|Lorsque|Alors|Et|Mais|Given|When|Then|And|But)\s+(.+)$/i.exec(line);
  const id=m&&(Object.keys(stepBook) as StepKey[]).find(k=>[stepBook[k].fr,stepBook[k].en].some(s=>norm(s)===norm(m[1])));
  if(!current||!id)problem('Non reconnu : '+line.slice(0,160));else current.steps.push(id);
 }
 if(!scenarios.length)diagnostics.push('Aucun scénario reconnu.');
 for(const s of scenarios){if(!['cockpit','dashboard'].includes(s.steps[0]))diagnostics.push(s.name+' : commencer par ouvrir le cockpit ou le dashboard.');if(!s.steps.some(k=>k.endsWith('Visible')))diagnostics.push(s.name+' : assertion manquante.');}
 if(scenarios.length>16||scenarios.some(s=>s.steps.length>40))diagnostics.push('Limite : 16 scénarios, 40 étapes par scénario.');
 const script=diagnostics.length?null:["import { test, expect } from '@playwright/test';",'',...scenarios.map(s=>'test('+JSON.stringify(s.name)+', async ({page}) => {\n'+s.steps.map(k=>'  '+stepBook[k].code).join('\n')+'\n});')].join('\n\n');
 return {feature,scenarios,diagnostics,script};
}
