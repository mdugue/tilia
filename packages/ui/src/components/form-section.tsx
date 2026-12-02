import type { ReactNode } from "react";

import { RecordSection, useEditing } from "./record-page";

interface FormSectionProps {
  title: string;
  /** Short explanation beside the fields. */
  hint?: ReactNode;
  children: ReactNode;
}

/**
 * One block of a form. On a record page the hint is left out: the fields
 * stand where the values are read and need no introduction there.
 */
export const FormSection = ({ title, hint, children }: FormSectionProps) => {
  const inRecord = useEditing();
  return (
    <RecordSection origin={inRecord ? undefined : hint} title={title}>
      {children}
    </RecordSection>
  );
};

/** A small label above a group of rows inside a section. */
export const GroupLabel = ({ children }: { children: ReactNode }) => (
  <h3 className="text-muted-foreground text-xs font-medium">{children}</h3>
);
