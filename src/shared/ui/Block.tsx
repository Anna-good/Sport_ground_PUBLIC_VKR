import { forwardRef, type ComponentPropsWithoutRef } from 'react';

export type BlockProps = ComponentPropsWithoutRef<'div'>;

export const Block = forwardRef<HTMLDivElement, BlockProps>(function Block(props, ref) {
  return <div {...props} ref={ref} />;
});
