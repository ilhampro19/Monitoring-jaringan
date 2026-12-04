import '../css/app.css';
import './bootstrap';

import { createInertiaApp } from '@inertiajs/react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import { createRoot } from 'react-dom/client';

const envAppName = import.meta.env.VITE_APP_NAME;
const appName = envAppName && envAppName !== 'Laravel' ? envAppName : 'Portal NOC Itjen Kemendagri';

createInertiaApp({
    title: (title) => {
        if (!title) {
            return appName;
        }

        // Hindari judul ganda seperti "Dashboard — Itjen Kemendagri - Portal NOC ..."
        const cleanTitle = title.split(/\s[—-]\s/)[0];

        return `${cleanTitle} · ${appName}`;
    },
    resolve: (name) =>
        resolvePageComponent(
            `./Pages/${name}.jsx`,
            import.meta.glob('./Pages/**/*.jsx'),
        ),
    setup({ el, App, props }) {
        const root = createRoot(el);

        root.render(<App {...props} />);
    },
    progress: {
        color: '#d79c1c',
        showSpinner: false,
    },
});
