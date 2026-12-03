import type { Metadata } from 'next';
import CockpitClient from './_components/cockpit-client';

export const metadata: Metadata = {
  title: 'Cockpit de travail QA — TF1+',
  description: 'Miroir device, inspecteur Data/TMS & Pub, validation et preuves en un seul écran.',
};

type Params = { device?: string | string[]; build?: string | string[]; campaign?: string | string[] };
export default async function CockpitPage({ searchParams }: { searchParams: Promise<Params> }) {
  const sp = await searchParams;
  const param = (v: string | string[] | undefined) => v === undefined ? null : typeof v === 'string' && v ? v : '!invalid';
  const device = param(sp.device), build = param(sp.build), campaign = param(sp.campaign);
  return <CockpitClient key={JSON.stringify([device,build,campaign])} initialDevice={device} build={build} campaign={campaign} />;
}
