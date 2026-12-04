import { useEffect } from 'react';

export default function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | Convert – free online tools` : 'Convert – free online tools';
  }, [title]);
}
