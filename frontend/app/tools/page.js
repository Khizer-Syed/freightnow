import PublicPage from '@/components/site/PublicPage';
import Calculators from '@/components/site/Calculators';

export const metadata = {
  title: 'Shipping calculators | International Freight Forwarders',
  description: 'Dimensional weight, air chargeable weight, CBM and LTL freight class calculators, in imperial and metric units.',
};

export default function ToolsPage() {
  return (
    <PublicPage wide crumbs={[{ label: 'Shipping calculators' }]} kicker="Free tools" title="Shipping calculators"
      intro="Work out what you will be charged on before you quote: dimensional weight, air chargeable weight, cubic metres and LTL freight class, in imperial or metric.">
      <Calculators />
    </PublicPage>
  );
}
