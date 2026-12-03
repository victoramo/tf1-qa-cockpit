import { expect,test } from '@playwright/test';
import { useQa } from '../../lib/qa-store';
test('les préférences sont indépendantes et les notifications dédupliquées',()=>{
 useQa.setState(useQa.getInitialState(),true);const qa=useQa.getState;qa().toggleSection('pipeline');expect(qa().folded).toEqual(['pipeline']);
 const event={id:'delivered-a',source:'Builds' as const,title:'Build livrée',detail:'Android',origin:'Démo' as const};qa().notify(event);qa().markRead(event.id);qa().notify(event);expect(qa().inbox.filter(x=>x.id===event.id)).toHaveLength(1);expect(qa().inbox.find(x=>x.id===event.id)?.read).toBe(true);
});