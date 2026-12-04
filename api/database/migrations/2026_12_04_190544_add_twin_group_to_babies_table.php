<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Twins (or triplets) share a group id so the app can show and log them together.
     */
    public function up(): void
    {
        Schema::table('babies', function (Blueprint $table) {
            $table->ulid('twin_group')->nullable()->after('usual_wake_time')->index();
        });
    }

    public function down(): void
    {
        Schema::table('babies', function (Blueprint $table) {
            $table->dropIndex(['twin_group']);
            $table->dropColumn('twin_group');
        });
    }
};
