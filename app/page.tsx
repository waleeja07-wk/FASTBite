import { AssistantPanel } from '@/components/AssistantPanel';

export default function MenuPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <AssistantPanel />
      <section className="rounded-2xl border border-line bg-card p-6">
        <h1 className="font-heading text-2xl font-semibold text-ink">
          Menu (Member A)
        </h1>
        <p className="mt-2 text-sm text-muted">
          Live cafe menu and cart builder will be implemented here.
        </p>
      </section>
    </div>
  );
}
