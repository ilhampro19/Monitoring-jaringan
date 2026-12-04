<!DOCTYPE html>
<html lang="id">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <meta name="description" content="Portal Network Operations Center (NOC) Inspektorat Jenderal Kementerian Dalam Negeri Republik Indonesia — pemantauan infrastruktur jaringan, insiden, aset BMN TIK, dan SLA.">
        <meta name="author" content="Inspektorat Jenderal Kementerian Dalam Negeri RI">
        <meta name="robots" content="noindex, nofollow">
        <meta name="theme-color" content="#12254d">
        <meta name="format-detection" content="telephone=no">

        <title inertia>{{ config('app.name', 'Portal NOC Itjen Kemendagri') }}</title>

        <link rel="icon" type="image/svg+xml" href="/images/emblem-itjen.svg">
        <link rel="alternate icon" href="/favicon.ico">
        <link rel="apple-touch-icon" href="/images/emblem-itjen.svg">

        <!-- Fonts -->
        <link rel="preconnect" href="https://fonts.bunny.net">
        <link href="https://fonts.bunny.net/css?family=plus-jakarta-sans:400,500,600,700,800|jetbrains-mono:400,500,600&display=swap" rel="stylesheet" />

        <!-- Scripts -->
        @routes
        @viteReactRefresh
        @vite(['resources/js/app.jsx', "resources/js/Pages/{$page['component']}.jsx"])
        @inertiaHead
    </head>
    <body class="font-sans antialiased">
        @inertia
        <noscript>
            <div style="padding:1rem;font-family:sans-serif;text-align:center">
                Aplikasi ini memerlukan JavaScript. Aktifkan JavaScript pada peramban Anda untuk melanjutkan.
            </div>
        </noscript>
    </body>
</html>
