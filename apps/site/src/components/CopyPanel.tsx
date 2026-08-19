import { useRef, useState, type ReactNode } from 'react';

interface CopyPanelProps {
  label: string;
  value: string;
  children: ReactNode;
}

export function CopyPanel({ label, value, children }: CopyPanelProps) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number>();

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      return;
    }
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="panel">
      <div className="panel__bar">
        <span>{label}</span>
        <button type="button" className="panel__copy" data-done={copied} onClick={copy}>
          {copied ? 'copied' : 'copy'}
        </button>
      </div>
      {children}
    </div>
  );
}
