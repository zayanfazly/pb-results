import Image from 'next/image';
import { Countdown } from './countdown';

export function Brand() {
  return (
    // The home page is a static file in public/, so this is a full page load, not a <Link>.
    <a href="/" className="brand" aria-label="Pickle Hustlers home">
      <Image src="/arena/pickle-hustlers-logo.png" alt="" width={54} height={54} className="brand-logo" />
      <div>
        <p className="brand-name">Pickle Hustlers</p>
        <p className="brand-clock">
          <Countdown />
        </p>
      </div>
    </a>
  );
}
