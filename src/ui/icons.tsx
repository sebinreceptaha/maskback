const base = {
  width: 20,
  height: 20,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const

export const InfoIcon = () => (
  <svg {...base}>
    <circle cx="12" cy="12" r="10" />
    <path d="M12 16v-4M12 8h.01" />
  </svg>
)

export const MoonIcon = () => (
  <svg {...base}>
    <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
  </svg>
)

export const SunIcon = () => (
  <svg {...base}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
  </svg>
)

export const UploadIcon = () => (
  <svg {...base} width={32} height={32}>
    <path d="M12 16V4M7 9l5-5 5 5" />
    <path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
  </svg>
)

export const DownloadIcon = () => (
  <svg {...base} width={16} height={16}>
    <path d="M12 4v12M7 11l5 5 5-5" />
    <path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
  </svg>
)

const FILE_MARKS = {
  txt: 'M8 13h8M8 17h6',
  md: 'M10 12l-1 6M15 12l-1 6M8 14.5h8M7.5 17h8',
  docx: 'M8 12l1.5 6 2.5-5 2.5 5L16 12',
}

export const FileIcon = ({ format }: { format: keyof typeof FILE_MARKS }) => (
  <svg {...base} width={18} height={18}>
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <path d="M14 2v6h6" />
    <path d={FILE_MARKS[format]} />
  </svg>
)

export const ShieldIcon = () => (
  <svg {...base} width={26} height={26}>
    <path d="M9 4H5v16h4" />
    <path d="M15 4h4v16h-4" />
    <rect x="9.5" y="10.5" width="5" height="3" rx="1" fill="currentColor" stroke="none" />
  </svg>
)
