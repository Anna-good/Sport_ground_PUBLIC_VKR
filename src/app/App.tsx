import { AppProviders } from './providers/AppProviders';
import { Frame } from './Frame';

export function App() {
  return (
    <AppProviders>
      <Frame />
    </AppProviders>
  );
}
