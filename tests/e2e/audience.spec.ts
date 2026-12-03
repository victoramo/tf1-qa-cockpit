import {test,expect} from '@playwright/test';
import { coverage,recommend,DEMO_AUDIENCE } from '../../lib/audience';
import { FLEET } from '../../lib/mock-fleet';
test('couverture par cohorte et sélection compatible sans appareil occupé',()=>{
 expect(coverage(['livebox','witbe1'],DEMO_AUDIENCE)).toBe(coverage(['livebox'],DEMO_AUDIENCE));expect(coverage(['absent'],DEMO_AUDIENCE)).toBeNull();
 const ids=recommend(FLEET.filter(d=>d.buildTarget==='Android'),DEMO_AUDIENCE).map(d=>d.id);expect(ids).toContain('px8');expect(ids).not.toContain('s24');expect(ids).not.toContain('emu7');
});
test('Deadline courte partagée : recommandation manuelle sans lancer l’installation',async({page})=>{
 await page.goto('/');await page.getByTestId('audience-card').getByRole('button',{name:/Deadline courte/}).click();await page.getByTestId('install-and-rc4').click();const sheet=page.getByTestId('install-sheet');await expect(sheet.getByRole('button',{name:/Deadline courte/})).toHaveAttribute('aria-pressed','true');await sheet.getByRole('button',{name:'Sélectionner les cibles recommandées'}).click();await expect(sheet.getByTestId('target-px8')).toBeChecked();await expect(sheet.getByTestId('target-s24')).not.toBeChecked();await expect(sheet.getByTestId('install-result-px8')).not.toContainText('Téléchargement');
});
test('carte GA4 : cohortes visibles et ouverture sur la bonne cible',async({page})=>{await page.goto('/');const card=page.getByTestId('audience-card');await expect(card.getByText('Tablette · Android',{exact:true})).toBeVisible();await card.getByRole('link',{name:/Ouvrir Pixel 8/}).click();await expect(page.getByTestId('device-trigger')).toHaveAccessibleName(/Pixel 8/);});