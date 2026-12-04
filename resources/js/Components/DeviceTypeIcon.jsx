import {
    Cpu,
    Monitor,
    Network,
    Router,
    Server,
    Shield,
    Wifi,
} from 'lucide-react';

export default function DeviceTypeIcon({ type, className = 'h-5 w-5' }) {
    switch (type?.toLowerCase()) {
        case 'router':
            return <Router className={`text-primary-700 ${className}`} aria-hidden="true" />;
        case 'switch':
            return <Network className={`text-sky-600 ${className}`} aria-hidden="true" />;
        case 'server':
            return <Server className={`text-emerald-600 ${className}`} aria-hidden="true" />;
        case 'access_point':
            return <Wifi className={`text-primary-500 ${className}`} aria-hidden="true" />;
        case 'firewall':
            return <Shield className={`text-gold-600 ${className}`} aria-hidden="true" />;
        case 'workstation':
            return <Monitor className={`text-slate-600 ${className}`} aria-hidden="true" />;
        default:
            return <Cpu className={`text-slate-500 ${className}`} aria-hidden="true" />;
    }
}
