<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * The babies an invite shares. One invite can cover several (twins, siblings); baby_invites.baby_id
     * stays as the main one, for the email and older app versions. Existing invites get their one baby.
     */
    public function up(): void
    {
        Schema::create('baby_invite_baby', function (Blueprint $table) {
            $table->foreignUlid('baby_invite_id')->constrained()->cascadeOnDelete();
            $table->foreignUlid('baby_id')->constrained()->cascadeOnDelete();
            $table->primary(['baby_invite_id', 'baby_id']);
            $table->index('baby_id');
        });

        DB::table('baby_invite_baby')->insertUsing(['baby_invite_id', 'baby_id'], DB::table('baby_invites')->select('id', 'baby_id'));
    }

    public function down(): void
    {
        Schema::dropIfExists('baby_invite_baby');
    }
};
