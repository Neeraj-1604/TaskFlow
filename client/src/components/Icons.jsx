const iconProps = (size, rest) => ({
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': 'true',
    focusable: 'false',
    ...rest,
});

export function SunIcon({ size = 18, ...rest }) {
    return (
        <svg {...iconProps(size, rest)}>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
    );
}

export function MoonIcon({ size = 18, ...rest }) {
    return (
        <svg {...iconProps(size, rest)}>
            <path d="M21 12.8A8.5 8.5 0 1 1 11.2 3a6.6 6.6 0 0 0 9.8 9.8Z" />
        </svg>
    );
}

export function PlusIcon({ size = 18, ...rest }) {
    return (
        <svg {...iconProps(size, rest)}>
            <path d="M12 5v14M5 12h14" />
        </svg>
    );
}

export function SearchIcon({ size = 18, ...rest }) {
    return (
        <svg {...iconProps(size, rest)}>
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.2-3.2" />
        </svg>
    );
}

export function ArrowRightIcon({ size = 18, ...rest }) {
    return (
        <svg {...iconProps(size, rest)}>
            <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
    );
}

export function CheckIcon({ size = 18, ...rest }) {
    return (
        <svg {...iconProps(size, rest)}>
            <path d="M20 6 9 17l-5-5" />
        </svg>
    );
}

export function CalendarIcon({ size = 18, ...rest }) {
    return (
        <svg {...iconProps(size, rest)}>
            <rect x="3" y="4" width="18" height="18" rx="2" />
            <path d="M16 2v4M8 2v4M3 10h18" />
        </svg>
    );
}

export function MessageIcon({ size = 18, ...rest }) {
    return (
        <svg {...iconProps(size, rest)}>
            <path d="M21 11.5a8.4 8.4 0 0 1-8.5 8.5 9 9 0 0 1-3.8-.8L3 21l1.8-5.7A8.4 8.4 0 0 1 12.5 3 8.4 8.4 0 0 1 21 11.5Z" />
        </svg>
    );
}

export function PaperclipIcon({ size = 18, ...rest }) {
    return (
        <svg {...iconProps(size, rest)}>
            <path d="M21.4 11.6l-8.5 8.5a5.5 5.5 0 0 1-7.8-7.8l8.5-8.5a3.7 3.7 0 0 1 5.2 5.2l-8.5 8.5a1.8 1.8 0 0 1-2.6-2.6l7.8-7.8" />
        </svg>
    );
}

export function LogOutIcon({ size = 18, ...rest }) {
    return (
        <svg {...iconProps(size, rest)}>
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <path d="M16 17l5-5-5-5M21 12H9" />
        </svg>
    );
}

export function TrashIcon({ size = 18, ...rest }) {
    return (
        <svg {...iconProps(size, rest)}>
            <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6" />
        </svg>
    );
}

export function XIcon({ size = 18, ...rest }) {
    return (
        <svg {...iconProps(size, rest)}>
            <path d="M18 6 6 18M6 6l12 12" />
        </svg>
    );
}

export function FolderIcon({ size = 18, ...rest }) {
    return (
        <svg {...iconProps(size, rest)}>
            <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />
        </svg>
    );
}

export function UsersIcon({ size = 18, ...rest }) {
    return (
        <svg {...iconProps(size, rest)}>
            <path d="M17 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
            <circle cx="9.5" cy="7" r="3.5" />
            <path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" />
        </svg>
    );
}

export function SparklesIcon({ size = 18, ...rest }) {
    return (
        <svg {...iconProps(size, rest)}>
            <path d="m12 3 1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9Z" />
            <path d="M19 14.5l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9ZM5 3l.7 1.6L7.3 5.3 5.7 6 5 7.6 4.3 6 2.7 5.3l1.6-.7Z" />
        </svg>
    );
}

export function InboxIcon({ size = 18, ...rest }) {
    return (
        <svg {...iconProps(size, rest)}>
            <path d="M22 12h-6l-2 3h-4l-2-3H2" />
            <path d="M5.5 5h13L22 12v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6Z" />
        </svg>
    );
}

export function AlertIcon({ size = 18, ...rest }) {
    return (
        <svg {...iconProps(size, rest)}>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 8v5M12 16.5h.01" />
        </svg>
    );
}

export function InfoIcon({ size = 18, ...rest }) {
    return (
        <svg {...iconProps(size, rest)}>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 11v5M12 7.5h.01" />
        </svg>
    );
}

export function ArrowLeftIcon({ size = 18, ...rest }) {
    return (
        <svg {...iconProps(size, rest)}>
            <path d="M19 12H5M11 18l-6-6 6-6" />
        </svg>
    );
}

export function LayersIcon({ size = 18, ...rest }) {
    return (
        <svg {...iconProps(size, rest)}>
            <path d="m12 3 9 5-9 5-9-5 9-5Z" />
            <path d="m3 13 9 5 9-5" />
        </svg>
    );
}

export function ZapIcon({ size = 18, ...rest }) {
    return (
        <svg {...iconProps(size, rest)}>
            <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" />
        </svg>
    );
}

export function ClockIcon({ size = 18, ...rest }) {
    return (
        <svg {...iconProps(size, rest)}>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" />
        </svg>
    );
}

export function EyeIcon({ size = 18, ...rest }) {
    return (
        <svg {...iconProps(size, rest)}>
            <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
            <circle cx="12" cy="12" r="3" />
        </svg>
    );
}

export function EyeOffIcon({ size = 18, ...rest }) {
    return (
        <svg {...iconProps(size, rest)}>
            <path d="M3 3l18 18" />
            <path d="M10.6 5.1A10.6 10.6 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.1M6.6 6.6C3.9 8.4 2 12 2 12s3.6 7 10 7a9.9 9.9 0 0 0 5.4-1.6" />
            <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
        </svg>
    );
}

export function TargetIcon({ size = 18, ...rest }) {
    return (
        <svg {...iconProps(size, rest)}>
            <circle cx="12" cy="12" r="9" />
            <circle cx="12" cy="12" r="5" />
            <circle cx="12" cy="12" r="1" />
        </svg>
    );
}

export function FlagIcon({ size = 18, ...rest }) {
    return (
        <svg {...iconProps(size, rest)}>
            <path d="M5 21V4M5 4h11l-2 4 2 4H5" />
        </svg>
    );
}

/** The TaskFlow mark: a check that flows into an arrow. */
export function LogoMark({ size = 22, ...rest }) {
    return (
        <svg {...iconProps(size, { strokeWidth: 2.4, ...rest })}>
            <path className="logo-path" d="M4 12.5 9 17.5 20 6.5" />
            <path className="logo-tail" d="M14 6.5h6v6" />
        </svg>
    );
}
