import { AssistantPanel } from '@/components/AssistantPanel';
import { MenuBrowser } from '@/components/menu/MenuBrowser';

export default function MenuPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="space-y-1">
        <h1 className="font-heading text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          What are you craving?
        </h1>
        <p className="text-sm text-muted sm:text-base">
          Skip the line. Order from your phone.
        </p>
      </header>

      <AssistantPanel />

      <MenuBrowser />
    </div>
  );
}
