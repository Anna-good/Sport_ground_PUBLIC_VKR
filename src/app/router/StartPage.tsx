import { useCallback, useState } from 'react';
import { LoadingPage } from '@/pages/loading';
import { WelcomePage } from '@/pages/welcome';

const firstVisitKey = 'sportgroundFirstVisitComplete';
let completedInMemory = false;

function hasCompletedFirstVisit() {
  try {
    return completedInMemory || window.localStorage.getItem(firstVisitKey) === '1';
  } catch {
    return completedInMemory;
  }
}

export function StartPage() {
  const [ready, setReady] = useState(hasCompletedFirstVisit);
  const finishFirstVisit = useCallback(() => {
    completedInMemory = true;
    try {
      window.localStorage.setItem(firstVisitKey, '1');
    } catch {
      // The app still works when browser storage is disabled.
    }
    setReady(true);
  }, []);

  return ready ? <WelcomePage /> : <LoadingPage onFirstVisitComplete={finishFirstVisit} />;
}
