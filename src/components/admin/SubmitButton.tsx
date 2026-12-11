"use client";

import { useFormStatus } from "react-dom";

export function SubmitButton({
  children,
  className = "a-btn-primary",
  pendingText = "Čuvam…",
  confirm,
  name,
  value,
}: {
  children: React.ReactNode;
  className?: string;
  pendingText?: string;
  confirm?: string;
  name?: string;
  value?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      className={className}
      disabled={pending}
      name={name}
      value={value}
      onClick={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
    >
      {pending ? pendingText : children}
    </button>
  );
}

export function PrintButton() {
  return (
    <button type="button" className="a-btn-secondary" onClick={() => window.print()}>
      Štampaj
    </button>
  );
}
