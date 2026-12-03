import {analyzeTest} from './qa-analysis';
import {KB_ARTICLES} from './mock-content';
import {coverage,recommend,shareLabel} from './audience';
import type {QaState} from './store-types';
export function localAnswer(question:string,s:QaState){const q=question.toLocaleLowerCase('fr');const device=s.fleet.find(d=>d.id===s.activeDeviceId),test=s.tests.find(t=>t.id===s.currentTestId);const hits=s.hits.filter(h=>h.device===device?.short&&h.session===s.session&&h.source==='cockpit');const a=analyzeTest(test,hits);const head=s.activeExecution+' · '+(device?.short??'Cible inconnue')+' · '+(test?.key??'Aucun test');let advice:string;
 if(/verdict|valid|pass|fail|hit|pub|tracking|donnée/.test(q))advice='Suggestion : '+a.suggestion+'. '+a.reasons.slice(0,3).join(' ')+' Vérifiez les preuves dans Fil & Validation ; V prépare seulement l’aperçu.';
 else if(/priorit|deadline|audience|flotte/.test(q)){const picks=recommend(s.fleet,s.audience);advice='Priorité ('+s.audienceOrigin+') : '+picks.map(d=>d.short).join(', ')+'. Couverture sans doublon : '+shareLabel(coverage(picks.map(d=>d.id),s.audience))+'.';}
 else if(/install|build|release/.test(q))advice='Installé : '+(device?.installedBuild??'aucun')+'. Dans Pipeline, choisissez la fiche pour ouvrir la campagne ou Installer pour modifier les appareils sélectionnés. Ces actions sont distinctes.';
 else if(/anomal|ticket|preuve/.test(q))advice=s.anomalies.length+' anomalie(s) dans cette campagne, '+s.captures.length+' preuve(s). A prépare le brouillon ; relisez les pièces et la destination avant confirmation.';
 else if(/scénario|étape|test|gherkin/i.test(q))advice=test?'Étapes du test : '+test.steps.join(' → ')+'. Le Hub convertit les scénarios Gherkin reconnus en .spec.ts.':'Sélectionnez un test dans le plan.';
 else{const kb=KB_ARTICLES.find(k=>k.tags.some(t=>q.includes(t.toLowerCase())));advice=kb?kb.title+' — '+kb.body:'Je peux expliquer le verdict, proposer les appareils prioritaires, guider une installation ou préparer un constat. Précisez le sujet.';}
 return head+'\n'+advice;
}
