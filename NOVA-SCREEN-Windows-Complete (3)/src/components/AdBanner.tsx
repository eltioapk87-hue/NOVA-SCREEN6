import { useMemo } from 'react';
import type { LanguageCode } from '../types';

interface AdBannerProps {
  /** Unique slot key so each view renders a single isolated 300x250 ad iframe */
  slotId: 'editor' | 'history' | 'settings';
  lang?: LanguageCode;
  className?: string;
}

const AD_KEY = '0a31a2027353e0d8925d4580670216f6';
const AD_SCRIPT_SRC = `https://bellnewyork.org/22/${AD_KEY}`;

/**
 * Isolated 300x250 ad unit rendered inside a sandboxed srcDoc iframe so
 * global `atOptions` and the third-party script never collide with React state,
 * never duplicate across views, and never block the main UI.
 */
export function AdBanner({ slotId, lang = 'es', className = '' }: AdBannerProps) {
  const srcDoc = useMemo(
    () => `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=300, initial-scale=1" />
  <style>
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      width: 300px;
      height: 250px;
      overflow: hidden;
      background: #0B1015;
      color: #8FA1B2;
      font-family: system-ui, -apple-system, sans-serif;
      display: flex;
      align-items: center;
      justify-content: center;
    }
  </style>
</head>
<body>
  <script>
    atOptions = {
      'key' : '${AD_KEY}',
      'format' : 'iframe',
      'height' : 250,
      'width' : 300,
      'params' : {}
    };
  </script>
  <script data-cfasync="false" src="${AD_SCRIPT_SRC}"></script>
</body>
</html>`,
    [lang]
  );

  const label = lang === 'es' ? 'Publicidad' : 'Advertisement';

  return (
    <aside
      aria-label={label}
      data-ad-slot={slotId}
      className={`mx-auto flex w-full max-w-[316px] shrink-0 flex-col items-center rounded-2xl border border-[var(--nova-border)] bg-[var(--nova-surface)] p-2 ${className}`}
    >
      <div className="mb-1.5 flex w-[300px] items-center justify-between px-0.5">
        <span className="text-[10px] font-medium uppercase tracking-wider text-[var(--nova-text-muted)]">
          {label}
        </span>
        <span className="font-mono-tabular text-[10px] text-[var(--nova-text-muted)]/70">
          300×250
        </span>
      </div>
      <div className="relative h-[250px] w-[300px] overflow-hidden rounded-lg border border-[var(--nova-border)] bg-[#0B1015]">
        <iframe
          key={`nova-ad-${slotId}`}
          title={`${label} ${slotId}`}
          width={300}
          height={250}
          srcDoc={srcDoc}
          loading="lazy"
          scrolling="no"
          referrerPolicy="no-referrer-when-downgrade"
          sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
          className="block h-[250px] w-[300px] border-0 bg-transparent"
        />
      </div>
    </aside>
  );
}
