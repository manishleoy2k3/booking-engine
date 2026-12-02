import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import Widget from './Widget.tsx';

const scriptEl = document.currentScript as HTMLScriptElement | null;
const params = new URLSearchParams(window.location.search);

const propertySlug =
  params.get('propertySlug') ??
  scriptEl?.getAttribute('data-property-slug') ??
  'hotel-baidyanatham-inn';

const targetId = scriptEl?.getAttribute('data-target') ?? 'booking-widget-root';
const mountEl = document.getElementById(targetId) ?? document.getElementById('booking-widget-root');

if (mountEl) {
  createRoot(mountEl).render(
    <StrictMode>
      <Widget propertySlug={propertySlug} />
    </StrictMode>
  );
}
