import {execFile} from 'node:child_process';
import {join} from 'node:path';
import {promisify} from 'node:util';
import {z} from 'zod';
import {authorizeRegistry,RegistryError} from '@/lib/integrations/registry.server';
import {boundedJson} from '@/lib/integrations/transport.server';
import {convertFeature} from '@/lib/gherkin';
let busy=false;const headers={'Cache-Control':'no-store'};
export async function POST(req:Request){try{await authorizeRegistry(req);if(process.env.QA_RUNNER_ENABLED!=='1')throw new RegistryError(503,'Runner local non activé.');if(busy)throw new RegistryError(409,'Runner occupé.');const value=z.strictObject({feature:z.string().max(32768)}).safeParse(await boundedJson(new Response(req.body),65536));if(!value.success)throw new RegistryError(400,'Scénario invalide.');const plan=convertFeature(value.data.feature);if(!plan.script)throw new RegistryError(422,'Étapes non prises en charge.');if(busy)throw new RegistryError(409,'Runner occupé.');busy=true;
 try{const env:NodeJS.ProcessEnv={NODE_ENV:process.env.NODE_ENV};for(const k of ['PATH','SystemRoot','TEMP','TMP','USERPROFILE','HOME','LOCALAPPDATA','PLAYWRIGHT_BROWSERS_PATH'])if(process.env[k])env[k]=process.env[k];
 const {stdout}=await promisify(execFile)(process.execPath,[join(process.cwd(),'scripts','qa-runner.mjs'),JSON.stringify({origin:process.env.QA_RUNNER_ORIGIN??'http://127.0.0.1:3000',scenarios:plan.scenarios.map(({steps})=>({steps}))})],{env,timeout:45000,maxBuffer:8192,windowsHide:true});const report=z.object({passed:z.number().int(),total:z.number().int()}).parse(JSON.parse(stdout));if(report.total!==plan.scenarios.length||report.passed!==report.total)throw new Error();return Response.json(report,{headers});}finally{busy=false;}
 }catch(e){return Response.json({error:e instanceof RegistryError?e.message:'Échec du run : vérifier le navigateur, le poste cible ou les assertions.'},{headers,status:e instanceof RegistryError?e.status:502});}}
