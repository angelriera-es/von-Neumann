import type { ReactNode } from 'react';

interface AccordionPanelProps {
  id: string;
  open: boolean;
  children: ReactNode;
  className?: string;
}

/** Collapses without removing content from the DOM, preserving focus and form state. */
export function AccordionPanel({ id, open, children, className = '' }: AccordionPanelProps) {
  return (
    <div
      id={id}
      className={`accordion-panel grid transition-[grid-template-rows,opacity] duration-250 ease-out ${open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'} ${className}`}
      aria-hidden={!open}
      inert={!open}
    >
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  );
}
