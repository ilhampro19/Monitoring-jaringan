import { router, useForm, usePage } from '@inertiajs/react';
import { useState } from 'react';
import { ArrowUpRight, BellOff, History, Plus, Sliders } from 'lucide-react';

export default function AlertExtendedPanel({
    alertsData = [],
    severities = [],
    categories = [],
    rules = [],
    silences = [],
    escalations = [],
    acknowledgements = [],
    auditHistories = [],
    devices = [],
    escalationTargets = [],
}) {
    const { auth } = usePage().props;
    const canManage = ['admin', 'technician'].includes(auth.user.role);
    const [tab, setTab] = useState('rules');

    const ruleForm = useForm({
        rule_name: '',
        category_id: categories[0]?.id || '',
        severity_id: severities[0]?.id || '',
        metric_target: 'latency',
        comparison_operator: '>',
        threshold_value: 80,
        consecutive_occurrences: 3,
    });
    const catForm = useForm({ name: '', description: '' });
    const silenceForm = useForm({
        device_id: devices[0]?.id || '',
        reason: 'Pemeliharaan Terjadwal NOC',
        starts_at: new Date().toISOString().slice(0, 16),
        ends_at: new Date(Date.now() + 7200000).toISOString().slice(0, 16),
    });
    const ackForm = useForm({ alert_id: alertsData[0]?.id || '', acknowledgement_note: 'Sedang diinvestigasi oleh tim NOC' });
    const escForm = useForm({
        alert_id: alertsData[0]?.id || '',
        escalation_level: 2,
        escalated_to_user_id: escalationTargets[0]?.id || '',
        action_taken: 'Eskalasi ke koordinator NOC karena melebihi batas respon',
    });

    const tabs = [
        { id: 'rules', label: 'Aturan & Kategori', count: `${rules.length}/${categories.length}`, icon: Sliders },
        { id: 'silences', label: 'Senyap Pemeliharaan', count: silences.length, icon: BellOff },
        { id: 'ack_esc', label: 'Konfirmasi & Eskalasi', count: `${acknowledgements.length}/${escalations.length}`, icon: ArrowUpRight },
        { id: 'history', label: 'Riwayat Audit', count: auditHistories.length, icon: History },
    ];

    return (
        <section className="card overflow-hidden">
            <div className="card-header">
                <div>
                    <h2 className="section-title">Manajemen Lanjutan Peringatan & Insiden</h2>
                    <p className="section-subtitle">Aturan pemicu otomatis, jadwal senyap pemeliharaan, konfirmasi respon, eskalasi, dan riwayat audit</p>
                </div>
            </div>

            <div className="border-b border-slate-200 px-5">
                <div className="tab-list border-b-0" role="tablist">
                    {tabs.map((t) => {
                        const Icon = t.icon;
                        const isActive = tab === t.id;

                        return (
                            <button
                                key={t.id}
                                type="button"
                                role="tab"
                                aria-selected={isActive}
                                onClick={() => setTab(t.id)}
                                className={`tab ${isActive ? 'tab-active' : ''}`}
                            >
                                <Icon className="h-4 w-4" aria-hidden="true" />
                                {t.label}
                                <span className="tab-count">{t.count}</span>
                            </button>
                        );
                    })}
                </div>
            </div>

            <div className="card-body">
                {tab === 'rules' && (
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                        <div className="space-y-3">
                            <p className="eyebrow">Aturan Pemicu Alert ({rules.length})</p>
                            {canManage && (
                                <form
                                    onSubmit={(e) => {
                                        e.preventDefault();
                                        ruleForm.post(route('alerts.rules.store'), { onSuccess: () => ruleForm.reset('rule_name') });
                                    }}
                                    className="grid grid-cols-3 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3"
                                >
                                    <input required placeholder="Nama aturan" value={ruleForm.data.rule_name} onChange={(e) => ruleForm.setData('rule_name', e.target.value)} className="form-input col-span-2 text-xs" />
                                    <input required type="number" step="0.1" placeholder="Ambang" value={ruleForm.data.threshold_value} onChange={(e) => ruleForm.setData('threshold_value', e.target.value)} className="form-input text-xs" />
                                    <select value={ruleForm.data.metric_target} onChange={(e) => ruleForm.setData('metric_target', e.target.value)} className="form-select text-xs">
                                        <option value="latency">Latensi (ms)</option>
                                        <option value="packet_loss">Packet Loss (%)</option>
                                        <option value="status">Status</option>
                                    </select>
                                    <select value={ruleForm.data.severity_id} onChange={(e) => ruleForm.setData('severity_id', e.target.value)} className="form-select text-xs">
                                        {severities.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                                    </select>
                                    <button type="submit" disabled={ruleForm.processing} className="btn btn-sm btn-primary">
                                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                        Aturan
                                    </button>
                                </form>
                            )}
                            <ul className="divide-y divide-slate-100 text-sm">
                                {rules.map((r) => (
                                    <li key={r.id} className="flex items-center justify-between gap-3 py-2.5">
                                        <div className="min-w-0">
                                            <p className="font-semibold text-slate-900">{r.rule_name}</p>
                                            <p className="font-mono text-xs text-slate-500">
                                                {r.metric_target} {r.comparison_operator} {r.threshold_value} · {r.severity_name || '—'} ({r.consecutive_occurrences}x)
                                            </p>
                                        </div>
                                        {canManage && (
                                            <button
                                                type="button"
                                                onClick={() => router.patch(route('alerts.rules.toggle', r.id), {}, { preserveScroll: true })}
                                                className={`badge cursor-pointer transition ${r.is_enabled ? 'badge-success' : 'badge-neutral'}`}
                                            >
                                                {r.is_enabled ? 'Aktif' : 'Nonaktif'}
                                            </button>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <div className="space-y-3">
                            <p className="eyebrow">Kategori & Tingkat Keparahan ({categories.length})</p>
                            {canManage && (
                                <form
                                    onSubmit={(e) => {
                                        e.preventDefault();
                                        catForm.post(route('alerts.categories.store'), { onSuccess: () => catForm.reset() });
                                    }}
                                    className="grid grid-cols-3 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3"
                                >
                                    <input required placeholder="Nama kategori" value={catForm.data.name} onChange={(e) => catForm.setData('name', e.target.value)} className="form-input text-xs" />
                                    <input placeholder="Deskripsi" value={catForm.data.description} onChange={(e) => catForm.setData('description', e.target.value)} className="form-input text-xs" />
                                    <button type="submit" disabled={catForm.processing} className="btn btn-sm btn-primary">
                                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                        Kategori
                                    </button>
                                </form>
                            )}
                            <div className="flex flex-wrap gap-1.5">
                                {severities.map((s) => (
                                    <span key={s.id} className="badge badge-neutral">
                                        {s.name} (bobot {s.level_weight})
                                    </span>
                                ))}
                            </div>
                            <ul className="divide-y divide-slate-100 text-sm">
                                {categories.map((c) => (
                                    <li key={c.id} className="py-2">
                                        <p className="font-semibold text-slate-900">{c.name}</p>
                                        <p className="text-xs text-slate-500">{c.description || '—'}</p>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                )}

                {tab === 'silences' && (
                    <div className="space-y-4">
                        {canManage && (
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    silenceForm.post(route('alerts.silences.store'));
                                }}
                                className="grid grid-cols-1 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 sm:grid-cols-5"
                            >
                                <select value={silenceForm.data.device_id} onChange={(e) => silenceForm.setData('device_id', e.target.value)} className="form-select text-xs">
                                    <option value="">Semua Perangkat</option>
                                    {devices.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                                </select>
                                <input required placeholder="Alasan pemeliharaan" value={silenceForm.data.reason} onChange={(e) => silenceForm.setData('reason', e.target.value)} className="form-input text-xs" />
                                <input required type="datetime-local" value={silenceForm.data.starts_at} onChange={(e) => silenceForm.setData('starts_at', e.target.value)} className="form-input text-xs" />
                                <input required type="datetime-local" value={silenceForm.data.ends_at} onChange={(e) => silenceForm.setData('ends_at', e.target.value)} className="form-input text-xs" />
                                <button type="submit" disabled={silenceForm.processing} className="btn btn-sm btn-primary">
                                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                    Senyapkan
                                </button>
                            </form>
                        )}
                        <ul className="divide-y divide-slate-100 text-sm">
                            {silences.map((s) => (
                                <li key={s.id} className="flex items-center justify-between gap-3 py-2.5">
                                    <div>
                                        <p className="font-semibold text-slate-900">{s.device_name || 'Seluruh Perangkat'} — {s.reason}</p>
                                        <p className="text-xs text-slate-500">{s.starts_at} s.d. {s.ends_at} · Oleh: {s.creator_name}</p>
                                    </div>
                                    <span className={`badge ${s.is_active ? 'badge-warning' : 'badge-neutral'}`}>
                                        {s.is_active ? 'Disenyapkan' : 'Selesai'}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                {tab === 'ack_esc' && (
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                        <div className="space-y-3">
                            <p className="eyebrow">Konfirmasi Respon ({acknowledgements.length})</p>
                            {canManage && alertsData.length > 0 && (
                                <form
                                    onSubmit={(e) => {
                                        e.preventDefault();
                                        ackForm.post(route('alerts.acknowledge', ackForm.data.alert_id));
                                    }}
                                    className="grid grid-cols-3 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3"
                                >
                                    <select value={ackForm.data.alert_id} onChange={(e) => ackForm.setData('alert_id', e.target.value)} className="form-select text-xs">
                                        {alertsData.map((a) => <option key={a.id} value={a.id}>#{a.id} {a.title}</option>)}
                                    </select>
                                    <input placeholder="Catatan respon" value={ackForm.data.acknowledgement_note} onChange={(e) => ackForm.setData('acknowledgement_note', e.target.value)} className="form-input text-xs" />
                                    <button type="submit" disabled={ackForm.processing} className="btn btn-sm btn-success">Konfirmasi</button>
                                </form>
                            )}
                            <ul className="divide-y divide-slate-100 text-sm">
                                {acknowledgements.map((a) => (
                                    <li key={a.id} className="py-2.5">
                                        <p className="font-semibold text-slate-900">{a.alert_title}</p>
                                        <p className="text-xs text-slate-500">{a.acknowledgement_note} · <span className="font-medium text-primary-700">{a.acknowledged_by_name}</span></p>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <div className="space-y-3">
                            <p className="eyebrow">Eskalasi Insiden ({escalations.length})</p>
                            {canManage && alertsData.length > 0 && (
                                <form
                                    onSubmit={(e) => {
                                        e.preventDefault();
                                        escForm.post(route('alerts.escalate', escForm.data.alert_id));
                                    }}
                                    className="grid grid-cols-2 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3"
                                >
                                    <select value={escForm.data.alert_id} onChange={(e) => escForm.setData('alert_id', e.target.value)} className="form-select text-xs">
                                        {alertsData.map((a) => <option key={a.id} value={a.id}>#{a.id} {a.title}</option>)}
                                    </select>
                                    <select value={escForm.data.escalated_to_user_id} onChange={(e) => escForm.setData('escalated_to_user_id', e.target.value)} className="form-select text-xs">
                                        {escalationTargets.map((u) => <option key={u.id} value={u.id}>{u.name} ({u.role})</option>)}
                                    </select>
                                    <input required placeholder="Tindakan eskalasi" value={escForm.data.action_taken} onChange={(e) => escForm.setData('action_taken', e.target.value)} className="form-input text-xs" />
                                    <button type="submit" disabled={escForm.processing} className="btn btn-sm btn-danger">
                                        Eskalasi Level {escForm.data.escalation_level}
                                    </button>
                                </form>
                            )}
                            <ul className="divide-y divide-slate-100 text-sm">
                                {escalations.map((e) => (
                                    <li key={e.id} className="py-2.5">
                                        <p className="font-semibold text-slate-900">Level {e.escalation_level} — {e.alert_title}</p>
                                        <p className="text-xs text-slate-500">Kepada: {e.escalated_to_name || '—'} · {e.action_taken}</p>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                )}

                {tab === 'history' && (
                    <ul className="max-h-80 divide-y divide-slate-100 overflow-y-auto text-sm">
                        {auditHistories.map((h) => (
                            <li key={h.id} className="flex items-center justify-between gap-4 py-2.5">
                                <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="badge badge-primary">{h.action}</span>
                                        <span className="font-semibold text-slate-900">{h.alert_title}</span>
                                    </div>
                                    <p className="mt-0.5 text-xs text-slate-500">{h.details || '—'} · Oleh: {h.actor_name || 'Sistem'}</p>
                                </div>
                                <span className="whitespace-nowrap font-mono text-xs tabular-nums text-slate-400">{h.created_at}</span>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </section>
    );
}
