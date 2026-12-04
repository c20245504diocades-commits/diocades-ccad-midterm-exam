<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('beverage_categories')) {
            Schema::create('beverage_categories', function (Blueprint $table) {
                $table->id();
                $table->string('name')->unique();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('customer_types')) {
            Schema::create('customer_types', function (Blueprint $table) {
                $table->id();
                $table->string('name')->unique();
                $table->timestamps();
            });
        }

        if (Schema::hasColumn('beverages', 'category')) {
            foreach (DB::table('beverages')->distinct()->pluck('category') as $name) {
                DB::table('beverage_categories')->insertOrIgnore([
                    'name' => $name,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        }

        foreach (['Regular', 'Student', 'Senior'] as $name) {
            DB::table('customer_types')->insertOrIgnore([
                'name' => $name,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        if (Schema::hasColumn('sales_transactions', 'customer_type')) {
            foreach (DB::table('sales_transactions')->distinct()->pluck('customer_type') as $name) {
                DB::table('customer_types')->insertOrIgnore([
                    'name' => $name,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        }

        if (! Schema::hasColumn('beverages', 'category_id')) {
            Schema::table('beverages', function (Blueprint $table) {
                $table->foreignId('category_id')
                    ->nullable()
                    ->constrained('beverage_categories')
                    ->restrictOnDelete();
            });
        }

        if (Schema::hasColumn('beverages', 'category')) {
            foreach (DB::table('beverage_categories')->get(['id', 'name']) as $category) {
                DB::table('beverages')
                    ->where('category', $category->name)
                    ->update(['category_id' => $category->id]);
            }
        }

        if (! Schema::hasColumn('sales_transactions', 'customer_type_id')) {
            Schema::table('sales_transactions', function (Blueprint $table) {
                $table->foreignId('customer_type_id')
                    ->nullable()
                    ->constrained('customer_types')
                    ->restrictOnDelete();
            });
        }

        if (Schema::hasColumn('sales_transactions', 'customer_type')) {
            foreach (DB::table('customer_types')->get(['id', 'name']) as $customerType) {
                DB::table('sales_transactions')
                    ->where('customer_type', $customerType->name)
                    ->update(['customer_type_id' => $customerType->id]);
            }
        }

        if (Schema::hasColumn('beverages', 'category')) {
            if (Schema::hasIndex('beverages', 'beverages_is_available_category_index')) {
                Schema::table('beverages', function (Blueprint $table) {
                    $table->dropIndex('beverages_is_available_category_index');
                });
            }

            Schema::table('beverages', function (Blueprint $table) {
                $table->dropColumn('category');
                $table->unsignedBigInteger('category_id')->nullable(false)->change();
                $table->index(['is_available', 'category_id']);
            });
        }

        if (Schema::hasColumn('sales_transactions', 'customer_type')) {
            Schema::table('sales_transactions', function (Blueprint $table) {
                $table->dropColumn('customer_type');
                $table->unsignedBigInteger('customer_type_id')->nullable(false)->change();
            });
        }
    }

    public function down(): void
    {
        Schema::table('beverages', function (Blueprint $table) {
            $table->dropIndex('beverages_is_available_category_id_index');
            $table->string('legacy_category')->nullable();
        });

        foreach (DB::table('beverages')
            ->join('beverage_categories', 'beverages.category_id', '=', 'beverage_categories.id')
            ->select('beverages.id', 'beverage_categories.name')
            ->get() as $row) {
            DB::table('beverages')->where('id', $row->id)->update(['legacy_category' => $row->name]);
        }

        Schema::table('beverages', function (Blueprint $table) {
            $table->dropForeign(['category_id']);
            $table->dropColumn('category_id');
            $table->renameColumn('legacy_category', 'category');
            $table->index(['is_available', 'category']);
        });

        Schema::table('sales_transactions', function (Blueprint $table) {
            $table->string('legacy_customer_type')->nullable();
        });

        foreach (DB::table('sales_transactions')
            ->join('customer_types', 'sales_transactions.customer_type_id', '=', 'customer_types.id')
            ->select('sales_transactions.id', 'customer_types.name')
            ->get() as $row) {
            DB::table('sales_transactions')->where('id', $row->id)->update(['legacy_customer_type' => $row->name]);
        }

        Schema::table('sales_transactions', function (Blueprint $table) {
            $table->dropForeign(['customer_type_id']);
            $table->dropColumn('customer_type_id');
            $table->renameColumn('legacy_customer_type', 'customer_type');
        });

        Schema::dropIfExists('customer_types');
        Schema::dropIfExists('beverage_categories');
    }
};
