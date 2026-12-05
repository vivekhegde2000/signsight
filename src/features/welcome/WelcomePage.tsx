import type { Theme } from '@/lib/theme';

import { PrinciplesSection } from './PrinciplesSection';
import { StepsSection } from './StepsSection';
import { WelcomeHero } from './WelcomeHero';

interface WelcomePageProps {
  theme: Theme;
  /** Start the flow: open the "start with a photo" dialog. */
  onStart: () => void;
}

/** The introduction, shown on the home screen until the first board exists. */
export function WelcomePage({ theme, onStart }: WelcomePageProps) {
  return (
    <>
      <WelcomeHero theme={theme} onStart={onStart} />
      <StepsSection />
      <PrinciplesSection />
    </>
  );
}
