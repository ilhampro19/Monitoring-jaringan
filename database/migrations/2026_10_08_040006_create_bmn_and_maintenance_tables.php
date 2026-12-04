<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 62. bmn_asset_records (Integrasi Inventaris BMN Kemendagri)
        Schema::create('bmn_asset_records', function (Blueprint $table) {
            $table->id();
            $table->string('bmn_code')->unique(); // Kode Barang BMN
            $table->string('nup_number'); // Nomor Urut Pendaftaran
            $table->foreignId('device_id')->nullable()->constrained('devices')->nullOnDelete();
            $table->year('procurement_year');
            $table->decimal('procurement_cost', 15, 2)->default(0);
            $table->string('source_budget')->default('APBN Kemendagri');
            $table->enum('physical_condition', ['baik', 'rusak_ringan', 'rusak_berat'])->default('baik');
            $table->timestamps();
        });

        // 63. device_warranties (Garansi Pabrik & Distributor)
        Schema::create('device_warranties', function (Blueprint $table) {
            $table->id();
            $table->foreignId('device_id')->constrained('devices')->cascadeOnDelete();
            $table->string('contract_number');
            $table->foreignId('vendor_id')->nullable()->constrained('vendors')->nullOnDelete();
            $table->date('start_date');
            $table->date('end_date');
            $table->string('sla_response_time')->default('4 Jam Onsite');
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        // 64. device_licenses (Lisensi Firewall, OS, Firmware)
        Schema::create('device_licenses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('device_id')->constrained('devices')->cascadeOnDelete();
            $table->string('license_name');
            $table->string('license_key')->nullable();
            $table->date('expires_at')->nullable();
            $table->boolean('auto_renewal')->default(false);
            $table->timestamps();
        });

        // 65. spare_part_inventory (Stok Suku Cadang)
        Schema::create('spare_part_inventory', function (Blueprint $table) {
            $table->id();
            $table->string('part_code')->unique();
            $table->string('part_name');
            $table->integer('stock_quantity')->default(0);
            $table->integer('min_stock_alert')->default(5);
            $table->string('unit')->default('pcs');
            $table->timestamps();
        });

        // 66. spare_part_usages (Pemakaian Part)
        Schema::create('spare_part_usages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('spare_part_id')->constrained('spare_part_inventory')->cascadeOnDelete();
            $table->foreignId('ticket_id')->nullable()->constrained('tickets')->nullOnDelete();
            $table->foreignId('device_id')->nullable()->constrained('devices')->nullOnDelete();
            $table->integer('quantity_used');
            $table->foreignId('used_by_user_id')->constrained('users')->cascadeOnDelete();
            $table->text('purpose');
            $table->timestamp('used_at')->nullable();
            $table->timestamps();
        });

        // 67. maintenance_schedules (Jadwal Preventif Rutin)
        Schema::create('maintenance_schedules', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->enum('recurrence', ['monthly', 'quarterly', 'biannual', 'annual'])->default('monthly');
            $table->date('scheduled_date');
            $table->foreignId('target_room_id')->nullable()->constrained('rooms')->nullOnDelete();
            $table->foreignId('coordinator_user_id')->constrained('users')->cascadeOnDelete();
            $table->enum('status', ['planned', 'in_progress', 'completed', 'cancelled'])->default('planned');
            $table->timestamps();
        });

        // 68. maintenance_checklists (Katalog Item Pemeliharaan)
        Schema::create('maintenance_checklists', function (Blueprint $table) {
            $table->id();
            $table->string('category');
            $table->string('item_name');
            $table->text('procedure_guide')->nullable();
            $table->timestamps();
        });

        // 69. maintenance_task_results (Hasil Cek Checklist)
        Schema::create('maintenance_task_results', function (Blueprint $table) {
            $table->id();
            $table->foreignId('schedule_id')->constrained('maintenance_schedules')->cascadeOnDelete();
            $table->foreignId('checklist_id')->constrained('maintenance_checklists')->cascadeOnDelete();
            $table->foreignId('device_id')->nullable()->constrained('devices')->nullOnDelete();
            $table->enum('result', ['pass', 'fail', 'warning'])->default('pass');
            $table->text('findings')->nullable();
            $table->text('recommendations')->nullable();
            $table->timestamps();
        });

        // 70. device_backup_configs (Arsip File Konfigurasi Router/Switch)
        Schema::create('device_backup_configs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('device_id')->constrained('devices')->cascadeOnDelete();
            $table->string('backup_filename');
            $table->string('file_path');
            $table->string('firmware_version')->nullable();
            $table->foreignId('created_by')->constrained('users')->cascadeOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('device_backup_configs');
        Schema::dropIfExists('maintenance_task_results');
        Schema::dropIfExists('maintenance_checklists');
        Schema::dropIfExists('maintenance_schedules');
        Schema::dropIfExists('spare_part_usages');
        Schema::dropIfExists('spare_part_inventory');
        Schema::dropIfExists('device_licenses');
        Schema::dropIfExists('device_warranties');
        Schema::dropIfExists('bmn_asset_records');
    }
};
