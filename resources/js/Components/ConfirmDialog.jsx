import Modal from '@/Components/Modal';
import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';

const VARIANTS = {
    success: { iconBg: 'bg-emerald-50 text-emerald-600 ring-emerald-100', Icon: CheckCircle2, btn: 'btn-success' },
    warning: { iconBg: 'bg-amber-50 text-amber-600 ring-amber-100', Icon: AlertTriangle, btn: 'bg-amber-600 text-white hover:bg-amber-700 focus-visible:ring-amber-500' },
    info: { iconBg: 'bg-primary-50 text-primary-700 ring-primary-100', Icon: Info, btn: 'btn-primary' },
    danger: { iconBg: 'bg-red-50 text-red-600 ring-red-100', Icon: XCircle, btn: 'btn-danger' },
};

export default function ConfirmDialog({
    show = false,
    title = 'Konfirmasi Tindakan',
    message = 'Apakah Anda yakin ingin melanjutkan tindakan ini?',
    confirmText = 'Konfirmasi',
    cancelText = 'Batal',
    type = 'danger', // 'danger' | 'success' | 'warning' | 'info'
    onConfirm = () => {},
    onClose = () => {},
    processing = false,
}) {
    const variant = VARIANTS[type] ?? VARIANTS.danger;
    const { Icon } = variant;

    return (
        <Modal show={show} onClose={onClose} maxWidth="md">
            <div className="p-6">
                <div className="flex items-start gap-4">
                    <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ring-1 ring-inset ${variant.iconBg}`}>
                        <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="flex-1 pt-0.5">
                        <h3 className="text-base font-semibold leading-snug text-slate-900">{title}</h3>
                        <p className="mt-1.5 text-sm leading-relaxed text-slate-500">{message}</p>
                    </div>
                </div>

                <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                    <button type="button" onClick={onClose} disabled={processing} className="btn btn-secondary">
                        {cancelText}
                    </button>
                    <button type="button" onClick={onConfirm} disabled={processing} className={`btn ${variant.btn}`}>
                        {processing ? 'Memproses…' : confirmText}
                    </button>
                </div>
            </div>
        </Modal>
    );
}
