import { expect,test } from '@playwright/test';
test('le formulaire adapte le protocole et explique un refus serveur sans créer de service local', async ({page})=>{
  await page.route('**/api/integrations/services',r=>r.fulfill({status:403,json:{error:'Accès au registre refusé.'}}));
  await page.goto('/');await page.getByRole('button',{name:'Ajouter un service'}).click();const form=page.getByRole('dialog');
  await form.getByLabel('Protocole').selectOption('mcp');await form.getByLabel('Nom du service').fill('QA externe');await form.getByLabel('Fonction').fill('Recette');
  await form.getByLabel('Transport MCP').selectOption('command');await form.getByLabel('Alias de commande').fill('qa-local');
  await form.getByRole('button',{name:'Enregistrer'}).click();await expect(form.getByRole('alert')).toContainText('refusé');
  await form.getByLabel('Protocole').selectOption('simulated');await expect(form.getByLabel('Alias de commande')).toHaveCount(0);
});