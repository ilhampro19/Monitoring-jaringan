<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 52. ticket_categories
        Schema::create('ticket_categories', function (Blueprint $table) {
            $table->id();
            $table->string('name'); // Hardware, ISP Downtime, Konfigurasi VLAN, Security Breach
            $table->text('description')->nullable();
            $table->timestamps();
        });

        // 53. ticket_priorities
        Schema::create('ticket_priorities', function (Blueprint $table) {
            $table->id();
            $table->string('name'); // P1 - Emergency, P2 - High, P3 - Medium, P4 - Low
            $table->integer('sla_hours_resolution')->default(4);
            $table->string('badge_color')->default('red');
            $table->timestamps();
        });

        // 54. ticket_statuses
        Schema::create('ticket_statuses', function (Blueprint $table) {
            $table->id();
            $table->string('name'); // Open, In Progress, Pending Vendor, Resolved, Closed
            $table->boolean('is_closed_state')->default(false);
            $table->timestamps();
        });

        // 55. tickets (Tiket Work Order NOC)
        Schema::create('tickets', function (Blueprint $table) {
            $table->id();
            $table->string('ticket_number')->unique(); // TIKET-202610-0001
            $table->string('title');
            $table->text('description');
            $table->foreignId('device_id')->nullable()->constrained('devices')->nullOnDelete();
            $table->foreignId('alert_id')->nullable()->constrained('network_alerts')->nullOnDelete();
            $table->foreignId('category_id')->nullable()->constrained('ticket_categories')->nullOnDelete();
            $table->foreignId('priority_id')->nullable()->constrained('ticket_priorities')->nullOnDelete();
            $table->foreignId('status_id')->nullable()->constrained('ticket_statuses')->nullOnDelete();
            $table->foreignId('created_by')->constrained('users')->cascadeOnDelete();
            $table->timestamp('resolved_at')->nullable();
            $table->timestamps();
        });

        // 56. ticket_assignments (Penugasan ke Teknisi)
        Schema::create('ticket_assignments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('ticket_id')->constrained('tickets')->cascadeOnDelete();
            $table->foreignId('technician_user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('assigned_by_user_id')->constrained('users')->cascadeOnDelete();
            $table->text('assignment_instructions')->nullable();
            $table->timestamp('assigned_at')->nullable();
            $table->timestamps();
        });

        // 57. ticket_comments (Diskusi koordinasi tiket)
        Schema::create('ticket_comments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('ticket_id')->constrained('tickets')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->text('comment');
            $table->boolean('is_internal_only')->default(true);
            $table->timestamps();
        });

        // 58. ticket_attachments (Foto bukti fisik/topologi)
        Schema::create('ticket_attachments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('ticket_id')->constrained('tickets')->cascadeOnDelete();
            $table->string('file_path');
            $table->string('original_filename');
            $table->string('file_type');
            $table->integer('file_size_kb');
            $table->timestamps();
        });

        // 59. ticket_solutions (Knowledge Base solutif)
        Schema::create('ticket_solutions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('ticket_id')->constrained('tickets')->cascadeOnDelete();
            $table->string('root_cause'); // Penyebab utama
            $table->text('action_taken'); // Tindakan yang diambil teknisi
            $table->text('preventive_recommendation')->nullable();
            $table->foreignId('resolved_by_user_id')->constrained('users')->cascadeOnDelete();
            $table->timestamps();
        });

        // 60. ticket_work_logs (Durasi jam kerja teknisi)
        Schema::create('ticket_work_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('ticket_id')->constrained('tickets')->cascadeOnDelete();
            $table->foreignId('technician_user_id')->constrained('users')->cascadeOnDelete();
            $table->integer('minutes_spent');
            $table->text('work_summary');
            $table->timestamp('logged_at')->nullable();
            $table->timestamps();
        });

        // 61. ticket_feedbacks (Penilaian dari Auditor/Pimpinan)
        Schema::create('ticket_feedbacks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('ticket_id')->constrained('tickets')->cascadeOnDelete();
            $table->foreignId('reviewer_user_id')->constrained('users')->cascadeOnDelete();
            $table->integer('rating_stars')->default(5); // 1-5
            $table->text('feedback_notes')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ticket_feedbacks');
        Schema::dropIfExists('ticket_work_logs');
        Schema::dropIfExists('ticket_solutions');
        Schema::dropIfExists('ticket_attachments');
        Schema::dropIfExists('ticket_comments');
        Schema::dropIfExists('ticket_assignments');
        Schema::dropIfExists('tickets');
        Schema::dropIfExists('ticket_statuses');
        Schema::dropIfExists('ticket_priorities');
        Schema::dropIfExists('ticket_categories');
    }
};
