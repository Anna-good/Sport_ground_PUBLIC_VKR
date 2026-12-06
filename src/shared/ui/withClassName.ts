import { createElement, forwardRef } from 'react';
import type { Block, BlockProps } from './Block';

export function withClassName(Component: typeof Block, baseClassName: string) {
  return forwardRef<HTMLDivElement, BlockProps>(function StyledBlock({ className, ...props }, ref) {
    return createElement(Component, { ...props, ref, className: className ? baseClassName + ' ' + className : baseClassName });
  });
}
