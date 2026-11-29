<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Single-use invites to share a baby with another caregiver (M4).
     * The code is looked up by its hash; the encrypted copy lets the owner share it again.
     */
    public function up(): void
    {
        Schema::create('baby_invites', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->foreignUlid('baby_id')->constrained()->cascadeOnDelete();
            $table->foreignId('invited_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('role', 20);
            // Set for invites sent by email (null for link-only invites). Lower-cased.
            $table->string('email')->nullable();
            $table->char('code_hash', 64)->unique();
            $table->text('code');
            $table->timestamp('expires_at')->index();
            $table->foreignId('accepted_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('accepted_at')->nullable();
            $table->timestamp('revoked_at')->nullable();
            $table->timestamps();

            $table->index(['baby_id', 'accepted_at', 'revoked_at']);
            $table->index(['baby_id', 'email']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('baby_invites');
    }
};
