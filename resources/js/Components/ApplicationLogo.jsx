import { useState } from 'react';

/**
 * Logo instansi.
 *
 * Secara default memuat logo resmi dari `public/images/logo-kemendagri.png`.
 * Jika file tersebut belum tersedia, ditampilkan emblem perisai sebagai cadangan.
 * Letakkan logo resmi Kemendagri (PNG transparan) di path tersebut sebelum hosting.
 */
export default function ApplicationLogo({ className = 'h-10 w-10', ...props }) {
    const [useFallback, setUseFallback] = useState(false);

    if (!useFallback) {
        return (
            <img
                src="/images/logo-kemendagri.png"
                alt="Logo Kementerian Dalam Negeri"
                className={`${className} object-contain`}
                onError={() => setUseFallback(true)}
                {...props}
            />
        );
    }

    return (
        <svg
            viewBox="0 0 48 56"
            xmlns="http://www.w3.org/2000/svg"
            className={className}
            role="img"
            aria-label="Emblem Inspektorat Jenderal Kemendagri"
            {...props}
        >
            <defs>
                <linearGradient id="logo-gold" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#eec95b" />
                    <stop offset="100%" stopColor="#b97915" />
                </linearGradient>
                <linearGradient id="logo-navy" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#234a99" />
                    <stop offset="100%" stopColor="#12254d" />
                </linearGradient>
            </defs>
            <path
                d="M24 1.5 45 8v18.5C45 40 36 49.5 24 54.5 12 49.5 3 40 3 26.5V8L24 1.5Z"
                fill="url(#logo-gold)"
            />
            <path
                d="M24 5.5 41.5 11v15.5C41.5 38 34 46.3 24 50.6 14 46.3 6.5 38 6.5 26.5V11L24 5.5Z"
                fill="url(#logo-navy)"
            />
            <path
                d="m24 14 2.6 5.6 6.1.7-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6-4.5-4.2 6.1-.7L24 14Z"
                fill="url(#logo-gold)"
            />
            <path
                d="M14 36.5c3-1.6 6.4-2.4 10-2.4s7 .8 10 2.4M16.5 41c2.3-1 4.8-1.5 7.5-1.5s5.2.5 7.5 1.5"
                stroke="#eec95b"
                strokeWidth="1.6"
                strokeLinecap="round"
                fill="none"
            />
        </svg>
    );
}
