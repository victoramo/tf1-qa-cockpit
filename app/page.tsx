import Link from 'next/link';
import { ArrowRight, Radar } from 'lucide-react';
import { CAMPAIGN, EXPECTED_VERSION } from '@/lib/mock-fleet';
import CampaignKpis from './_components/campaign-kpis';
import FleetBoard from './_components/fleet-board';
import PipelineBoard from './_components/pipeline-board';
import EcosystemHealth from './_components/ecosystem-health';

export default function DashboardPage() {
  return (
    <div className="mx-auto w-full max-w-[1920px] space-y-8 px-4 py-6 lg:px-6">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="eyebrow flex items-center gap-1.5"><Radar className="h-3.5 w-3.5 text-primary" aria-hidden /> Vue A · piloter</p>
          <h2 className="text-2xl font-light tracking-tight">Dashboard global QA</h2>
          <p className="text-sm text-muted-foreground">{CAMPAIGN.name} · {CAMPAIGN.sprint} · build attendu <span className="font-mono text-foreground">{EXPECTED_VERSION}</span></p>
        </div>
        <Link href="/cockpit" className="btn-primary px-4 py-2 text-sm">
          Agir dans le cockpit <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </section>
      <CampaignKpis />
      <FleetBoard />
      <PipelineBoard />
      <EcosystemHealth />
    </div>
  );
}
