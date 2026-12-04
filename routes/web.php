<?php

use App\Http\Controllers\BmnAssetController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DeviceController;
use App\Http\Controllers\MonitoringLogController;
use App\Http\Controllers\NetworkAlertController;
use App\Http\Controllers\NotificationChannelController;
use App\Http\Controllers\ProcurementController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\SlaReportController;
use App\Http\Controllers\SystemGovernanceController;
use App\Http\Controllers\TelemetryController;
use App\Http\Controllers\TicketController;
use App\Http\Controllers\TopologyController;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return redirect()->route('dashboard');
});

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('/dashboard', [DashboardController::class, 'index'])->name('dashboard');

    // Devices & Ping Actions
    Route::post('/devices/ping-all', [DeviceController::class, 'pingAll'])->name('devices.ping-all');
    Route::post('/devices/{device}/ping', [DeviceController::class, 'ping'])->name('devices.ping');
    Route::resource('devices', DeviceController::class);

    // Monitoring Logs
    Route::get('/logs', [MonitoringLogController::class, 'index'])->name('logs.index');

    // Topologi Fisik, Rak Server, Katalog, Kredensial & IPAM
    Route::get('/topology', [TopologyController::class, 'index'])->name('topology.index');
    Route::post('/topology/vendors', [TopologyController::class, 'storeVendor'])->name('topology.vendors.store');
    Route::post('/topology/buildings', [TopologyController::class, 'storeBuilding'])->name('topology.buildings.store');
    Route::post('/topology/rooms', [TopologyController::class, 'storeRoom'])->name('topology.rooms.store');
    Route::post('/topology/racks', [TopologyController::class, 'storeServerRack'])->name('topology.racks.store');
    Route::post('/topology/rack-units', [TopologyController::class, 'storeRackUnit'])->name('topology.rack-units.store');
    Route::post('/topology/categories', [TopologyController::class, 'storeCategory'])->name('topology.categories.store');
    Route::post('/topology/models', [TopologyController::class, 'storeModel'])->name('topology.models.store');
    Route::post('/topology/interfaces', [TopologyController::class, 'storeInterface'])->name('topology.interfaces.store');
    Route::post('/topology/connections', [TopologyController::class, 'storeConnection'])->name('topology.connections.store');
    Route::post('/topology/credentials', [TopologyController::class, 'storeCredential'])->name('topology.credentials.store');
    Route::post('/topology/subnets', [TopologyController::class, 'storeSubnet'])->name('topology.subnets.store');
    Route::post('/topology/ip-allocations', [TopologyController::class, 'storeIpAllocation'])->name('topology.ip-allocations.store');

    // Telemetri & Diagnostik Web/Jaringan (Ping Target, DNS, SSL, Port, SNMP, Trafik, Speedtest, Traceroute)
    Route::get('/telemetry', [TelemetryController::class, 'index'])->name('telemetry.index');
    Route::post('/telemetry/ping-targets', [TelemetryController::class, 'storePingTarget'])->name('telemetry.ping-targets.store');
    Route::post('/telemetry/dns-check', [TelemetryController::class, 'checkDns'])->name('telemetry.dns.check');
    Route::post('/telemetry/ssl-check', [TelemetryController::class, 'checkSsl'])->name('telemetry.ssl.check');
    Route::post('/telemetry/port-check', [TelemetryController::class, 'checkPort'])->name('telemetry.port.check');
    Route::post('/telemetry/snmp', [TelemetryController::class, 'storeSnmpMetric'])->name('telemetry.snmp.store');
    Route::post('/telemetry/traffic', [TelemetryController::class, 'storeInterfaceTraffic'])->name('telemetry.traffic.store');
    Route::post('/telemetry/speedtest', [TelemetryController::class, 'storeSpeedtest'])->name('telemetry.speedtest.store');
    Route::post('/telemetry/traceroute', [TelemetryController::class, 'runTraceroute'])->name('telemetry.traceroute.run');

    // Network Alerts, Rules, Acknowledge, Silence & Escalation
    Route::get('/alerts', [NetworkAlertController::class, 'index'])->name('alerts.index');
    Route::patch('/alerts/{alert}/resolve', [NetworkAlertController::class, 'resolve'])->name('alerts.resolve');
    Route::post('/alerts/{alert}/acknowledge', [NetworkAlertController::class, 'acknowledge'])->name('alerts.acknowledge');
    Route::post('/alerts/{alert}/escalate', [NetworkAlertController::class, 'escalate'])->name('alerts.escalate');
    Route::post('/alerts/rules', [NetworkAlertController::class, 'storeRule'])->name('alerts.rules.store');
    Route::patch('/alerts/rules/{id}/toggle', [NetworkAlertController::class, 'toggleRule'])->name('alerts.rules.toggle');
    Route::post('/alerts/categories', [NetworkAlertController::class, 'storeCategory'])->name('alerts.categories.store');
    Route::post('/alerts/silences', [NetworkAlertController::class, 'storeSilence'])->name('alerts.silences.store');

    // Work Order & Tiket Gangguan (dengan komentar, lampiran, work log, feedback)
    Route::get('/tickets', [TicketController::class, 'index'])->name('tickets.index');
    Route::post('/tickets', [TicketController::class, 'store'])->name('tickets.store');
    Route::patch('/tickets/{ticket}/resolve', [TicketController::class, 'resolve'])->name('tickets.resolve');
    Route::post('/tickets/{ticket}/comments', [TicketController::class, 'storeComment'])->name('tickets.comments.store');
    Route::post('/tickets/{ticket}/attachments', [TicketController::class, 'storeAttachment'])->name('tickets.attachments.store');
    Route::post('/tickets/{ticket}/work-logs', [TicketController::class, 'storeWorkLog'])->name('tickets.work-logs.store');
    Route::post('/tickets/{ticket}/feedback', [TicketController::class, 'storeFeedback'])->name('tickets.feedback.store');
    Route::get('/tickets/{id}/print', [TicketController::class, 'print'])->name('tickets.print');

    // Inventaris BMN TIK, Garansi, Lisensi, Suku Cadang, Maintenance & Config Backup
    Route::get('/bmn-assets', [BmnAssetController::class, 'index'])->name('bmn.index');
    Route::post('/bmn-assets/warranties', [BmnAssetController::class, 'storeWarranty'])->name('bmn.warranties.store');
    Route::post('/bmn-assets/licenses', [BmnAssetController::class, 'storeLicense'])->name('bmn.licenses.store');
    Route::post('/bmn-assets/spare-parts', [BmnAssetController::class, 'storeSparePart'])->name('bmn.spare-parts.store');
    Route::post('/bmn-assets/spare-parts/usage', [BmnAssetController::class, 'storeSparePartUsage'])->name('bmn.spare-parts.usage');
    Route::post('/bmn-assets/maintenance/schedules', [BmnAssetController::class, 'storeMaintenanceSchedule'])->name('bmn.maintenance.schedules.store');
    Route::post('/bmn-assets/maintenance/checklists', [BmnAssetController::class, 'storeMaintenanceChecklist'])->name('bmn.maintenance.checklists.store');
    Route::post('/bmn-assets/maintenance/results', [BmnAssetController::class, 'storeMaintenanceResult'])->name('bmn.maintenance.results.store');
    Route::post('/bmn-assets/config-backups', [BmnAssetController::class, 'storeBackupConfig'])->name('bmn.config-backups.store');

    // Audit SLA & Laporan Eksekutif
    Route::get('/sla-reports', [SlaReportController::class, 'index'])->name('sla.index');
    Route::post('/sla-reports/recalculate', [SlaReportController::class, 'recalculate'])->name('sla.recalculate');
    Route::post('/sla-reports/targets', [SlaReportController::class, 'storeTarget'])->name('sla.targets.store');
    Route::post('/sla-reports/executive-reports', [SlaReportController::class, 'storeExecutiveReport'])->name('sla.executive-reports.store');
    Route::patch('/sla-reports/executive-reports/{id}/review', [SlaReportController::class, 'reviewExecutiveReport'])->name('sla.executive-reports.review');
    Route::get('/sla-reports/print', [SlaReportController::class, 'print'])->name('sla.print');

    // Rekomendasi Peremajaan Perangkat & Approval Irjen
    Route::get('/procurement', [ProcurementController::class, 'index'])->name('procurement.index');
    Route::post('/procurement', [ProcurementController::class, 'store'])->name('procurement.store');
    Route::patch('/procurement/{id}/approve', [ProcurementController::class, 'approve'])->name('procurement.approve');
    Route::patch('/procurement/{id}/reject', [ProcurementController::class, 'reject'])->name('procurement.reject');

    // Kanal Notifikasi & Broadcast Alert (Telegram, WA, Email, Webhook)
    Route::get('/notifications', [NotificationChannelController::class, 'index'])->name('notifications.index');
    Route::post('/notifications', [NotificationChannelController::class, 'store'])->name('notifications.store');
    Route::post('/notifications/{id}/test', [NotificationChannelController::class, 'testSend'])->name('notifications.test');

    // Tata Kelola RBAC, Organisasi, Konfigurasi & Audit Keamanan
    Route::get('/governance', [SystemGovernanceController::class, 'index'])->name('governance.index');
    Route::patch('/governance/users/{userId}/profile', [SystemGovernanceController::class, 'updateUserProfile'])->name('governance.users.update');
    Route::post('/governance/roles/permissions/toggle', [SystemGovernanceController::class, 'toggleRolePermission'])->name('governance.permissions.toggle');
    Route::post('/governance/departments', [SystemGovernanceController::class, 'storeDepartment'])->name('governance.departments.store');
    Route::post('/governance/positions', [SystemGovernanceController::class, 'storeJobPosition'])->name('governance.positions.store');
    Route::post('/governance/configurations', [SystemGovernanceController::class, 'saveConfiguration'])->name('governance.configurations.save');

    Route::get('/audit-security', [SystemGovernanceController::class, 'auditSecurity'])->name('audit.index');
    Route::post('/audit-security/backup', [SystemGovernanceController::class, 'triggerDatabaseBackup'])->name('audit.backup');

    // Profile
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');
});

require __DIR__.'/auth.php';
