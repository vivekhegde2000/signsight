import type { Theme } from '@/lib/theme';

import { PrinciplesSection } from './PrinciplesSection';
import { StepsSection } from './StepsSection';
import { WelcomeHero } from './WelcomeHero';

/**
 * First screen while the app is being built (M0). From M1 the project list takes
 * over and this becomes the first-run introduction.
 */
export function WelcomePage({ theme }: { theme: Theme }) {
  return (
    <>
      <WelcomeHero theme={theme} />
      <StepsSection />
      <PrinciplesSection />
    </>
  );
}
