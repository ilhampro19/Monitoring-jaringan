import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import BmnExtendedPanel from '@/Components/Modules/BmnExtendedPanel';
import EmptyState from '@/Components/EmptyState';
import PageHeader from '@/Components/PageHeader';
import StatCard from '@/Components/StatCard';
import { Head, router } from '@inertiajs/react';
import {
    AlertTriangle,
    Boxes,
    CheckCircle2,
    DollarSign,
} from 'lucide-react';

export default function Index({
    assets,
    filters,
    stats,
    warranties = [],
    licenses = [],
    spareParts = [],
    sparePartUsages = [],
    maintenanceSchedules = [],
    maintenanceChecklists = [],
    maintenanceResults = [],
    backupConfigs = [],
    devices = [],
    vendors = [],
    rooms = [],
    tickets = [],
}) {
    const handleFilterChange = (condition) => {
        router.get(
            route('bmn.index'),
            { condition: condition !== 'all' ? condition : undefined },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const formatRupiah = (val) =>
        new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);

    const filterTabs = [
        { key: 'all', label: 'Semua Kondisi' },
        { key: 'baik', label: 'Kondisi Baik' },
        { key: 'rusak_ringan', label: 'Rusak Ringan' },
    ];

    return (
        <AuthenticatedLayout
            header={
                <PageHeader
                    icon={Boxes}
                    title="Inventaris Aset BMN TIK"
                    description="Barang Milik Negara perangkat jaringan, nilai perolehan APBN, garansi, dan pemeliharaan"
                    badge={<span className="badge badge-neutral tabular-nums">{stats.total_count} entitas</span>}
                />
            }
        >
            <Head title="Inventaris BMN TIK" />

            <div className="space-y-6">
                {/* Ringkasan KPI */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <StatCard
                        label="Valuasi Aset BMN"
                        value={formatRupiah(stats.total_valuation)}
                        sub="DIPA APBN Itjen Kemendagri"
                        icon={DollarSign}
                        tone="gold"
                    />
                    <StatCard
                        label="Kondisi Baik"
                        value={`${stats.good_count} Unit`}
                        sub="Siap beroperasi penuh 24/7"
                        subTone="success"
                        icon={CheckCircle2}
                        tone="success"
                    />
                    <StatCard
                        label="Perlu Pemeliharaan"
                        value={`${stats.damaged_count} Unit`}
                        sub="Rusak ringan / dalam perbaikan"
                        subTone="warning"
                        icon={AlertTriangle}
                        tone="warning"
                    />
                </div>

                {/* Tabel Aset BMN */}
                <section className="card overflow-hidden">
                    <div className="border-b border-slate-200 px-5">
                        <div className="tab-list border-b-0" role="tablist" aria-label="Filter kondisi aset">
                            {filterTabs.map((t) => (
                                <button
                                    key={t.key}
                                    type="button"
                                    role="tab"
                                    aria-selected={filters.condition === t.key}
                                    onClick={() => handleFilterChange(t.key)}
                                    className={`tab ${filters.condition === t.key ? 'tab-active' : ''}`}
                                >
                                    {t.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {assets.data.length > 0 ? (
                        <div className="table-wrapper">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th scope="col">Kode BMN & NUP</th>
                                        <th scope="col">Perangkat Terkait</th>
                                        <th scope="col">Kondisi Fisik</th>
                                        <th scope="col" className="text-right">Nilai Perolehan</th>
                                        <th scope="col">Tahun & Anggaran</th>
                                        <th scope="col">Garansi Vendor</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {assets.data.map((asset) => (
                                        <tr key={asset.id}>
                                            <td className="whitespace-nowrap">
                                                <span className="code-chip font-semibold text-slate-900">{asset.bmn_code}</span>
                                                <p className="mt-1 text-[11px] text-slate-400">NUP: {asset.nup_number}</p>
                                            </td>

                                            <td>
                                                {asset.device_name ? (
                                                    <div>
                                                        <p className="font-semibold text-slate-900">{asset.device_name}</p>
                                                        <p className="font-mono text-xs text-slate-400">{asset.device_ip}</p>
                                                        {asset.location && <span className="text-[11px] text-slate-500">{asset.location}</span>}
                                                    </div>
                                                ) : (
                                                    <span className="text-xs italic text-slate-400">Belum terhubung ke host</span>
                                                )}
                                            </td>

                                            <td className="whitespace-nowrap">
                                                <span className={`badge ${asset.physical_condition === 'baik' ? 'badge-success' : 'badge-warning'}`}>
                                                    {asset.physical_condition === 'baik' ? 'Baik (Normal)' : 'Rusak Ringan'}
                                                </span>
                                            </td>

                                            <td className="whitespace-nowrap text-right font-mono text-xs font-semibold tabular-nums text-slate-900">
                                                {formatRupiah(asset.procurement_cost)}
                                            </td>

                                            <td className="text-xs">
                                                <p className="font-semibold text-slate-800">TA {asset.procurement_year}</p>
                                                <p className="max-w-xs truncate text-[11px] text-slate-400">{asset.source_budget}</p>
                                            </td>

                                            <td className="text-xs">
                                                {asset.warranty_end_date ? (
                                                    <div>
                                                        <p className="font-semibold text-emerald-700">s.d. {asset.warranty_end_date}</p>
                                                        <p className="text-[11px] text-slate-400">{asset.vendor_name}</p>
                                                    </div>
                                                ) : (
                                                    <span className="text-slate-400">Tanpa kontrak</span>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <EmptyState
                            icon={Boxes}
                            title="Tidak ada catatan aset BMN"
                            description="Belum ada data aset BMN TIK pada filter kondisi yang dipilih."
                        />
                    )}
                </section>

                <BmnExtendedPanel
                    warranties={warranties}
                    licenses={licenses}
                    spareParts={spareParts}
                    sparePartUsages={sparePartUsages}
                    maintenanceSchedules={maintenanceSchedules}
                    maintenanceChecklists={maintenanceChecklists}
                    maintenanceResults={maintenanceResults}
                    backupConfigs={backupConfigs}
                    devices={devices}
                    vendors={vendors}
                    rooms={rooms}
                    tickets={tickets}
                />
            </div>
        </AuthenticatedLayout>
    );
}
