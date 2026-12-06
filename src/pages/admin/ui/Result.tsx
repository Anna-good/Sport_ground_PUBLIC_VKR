import { Banner } from '@/shared/ui';

export function Result({ notice, error }: { notice?: string; error?: string }) {
  return (
    <>
      {error && <Banner tone="err" icon="info" role="alert">{error}</Banner>}
      {notice && <Banner tone="ok" icon="check" role="status">{notice}</Banner>}
    </>
  );
}
