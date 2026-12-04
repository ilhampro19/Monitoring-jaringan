<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Berita Acara Tiket {{ $ticket->ticket_number }} — Itjen Kemendagri</title>
    <style>
        body { font-family: 'Times New Roman', Times, serif; color: #111827; margin: 36px; font-size: 11.5pt; line-height: 1.5; background: #fff; }
        .kop { width: 100%; border-collapse: collapse; border-bottom: 3px double #12254d; margin-bottom: 22px; }
        .kop td { vertical-align: middle; padding-bottom: 10px; }
        .kop-logo { width: 72px; text-align: center; }
        .kop-text { text-align: center; }
        .kop-text h3 { margin: 0; font-size: 13pt; letter-spacing: 0.5px; text-transform: uppercase; font-weight: normal; color: #12254d; }
        .kop-text h2 { margin: 2px 0; font-size: 15.5pt; letter-spacing: 0.8px; text-transform: uppercase; font-weight: bold; color: #12254d; }
        .kop-text p { margin: 2px 0 0 0; font-size: 9.5pt; color: #374151; }
        .title { text-align: center; margin: 20px 0 18px 0; }
        .title h4 { margin: 0; font-size: 12.5pt; text-transform: uppercase; text-decoration: underline; color: #12254d; }
        .title p { margin: 4px 0 0 0; font-size: 10.5pt; color: #374151; }
        table.meta { width: 100%; border-collapse: collapse; margin-bottom: 18px; }
        table.meta td { padding: 4px 6px; vertical-align: top; }
        table.meta td.label { width: 220px; font-weight: bold; color: #12254d; }
        .section-box { border: 1px solid #cbd5e1; border-left: 4px solid #12254d; padding: 10px 14px; margin-bottom: 14px; background: #f8fafc; }
        .section-box h5 { margin: 0 0 6px 0; font-size: 10.5pt; text-transform: uppercase; color: #12254d; border-bottom: 1px dashed #cbd5e1; padding-bottom: 4px; }
        .signatures { margin-top: 38px; width: 100%; border-collapse: collapse; }
        .signatures td { width: 50%; text-align: center; vertical-align: top; }
        .sign-space { height: 72px; }
        .doc-footer { margin-top: 28px; padding-top: 8px; border-top: 1px solid #e2e8f0; font-family: Arial, sans-serif; font-size: 8.5pt; color: #64748b; text-align: right; }
        .toolbar { position: fixed; top: 16px; right: 16px; }
        .btn-print { background: #1c3b7c; color: #fff; padding: 9px 16px; border: none; border-radius: 8px; cursor: pointer; font-weight: bold; font-family: Arial, sans-serif; font-size: 12px; box-shadow: 0 2px 8px rgba(18,37,77,0.25); }
        .btn-print:hover { background: #12254d; }
        @media print { .toolbar { display: none; } body { margin: 15mm; } }
    </style>
</head>
<body>
    <div class="toolbar">
        <button class="btn-print" onclick="window.print()">Cetak / Unduh PDF</button>
    </div>

    <table class="kop">
        <tr>
            <td class="kop-logo">
                <img src="/images/emblem-itjen.svg" alt="Logo" style="width:54px;height:62px;">
            </td>
            <td class="kop-text">
                <h3>Kementerian Dalam Negeri Republik Indonesia</h3>
                <h2>Inspektorat Jenderal</h2>
                <p>Jalan Medan Merdeka Timur No. 8, Jakarta Pusat 10110 · Telepon: (021) 3450038 · itjen.kemendagri.go.id</p>
            </td>
            <td class="kop-logo">&nbsp;</td>
        </tr>
    </table>

    <div class="title">
        <h4>Berita Acara Penanganan Gangguan Jaringan (NOC)</h4>
        <p>Nomor Registrasi: <strong>BA/TIK/ITJEN/{{ date('Y') }}/{{ $ticket->id }}</strong></p>
    </div>

    <p>Pada hari ini, tanggal <strong>{{ \Carbon\Carbon::parse($ticket->resolved_at ?? $ticket->updated_at)->translatedFormat('d F Y') }}</strong>, telah dilaksanakan tindakan investigasi dan penanganan insiden infrastruktur jaringan di lingkungan Inspektorat Jenderal Kementerian Dalam Negeri dengan rincian sebagai berikut:</p>

    <table class="meta">
        <tr>
            <td class="label">Nomor Tiket Work Order</td>
            <td>: <strong>{{ $ticket->ticket_number }}</strong></td>
        </tr>
        <tr>
            <td class="label">Judul Masalah / Insiden</td>
            <td>: {{ $ticket->title }}</td>
        </tr>
        <tr>
            <td class="label">Perangkat Terdampak</td>
            <td>: {{ $ticket->device_name ?? 'Infrastruktur Jaringan Umum / ISP' }} (IP: {{ $ticket->device_ip ?? '-' }})</td>
        </tr>
        <tr>
            <td class="label">Tingkat Prioritas</td>
            <td>: {{ $ticket->priority_name ?? 'Tinggi' }}</td>
        </tr>
        <tr>
            <td class="label">Waktu Insiden Terdeteksi</td>
            <td>: {{ \Carbon\Carbon::parse($ticket->created_at)->translatedFormat('d F Y, H:i:s') }} WIB</td>
        </tr>
        <tr>
            <td class="label">Waktu Tuntas Penanganan</td>
            <td>: {{ $ticket->resolved_at ? \Carbon\Carbon::parse($ticket->resolved_at)->translatedFormat('d F Y, H:i:s') . ' WIB' : 'Dalam Pengerjaan' }}</td>
        </tr>
    </table>

    <div class="section-box">
        <h5>I. Analisis Penyebab Utama (Root Cause Analysis)</h5>
        <p style="margin: 4px 0;">{{ $ticket->root_cause ?? 'Terjadi anomali fisik atau interupsi daya pada perangkat switch distribusi lantai kerja.' }}</p>
    </div>

    <div class="section-box">
        <h5>II. Tindakan Perbaikan yang Telah Dilakukan (Action Taken)</h5>
        <p style="margin: 4px 0;">{{ $ticket->action_taken ?? 'Penggantian modul adaptor catu daya, pengecekan kabel patch cord UTP Cat6, dan restabilisasi port switch.' }}</p>
    </div>

    <div class="section-box">
        <h5>III. Rekomendasi Pencegahan (Preventive Action)</h5>
        <p style="margin: 4px 0;">{{ $ticket->preventive_recommendation ?? 'Peningkatan jadwal inspeksi preventif berkala dan penambahan unit stabilizer cadangan.' }}</p>
    </div>

    <p>Demikian Berita Acara ini dibuat dengan sebenarnya untuk dipergunakan sebagai dokumen bukti operasional dan bahan evaluasi audit kinerja TIK.</p>

    <table class="signatures">
        <tr>
            <td>
                Mengetahui,<br>
                <strong>Administrator NOC / Pengelola TI</strong>
                <div class="sign-space"></div>
                <u>( {{ $ticket->creator_name ?? 'Administrator NOC' }} )</u><br>
                NIP. 19850412 201001 1 002
            </td>
            <td>
                Jakarta, {{ \Carbon\Carbon::now()->translatedFormat('d F Y') }}<br>
                Pelaksana Teknis / Engineer,<br>
                <strong>Teknisi Jaringan NOC</strong>
                <div class="sign-space"></div>
                <u>( {{ $ticket->technician_name ?? 'Teknisi Jaringan' }} )</u><br>
                Petugas Pelaksana
            </td>
        </tr>
    </table>

    <div class="doc-footer">
        Dicetak melalui Portal NOC Itjen Kemendagri pada {{ \Carbon\Carbon::now()->translatedFormat('d F Y, H:i') }} WIB
    </div>
</body>
</html>
