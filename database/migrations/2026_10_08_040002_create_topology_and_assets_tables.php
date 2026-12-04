<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 21. vendors
        Schema::create('vendors', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('contact_person')->nullable();
            $table->string('phone', 25)->nullable();
            $table->string('email')->nullable();
            $table->text('address')->nullable();
            $table->timestamps();
        });

        // 22. buildings (Gedung Kantor)
        Schema::create('buildings', function (Blueprint $table) {
            $table->id();
            $table->string('code')->unique();
            $table->string('name');
            $table->string('location_city')->default('Jakarta Pusat');
            $table->text('address')->nullable();
            $table->timestamps();
        });

        // 23. rooms (Ruangan di gedung)
        Schema::create('rooms', function (Blueprint $table) {
            $table->id();
            $table->foreignId('building_id')->constrained('buildings')->cascadeOnDelete();
            $table->string('room_number', 50);
            $table->string('name');
            $table->integer('floor')->default(1);
            $table->boolean('is_datacenter')->default(false);
            $table->timestamps();
        });

        // 24. server_racks (Rak Server NOC)
        Schema::create('server_racks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('room_id')->constrained('rooms')->cascadeOnDelete();
            $table->string('rack_number', 50)->unique();
            $table->string('name');
            $table->integer('total_units')->default(42); // 42U
            $table->string('power_source')->nullable();
            $table->timestamps();
        });

        // 25. rack_units (Alokasi slot U pada rack)
        Schema::create('rack_units', function (Blueprint $table) {
            $table->id();
            $table->foreignId('server_rack_id')->constrained('server_racks')->cascadeOnDelete();
            $table->integer('unit_position'); // 1 s.d 42
            $table->foreignId('device_id')->nullable()->constrained('devices')->nullOnDelete();
            $table->string('notes')->nullable();
            $table->timestamps();
        });

        // 26. device_categories
        Schema::create('device_categories', function (Blueprint $table) {
            $table->id();
            $table->string('code')->unique();
            $table->string('name');
            $table->text('description')->nullable();
            $table->timestamps();
        });

        // 27. device_models (Merk & tipe seri)
        Schema::create('device_models', function (Blueprint $table) {
            $table->id();
            $table->foreignId('vendor_id')->nullable()->constrained('vendors')->nullOnDelete();
            $table->foreignId('category_id')->nullable()->constrained('device_categories')->nullOnDelete();
            $table->string('brand');
            $table->string('model_name');
            $table->string('specifications')->nullable();
            $table->timestamps();
        });

        // 28. device_interfaces (Port fisik/logical pada perangkat)
        Schema::create('device_interfaces', function (Blueprint $table) {
            $table->id();
            $table->foreignId('device_id')->constrained('devices')->cascadeOnDelete();
            $table->string('name'); // e.g. GigabitEthernet0/1, SFP+1, WAN
            $table->string('mac_address', 30)->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->integer('speed_mbps')->default(1000);
            $table->enum('status', ['up', 'down', 'disabled'])->default('up');
            $table->timestamps();
        });

        // 29. device_connections (Kabel & sambungan antar perangkat)
        Schema::create('device_connections', function (Blueprint $table) {
            $table->id();
            $table->foreignId('source_interface_id')->constrained('device_interfaces')->cascadeOnDelete();
            $table->foreignId('target_interface_id')->constrained('device_interfaces')->cascadeOnDelete();
            $table->string('cable_type')->default('Cat6 UTP'); // Fiber Optic, UTP, DAC
            $table->string('cable_label')->nullable();
            $table->integer('length_meters')->nullable();
            $table->timestamps();
        });

        // 30. device_credentials (Akses protokol manajemen)
        Schema::create('device_credentials', function (Blueprint $table) {
            $table->id();
            $table->foreignId('device_id')->constrained('devices')->cascadeOnDelete();
            $table->enum('protocol', ['snmp_v2c', 'snmp_v3', 'ssh', 'telnet', 'api'])->default('snmp_v2c');
            $table->integer('port')->default(161);
            $table->string('username')->nullable();
            $table->text('encrypted_secret')->nullable(); // community string / ssh key
            $table->timestamps();
        });

        // 31. ip_subnets (Blok IP jaringan internal Kemendagri)
        Schema::create('ip_subnets', function (Blueprint $table) {
            $table->id();
            $table->string('network_address'); // 192.168.10.0
            $table->string('subnet_mask');    // 255.255.255.0
            $table->integer('cidr')->default(24);
            $table->string('gateway');
            $table->string('vlan_id')->nullable();
            $table->string('description')->nullable();
            $table->timestamps();
        });

        // 32. ip_allocations (Distribusi IP Address)
        Schema::create('ip_allocations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('subnet_id')->constrained('ip_subnets')->cascadeOnDelete();
            $table->string('ip_address', 45);
            $table->foreignId('device_id')->nullable()->constrained('devices')->nullOnDelete();
            $table->enum('allocation_type', ['static', 'dhcp_reserved', 'dynamic'])->default('static');
            $table->string('assigned_to')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ip_allocations');
        Schema::dropIfExists('ip_subnets');
        Schema::dropIfExists('device_credentials');
        Schema::dropIfExists('device_connections');
        Schema::dropIfExists('device_interfaces');
        Schema::dropIfExists('device_models');
        Schema::dropIfExists('device_categories');
        Schema::dropIfExists('rack_units');
        Schema::dropIfExists('server_racks');
        Schema::dropIfExists('rooms');
        Schema::dropIfExists('buildings');
        Schema::dropIfExists('vendors');
    }
};
