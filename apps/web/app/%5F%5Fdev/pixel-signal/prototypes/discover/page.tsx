import {
  PixelSignalPrototypeChrome,
  PrototypeDiscover,
} from '../../../../../components/pixel-signal/prototypes';

export default function PrototypeDiscoverPage() {
  return (
    <div className="h-[100dvh] md:h-auto md:min-h-[100dvh] flex flex-col overflow-hidden md:overflow-visible bg-[#070B16]">
      <PixelSignalPrototypeChrome active="discover" title="Prototype 04 · Discover" />
      <PrototypeDiscover />
    </div>
  );
}
