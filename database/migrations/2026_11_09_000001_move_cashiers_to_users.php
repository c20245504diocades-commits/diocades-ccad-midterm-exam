<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('cashiers')) {
            return;
        }

        $cashierUserIds = [];

        foreach (DB::table('cashiers')->orderBy('id')->get() as $cashier) {
            $user = DB::table('users')->where('name', $cashier->name)->first();

            if ($user === null) {
                $email = "cashier-{$cashier->id}@coffee-shop.invalid";

                while (DB::table('users')->where('email', $email)->exists()) {
                    $email = 'cashier-'.Str::uuid().'@coffee-shop.invalid';
                }

                $userId = DB::table('users')->insertGetId([
                    'name' => $cashier->name,
                    'email' => $email,
                    'password' => Hash::make(Str::random(64)),
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            } else {
                $userId = $user->id;
            }

            $cashierUserIds[$cashier->id] = $userId;
        }

        if (! Schema::hasColumn('sales_transactions', 'user_id')) {
            Schema::table('sales_transactions', function (Blueprint $table) {
                $table->foreignId('user_id')->nullable()->constrained('users')->restrictOnDelete();
            });
        }

        foreach ($cashierUserIds as $cashierId => $userId) {
            DB::table('sales_transactions')
                ->where('cashier_id', $cashierId)
                ->update(['user_id' => $userId]);
        }

        Schema::table('sales_transactions', function (Blueprint $table) {
            $table->dropForeign(['cashier_id']);
            $table->dropIndex('sales_transactions_cashier_id_created_at_index');
            $table->dropColumn('cashier_id');
        });

        Schema::table('sales_transactions', function (Blueprint $table) {
            $table->renameColumn('user_id', 'cashier_id');
        });

        Schema::table('sales_transactions', function (Blueprint $table) {
            $table->index(['cashier_id', 'created_at']);
        });

        Schema::dropIfExists('cashiers');
    }

    public function down(): void
    {
        if (Schema::hasTable('cashiers')) {
            return;
        }

        Schema::create('cashiers', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->timestamps();
            $table->index('name');
        });

        $cashierIds = [];

        foreach (DB::table('sales_transactions')
            ->join('users', 'sales_transactions.cashier_id', '=', 'users.id')
            ->select('sales_transactions.cashier_id', 'users.name')
            ->distinct()
            ->get() as $row) {
            $cashierIds[$row->cashier_id] = DB::table('cashiers')->insertGetId([
                'name' => $row->name,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        Schema::table('sales_transactions', function (Blueprint $table) {
            $table->foreignId('legacy_cashier_id')->nullable()->constrained('cashiers')->restrictOnDelete();
        });

        foreach ($cashierIds as $userId => $cashierId) {
            DB::table('sales_transactions')
                ->where('cashier_id', $userId)
                ->update(['legacy_cashier_id' => $cashierId]);
        }

        Schema::table('sales_transactions', function (Blueprint $table) {
            $table->dropForeign(['cashier_id']);
            $table->dropIndex('sales_transactions_cashier_id_created_at_index');
            $table->dropColumn('cashier_id');
        });

        Schema::table('sales_transactions', function (Blueprint $table) {
            $table->renameColumn('legacy_cashier_id', 'cashier_id');
        });

        Schema::table('sales_transactions', function (Blueprint $table) {
            $table->index(['cashier_id', 'created_at']);
        });
    }
};
