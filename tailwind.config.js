import defaultTheme from 'tailwindcss/defaultTheme';
import forms from '@tailwindcss/forms';

/**
 * Design system — Portal NOC Inspektorat Jenderal Kementerian Dalam Negeri.
 *
 * primary : Biru navy kelembagaan Kemendagri (warna utama, tombol, link aktif)
 * gold    : Emas lambang Kemendagri (aksen, highlight, penanda pimpinan)
 * Status  : emerald (normal), amber (peringatan), red (kritis), slate (netral)
 *
 * @type {import('tailwindcss').Config}
 */
export default {
    content: [
        './vendor/laravel/framework/src/Illuminate/Pagination/resources/views/*.blade.php',
        './storage/framework/views/*.php',
        './resources/views/**/*.blade.php',
        './resources/js/**/*.jsx',
    ],

    theme: {
        extend: {
            fontFamily: {
                sans: ['"Plus Jakarta Sans"', 'Inter', ...defaultTheme.fontFamily.sans],
                mono: ['"JetBrains Mono"', ...defaultTheme.fontFamily.mono],
            },
            colors: {
                primary: {
                    50: '#eef3fb',
                    100: '#d9e3f5',
                    200: '#b6c9ec',
                    300: '#87a6dd',
                    400: '#567dca',
                    500: '#345db4',
                    600: '#234a99',
                    700: '#1c3b7c',
                    800: '#172f63',
                    900: '#12254d',
                    950: '#0a1730',
                },
                gold: {
                    50: '#fdf9ec',
                    100: '#faf0cc',
                    200: '#f4df94',
                    300: '#eec95b',
                    400: '#e8b634',
                    500: '#d79c1c',
                    600: '#b97915',
                    700: '#945714',
                    800: '#7a4617',
                    900: '#683b18',
                },
            },
            boxShadow: {
                card: '0 1px 2px 0 rgb(15 23 42 / 0.04), 0 1px 3px 0 rgb(15 23 42 / 0.06)',
                'card-hover': '0 4px 12px -2px rgb(15 23 42 / 0.08), 0 2px 4px -2px rgb(15 23 42 / 0.06)',
            },
            keyframes: {
                'slide-in-right': {
                    '0%': { opacity: '0', transform: 'translateX(1rem)' },
                    '100%': { opacity: '1', transform: 'translateX(0)' },
                },
                'fade-in': {
                    '0%': { opacity: '0' },
                    '100%': { opacity: '1' },
                },
            },
            animation: {
                'slide-in-right': 'slide-in-right 0.25s ease-out',
                'fade-in': 'fade-in 0.2s ease-out',
            },
        },
    },

    plugins: [forms],
};
