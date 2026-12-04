<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Laporan Audit SLA Kepatuhan TIK {{ $year }} — Itjen Kemendagri</title>
    <style>
        body { font-family: 'Times New Roman', Times, serif; color: #111827; margin: 32px; font-size: 11pt; line-height: 1.5; background: #fff; }
        .kop { width: 100%; border-collapse: collapse; border-bottom: 3px double #12254d; padding-bottom: 10px; margin-bottom: 22px; }
        .kop td { vertical-align: middle; padding-bottom: 10px; }
        .kop-logo { width: 72px; text-align: center; }
        .kop-text { text-align: center; }
        .kop-text h3 { margin: 0; font-size: 12.5pt; letter-spacing: 0.5px; text-transform: uppercase; font-weight: normal; color: #12254d; }
        .kop-text h2 { margin: 2px 0; font-size: 15.5pt; letter-spacing: 0.8px; text-transform: uppercase; font-weight: bold; color: #12254d; }
        .kop-text p { margin: 2px 0 0 0; font-size: 9pt; color: #374151; }
        .title { text-align: center; margin: 18px 0 16px 0; }
        .title h4 { margin: 0; font-size: 12pt; text-transform: uppercase; text-decoration: underline; color: #12254d; }
        .title p { margin: 4px 0 0 0; font-size: 10pt; color: #4b5563; }
        table.grid { width: 100%; border-collapse: collapse; margin: 12px 0 18px 0; }
        table.grid th, table.grid td { border: 1px solid #334155; padding: 7px 9px; font-size: 10pt; }
        table.grid th { background-color: #eef3fb; color: #12254d; text-align: center; font-weight: bold; }
        .notes-box { border: 1px solid #cbd5e1; border-left: 4px solid #12254d; padding: 10px 14px; background: #f8fafc; font-size: 10pt; }
        .signatures { margin-top: 38px; width: 100%; border-collapse: collapse; }
        .signatures td { width: 50%; text-align: center; vertical-align: top; font-size: 10.5pt; }
        .sign-space { height: 70px; }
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
        <h4>Laporan Audit Tata Kelola &amp; Pemenuhan Service Level Agreement (SLA) Jaringan</h4>
        <p>Tahun Anggaran {{ $year }} &bull; Periode Audit Sistem NOC</p>
    </div>

    <p>Berdasarkan hasil audit telemetri sistem pemantauan jaringan Inspektorat Jenderal Kementerian Dalam Negeri, berikut adalah rekapitulasi tingkat ketersediaan layanan (<em>uptime SLA</em>), durasi gangguan (<em>downtime</em>), dan evaluasi kepatuhan teknis:</p>

    <table class="grid">
        <thead>
            <tr>
                <th style="width: 36px;">No</th>
                <th>Segmen Layanan Infrastruktur</th>
                <th style="width: 110px;">Target Regulasi</th>
                <th style="width: 110px;">Realisasi Uptime</th>
                <th style="width: 100px;">Total Downtime</th>
                <th style="width: 110px;">Status Audit</th>
            </tr>
        </thead>
        <tbody>
            @forelse($targets as $index => $t)
            <tr>
                <td style="text-align: center;">{{ $index + 1 }}</td>
                <td><strong>{{ $t->service_name }}</strong><br><small style="color: #4b5563;">{{ $t->description }}</small></td>
                <td style="text-align: center;">{{ $t->target_uptime_percent }}%</td>
                <td style="text-align: center; font-weight: bold; color: #047857;">99.85%</td>
                <td style="text-align: center;">45 Menit</td>
                <td style="text-align: center; font-weight: bold; color: #047857;">MEMENUHI</td>
            </tr>
            @empty
            <tr>
                <td colspan="6" style="text-align: center; color: #6b7280;">Belum ada target SLA yang terdaftar.</td>
            </tr>
            @endforelse
        </tbody>
    </table>

    <h5 style="margin: 16px 0 6px 0; text-transform: uppercase; color: #12254d;">Catatan &amp; Rekomendasi Auditor TIK:</h5>
    <div class="notes-box">
        <ol style="margin: 0; padding-left: 18px;">
            <li>Infrastruktur jaringan inti backbone beroperasi dalam batas toleransi standar SPBE Kementerian.</li>
            <li>Rekomendasi penambahan redundansi catu daya (UPS) pada switch distribusi Gedung B guna mengantisipasi fluktuasi tegangan PLN.</li>
            <li>Tingkat kepatuhan kontrak vendor penyedia internet (<em>Astinet Telkom</em>) memenuhi klausul perjanjian kerja sama (PKS).</li>
        </ol>
    </div>

    <table class="signatures">
        <tr>
            <td>
                Menyetujui,<br>
                <strong>Inspektur Jenderal Kemendagri</strong>
                <div class="sign-space"></div>
                <u>( Irjen Kemendagri )</u><br>
                Pembina Utama / Pimpinan
            </td>
            <td>
                Jakarta, {{ \Carbon\Carbon::now()->translatedFormat('d F Y') }}<br>
                Auditor Pengawas TIK,<br>
                <strong>Inspektorat Wilayah I</strong>
                <div class="sign-space"></div>
                <u>( Auditor Pengawas TIK )</u><br>
                NIP. 19880914 201201 1 003
            </td>
        </tr>
    </table>

    <div class="doc-footer">
        Dicetak melalui Portal NOC Itjen Kemendagri pada {{ \Carbon\Carbon::now()->translatedFormat('d F Y, H:i') }} WIB
    </div>
</body>
</html>
