import Link from 'next/link';
import { ArrowRight, Radar } from 'lucide-react';
import CampaignKpis, { CampaignHeading } from './_components/campaign-kpis';
import FleetBoard from './_components/fleet-board';
import DashboardSection from './_components/dashboard-section';
import PipelineBoard from './_components/pipeline-board';
import EcosystemHealth from './_components/ecosystem-health';

export default function DashboardPage() {
  return (
    <div className="mx-auto w-full max-w-[1920px] space-y-8 px-4 py-6 lg:px-6">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="eyebrow flex items-center gap-1.5"><Radar className="h-3.5 w-3.5 text-primary" aria-hidden /> Vue A · piloter</p>
          <h2 className="text-2xl font-light tracking-tight">Dashboard global QA</h2>
          <CampaignHeading />
        </div>
        <Link href="/cockpit" className="btn-primary px-4 py-2 text-sm">
          Agir dans le cockpit <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </section>
      <DashboardSection id="campagne" title="KPIs & campagne"><CampaignKpis /></DashboardSection>
      <DashboardSection id="flotte" title="Flotte multi-devices"><FleetBoard /></DashboardSection>
      <DashboardSection id="pipeline" title="Pipeline builds PRÉPROD"><PipelineBoard /></DashboardSection>
      <DashboardSection id="ecosysteme" title="Santé & écosystème"><EcosystemHealth /></DashboardSection>
    </div>
  );
}
