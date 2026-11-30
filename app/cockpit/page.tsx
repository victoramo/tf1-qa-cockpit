import type { Metadata } from 'next';
import CockpitClient from './_components/cockpit-client';

export const metadata: Metadata = {
  title: 'Cockpit de travail QA — TF1+',
  description: 'Miroir device, inspecteur Data/TMS & Pub, validation et preuves en un seul écran.',
};

export default async function CockpitPage({ searchParams }: { searchParams: Promise<{ device?: string | string[] }> }) {
  const sp = await searchParams;
  const device = typeof sp?.device === 'string' ? sp.device : null;
  return <CockpitClient initialDevice={device} />;
}
