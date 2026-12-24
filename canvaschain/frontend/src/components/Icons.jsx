function base(props) {
  return {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    viewBox: "0 0 24 24",
    ...props,
  };
}

export function WalletIcon({ className = "h-4 w-4" }) {
  return (
    <svg {...base({ className })}>
      <path d="M21 12a2 2 0 0 0-2-2H7c-1.1 0-2 .9-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8Z" />
      <path d="M3 9a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v3" />
      <path d="M16 13h.01" />
    </svg>
  );
}

export function DisconnectIcon({ className = "h-4 w-4" }) {
  return (
    <svg {...base({ className })}>
      <path d="M15 12H3" />
      <path d="M9 8l-4 4 4 4" />
      <path d="M15 4a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3" />
    </svg>
  );
}

export function CopyIcon({ className = "h-4 w-4" }) {
  return (
    <svg {...base({ className })}>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

export function CheckIcon({ className = "h-4 w-4" }) {
  return (
    <svg {...base({ className })}>
      <path d="m5 12 4.5 4.5L19 7" />
    </svg>
  );
}

export function AlertIcon({ className = "h-4 w-4" }) {
  return (
    <svg {...base({ className })}>
      <path d="M12 9v4" />
      <path d="M12 17h.01" />
      <path d="M10.3 3.9 2.4 17.4A2 2 0 0 0 4.1 20.4h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
    </svg>
  );
}

export function UploadIcon({ className = "h-5 w-5" }) {
  return (
    <svg {...base({ className })}>
      <path d="M12 16V4m0 0L8 8m4-4 4 4" />
      <path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />
    </svg>
  );
}

export function ImageIcon({ className = "h-5 w-5" }) {
  return (
    <svg {...base({ className })}>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="9" cy="10" r="1.5" />
      <path d="m4 17 4.5-4.5a2 2 0 0 1 2.8 0l2 2 1.5-1.5a2 2 0 0 1 2.8 0l2.2 2.2" />
    </svg>
  );
}

export function ExternalIcon({ className = "h-4 w-4" }) {
  return (
    <svg {...base({ className })}>
      <path d="M14 4h6v6" />
      <path d="M20 4l-8 8" />
      <path d="M18 14v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h4" />
    </svg>
  );
}

export function CloseIcon({ className = "h-5 w-5" }) {
  return (
    <svg {...base({ className })}>
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  );
}

export function RefreshIcon({ className = "h-4 w-4" }) {
  return (
    <svg {...base({ className })}>
      <path d="M20 11a8 8 0 1 0-2.3 6.3" />
      <path d="M20 4v7h-7" />
    </svg>
  );
}

export function ArrowRightIcon({ className = "h-4 w-4" }) {
  return (
    <svg {...base({ className })}>
      <path d="M4 12h16m0 0-5-5m5 5-5 5" />
    </svg>
  );
}

export function LinkIcon({ className = "h-4 w-4" }) {
  return (
    <svg {...base({ className })}>
      <path d="M10 13a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1.2 1.2" />
      <path d="M14 11a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1.2-1.2" />
    </svg>
  );
}