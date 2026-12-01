import {
  PixelSignalPrototypeChrome,
  PrototypeOnboarding,
} from '../../../../../components/pixel-signal/prototypes';

export default function PrototypeOnboardingPage() {
  return (
    <>
      <PixelSignalPrototypeChrome
        active="onboarding"
        title="Prototype 03 · Account & 5-Step Onboarding"
      />
      <PrototypeOnboarding />
    </>
  );
}
