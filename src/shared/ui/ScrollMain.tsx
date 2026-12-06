import { useEffect, useRef, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';

/** Прокручиваемая область содержимого: при смене страницы сбрасывает прокрутку и переводит фокус (для скринридеров). */
export function ScrollMain({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const { pathname } = useLocation();
  const first = useRef(true);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    node.scrollTo({ top: 0 });
    if (first.current) first.current = false;
    else node.focus({ preventScroll: true });
  }, [pathname]);
  return (
    <main id="main" className="main" tabIndex={-1} ref={ref}>
      {children}
    </main>
  );
}
