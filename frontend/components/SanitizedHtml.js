import { useEffect, useState } from 'react';

export default function SanitizedHtml({ source }) {
  const [html, setHtml] = useState('');

  useEffect(() => {
    let mounted = true;

    async function sanitize() {
      try {
        const [markedMod, domPurifyMod] = await Promise.all([
          import('marked'),
          import('dompurify')
        ]);

        const mk = markedMod.marked || markedMod.default || markedMod;
        const raw = (mk && typeof mk.parse === 'function') ? mk.parse(source || '') : (source || '');

        const maybeFactory = domPurifyMod.default || domPurifyMod;
        let clean = raw;

        if (typeof maybeFactory === 'function') {
          const purifier = maybeFactory(window);
          clean = purifier.sanitize(raw);
        } else if (maybeFactory && typeof maybeFactory.sanitize === 'function') {
          clean = maybeFactory.sanitize(raw);
        }

        if (mounted) setHtml(clean);
      } catch (err) {
        // If dynamic imports fail, fall back to plain text
        if (mounted) setHtml(String(source || ''));
      }
    }

    sanitize();
    return () => { mounted = false; };
  }, [source]);

  return <div dangerouslySetInnerHTML={{ __html: html }} />;
}
