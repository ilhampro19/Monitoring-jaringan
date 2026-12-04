<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 43. alert_severities
        Schema::create('alert_severities', function (Blueprint $table) {
            $table->id();
            $table->string('name')->unique(); // critical, warning, info
            $table->string('color_badge');
            $table->integer('level_weight')->default(1);
            $table->timestamps();
        });

        // 44. alert_categories
        Schema::create('alert_categories', function (Blueprint $table) {
            $table->id();
            $table->string('name')->unique(); // Host Down, High Latency, Packet Loss, Hardware Failure
            $table->text('description')->nullable();
            $table->timestamps();
        });

        // 45. alert_rules (Aturan trigger)
        Schema::create('alert_rules', function (Blueprint $table) {
            $table->id();
            $table->string('rule_name');
            $table->foreignId('category_id')->nullable()->constrained('alert_categories')->nullOnDelete();
            $table->foreignId('severity_id')->nullable()->constrained('alert_severities')->nullOnDelete();
            $table->string('metric_target'); // latency, packet_loss, status
            $table->string('comparison_operator'); // >, <, =, !=
            $table->float('threshold_value');
            $table->integer('consecutive_occurrences')->default(3);
            $table->boolean('is_enabled')->default(true);
            $table->timestamps();
        });

        // 46. alert_acknowledgements (Respon teknisi)
        Schema::create('alert_acknowledgements', function (Blueprint $table) {
            $table->id();
            $table->foreignId('alert_id')->constrained('network_alerts')->cascadeOnDelete();
            $table->foreignId('acknowledged_by')->constrained('users')->cascadeOnDelete();
            $table->text('acknowledgement_note')->nullable();
            $table->timestamp('acknowledged_at')->nullable();
            $table->timestamps();
        });

        // 47. alert_notification_channels (Kanal Broadcast)
        Schema::create('alert_notification_channels', function (Blueprint $table) {
            $table->id();
            $table->string('channel_name'); // Telegram Bot, WhatsApp Gateway, Email SMTP
            $table->enum('channel_type', ['telegram', 'whatsapp', 'email', 'webhook'])->default('telegram');
            $table->string('destination_target'); // Chat ID / Email / Endpoint
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        // 48. alert_dispatch_logs (Riwayat kirim notifikasi)
        Schema::create('alert_dispatch_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('alert_id')->nullable()->constrained('network_alerts')->nullOnDelete();
            $table->foreignId('channel_id')->constrained('alert_notification_channels')->cascadeOnDelete();
            $table->enum('status', ['sent', 'failed', 'queued'])->default('sent');
            $table->text('response_payload')->nullable();
            $table->timestamp('dispatched_at')->nullable();
            $table->timestamps();
        });

        // 49. alert_silences (Jadwal Mute saat Maintenance)
        Schema::create('alert_silences', function (Blueprint $table) {
            $table->id();
            $table->foreignId('device_id')->nullable()->constrained('devices')->nullOnDelete();
            $table->foreignId('created_by')->constrained('users')->cascadeOnDelete();
            $table->string('reason');
            $table->timestamp('starts_at')->nullable();
            $table->timestamp('ends_at')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        // 50. alert_escalations (Eskalasi ke Koordinator jika teknisi lambat)
        Schema::create('alert_escalations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('alert_id')->constrained('network_alerts')->cascadeOnDelete();
            $table->integer('escalation_level')->default(1);
            $table->foreignId('escalated_to_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('action_taken')->nullable();
            $table->timestamp('escalated_at')->nullable();
            $table->timestamps();
        });

        // 51. alert_audit_histories (Perubahan status alert)
        Schema::create('alert_audit_histories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('alert_id')->constrained('network_alerts')->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('action'); // Opened, Acknowledged, Silenced, Resolved
            $table->text('details')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('alert_audit_histories');
        Schema::dropIfExists('alert_escalations');
        Schema::dropIfExists('alert_silences');
        Schema::dropIfExists('alert_dispatch_logs');
        Schema::dropIfExists('alert_notification_channels');
        Schema::dropIfExists('alert_acknowledgements');
        Schema::dropIfExists('alert_rules');
        Schema::dropIfExists('alert_categories');
        Schema::dropIfExists('alert_severities');
    }
};
