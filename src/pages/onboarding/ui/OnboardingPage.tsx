import { Screen } from '@/shared/ui';
import { OnboardingWizard } from '@/features/onboardingWizard';
import { usePageTitle } from '@/shared/lib';
import { texts } from '../texts';

export function OnboardingPage() {
  usePageTitle(texts.anketa);
  return (
    <Screen>
      <OnboardingWizard />
    </Screen>
  );
}
