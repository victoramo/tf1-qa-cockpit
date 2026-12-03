import {expect,test} from '@playwright/test';
test('repli indépendant persistant et cloche commune',async({page})=>{
 await page.goto('/');const fold=page.getByTestId('fold-pipeline');await fold.click();await page.reload();await expect(fold).toHaveAttribute('aria-expanded','false');await expect(page.getByTestId('fold-flotte')).toHaveAttribute('aria-expanded','true');await fold.click();await expect(page.getByTestId('release-and-rc4')).toBeVisible();
 await page.getByTestId('notice-bell').click();await page.getByRole('button',{name:'Tout marquer comme lu'}).click();await page.keyboard.press('Escape');await page.goto('/cockpit');await expect(page.getByTestId('notice-bell')).toHaveAccessibleName(/0 non lu/);
});