import { useEffect } from 'react';
import { texts } from './texts';

export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = title ? texts.ploschadka(title) : texts.ploschadka2;
  }, [title]);
}
