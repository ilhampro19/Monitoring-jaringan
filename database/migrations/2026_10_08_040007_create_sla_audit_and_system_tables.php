<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 71. sla_targets (Standar SLA Itjen Kemendagri)
        Schema::create('sla_targets', function (Blueprint $table) {
            $table->id();
            $table->string('service_name');
            $table->float('target_uptime_percent')->default(99.5);
            $table->integer('max_mttr_minutes')->default(60);
            $table->text('description')->nullable();
            $table->timestamps();
        });

        // 72. monthly_sla_evaluations (Audit SLA Bulanan)
        Schema::create('monthly_sla_evaluations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('sla_target_id')->constrained('sla_targets')->cascadeOnDelete();
            $table->year('year');
            $table->tinyInteger('month');
            $table->float('achieved_uptime_percent');
            $table->integer('total_downtime_minutes');
            $table->boolean('is_compliant')->default(true);
            $table->text('audit_notes')->nullable();
            $table->foreignId('audited_by_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->unique(['sla_target_id', 'year', 'month']);
        });

        // 73. kpi_indicators (Indikator Kinerja Pengelola Jaringan)
        Schema::create('kpi_indicators', function (Blueprint $table) {
            $table->id();
            $table->string('kpi_code')->unique();
            $table->string('name');
            $table->string('measurement_unit')->default('%');
            $table->float('target_value');
            $table->timestamps();
        });

        // 74. kpi_assessments (Penilaian Kinerja Bulanan)
        Schema::create('kpi_assessments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('kpi_indicator_id')->constrained('kpi_indicators')->cascadeOnDelete();
            $table->year('year');
            $table->tinyInteger('month');
            $table->float('actual_score');
            $table->text('justification')->nullable();
            $table->foreignId('evaluated_by_user_id')->constrained('users')->cascadeOnDelete();
            $table->timestamps();
        });

        // 75. executive_reports (Laporan Eksekutif untuk Pimpinan / Irjen)
        Schema::create('executive_reports', function (Blueprint $table) {
            $table->id();
            $table->string('report_title');
            $table->enum('report_type', ['weekly_summary', 'monthly_performance', 'incident_postmortem', 'annual_audit'])->default('monthly_performance');
            $table->date('period_start');
            $table->date('period_end');
            $table->string('file_path')->nullable();
            $table->foreignId('prepared_by_user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('approved_by_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->enum('approval_status', ['draft', 'submitted', 'approved', 'revision'])->default('draft');
            $table->timestamps();
        });

        // 76. procurement_recommendations (Rekomendasi Peremajaan Perangkat Usang)
        Schema::create('procurement_recommendations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('device_id')->constrained('devices')->cascadeOnDelete();
            $table->year('proposed_fiscal_year');
            $table->string('justification_reason');
            $table->decimal('estimated_cost', 15, 2)->nullable();
            $table->enum('priority', ['urgent', 'high', 'medium'])->default('medium');
            $table->foreignId('submitted_by_user_id')->constrained('users')->cascadeOnDelete();
            $table->enum('status', ['pending_review', 'approved_by_irjen', 'rejected'])->default('pending_review');
            $table->timestamps();
        });

        // 77. system_audit_trails (Log Kepatuhan & Audit Trail)
        Schema::create('system_audit_trails', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('action_performed');
            $table->string('module_affected');
            $table->string('ip_address', 45);
            $table->text('user_agent')->nullable();
            $table->json('old_values')->nullable();
            $table->json('new_values')->nullable();
            $table->timestamp('created_at')->nullable();
        });

        // 78. system_configurations (Konfigurasi Global Aplikasi)
        Schema::create('system_configurations', function (Blueprint $table) {
            $table->id();
            $table->string('config_key')->unique();
            $table->text('config_value');
            $table->string('group_name')->default('general');
            $table->string('description')->nullable();
            $table->timestamps();
        });

        // 79. security_login_events (Audit Percobaan Akses & Brute Force)
        Schema::create('security_login_events', function (Blueprint $table) {
            $table->id();
            $table->string('attempted_email');
            $table->string('ip_address', 45);
            $table->boolean('is_successful')->default(false);
            $table->string('failure_reason')->nullable();
            $table->timestamp('attempted_at')->nullable();
            $table->timestamps();
        });

        // 80. database_backup_records (Riwayat Pencadangan Basis Data)
        Schema::create('database_backup_records', function (Blueprint $table) {
            $table->id();
            $table->string('backup_filename');
            $table->string('storage_disk')->default('local');
            $table->bigInteger('file_size_bytes');
            $table->enum('status', ['success', 'failed'])->default('success');
            $table->foreignId('triggered_by_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('database_backup_records');
        Schema::dropIfExists('security_login_events');
        Schema::dropIfExists('system_configurations');
        Schema::dropIfExists('system_audit_trails');
        Schema::dropIfExists('procurement_recommendations');
        Schema::dropIfExists('executive_reports');
        Schema::dropIfExists('kpi_assessments');
        Schema::dropIfExists('kpi_indicators');
        Schema::dropIfExists('monthly_sla_evaluations');
        Schema::dropIfExists('sla_targets');
    }
};
