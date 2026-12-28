import { StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';

// Each island replaces the readable HTML already inside its mount point, so a
// page still makes sense if this script never runs.
function mount(selector: string, load: (el: HTMLElement) => Promise<ReactNode>) {
  const el = document.querySelector<HTMLElement>(selector);
  if (!el) return;
  load(el)
    .then((node) => {
      createRoot(el).render(<StrictMode>{node}</StrictMode>);
      el.dataset.ready = 'true';
    })
    .catch((error) => console.error('PVL island not loaded:', selector, error));
}

mount('[data-island="flow"]', async () => { const { Flow } = await import('./Flow'); return <Flow />; });
mount('[data-island="story"]', async () => { const { Story } = await import('./Story'); return <Story />; });
mount('[data-island="family"]', async () => { const { Family } = await import('./Family'); return <Family />; });
mount('[data-island="companies"]', async () => { const { Companies } = await import('./Companies'); return <Companies />; });
mount('[data-island="modules"]', async () => { const { Modules } = await import('./Modules'); return <Modules />; });
mount('[data-island="platform"]', async () => { const { Platform } = await import('./Platform'); return <Platform />; });

// The islands change the height of the page while they load. Keep a deep link in
// place until they settle, or until the visitor moves.
const id = decodeURIComponent(location.hash.slice(1));
const target = id && document.getElementById(id.startsWith('module-') ? 'modules' : id);
if (target) {
  const hold = new ResizeObserver(() => target.scrollIntoView({ behavior: 'instant' }));
  const stop = () => hold.disconnect();
  hold.observe(document.body);
  setTimeout(stop, 4000);
  for (const event of ['wheel', 'touchstart', 'pointerdown', 'keydown']) addEventListener(event, stop, { once: true, passive: true });
}
