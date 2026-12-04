<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('beverages', function (Blueprint $table) {
            $table->id();
            $table->string('name')->unique();
            $table->string('category')->default('Coffee');
            $table->string('description')->nullable();
            $table->decimal('unit_price', 10, 2);
            $table->boolean('is_available')->default(true);
            $table->timestamps();
            $table->index(['is_available', 'category']);
        });

        Schema::create('add_ons', function (Blueprint $table) {
            $table->id();
            $table->string('name')->unique();
            $table->decimal('price', 10, 2);
            $table->boolean('is_available')->default(true);
            $table->timestamps();
        });

        Schema::create('sales_transactions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('cashier_id')->constrained('users')->restrictOnDelete();
            $table->string('receipt_code')->unique();
            $table->string('customer_type');
            $table->string('payment_channel');
            $table->decimal('subtotal', 10, 2);
            $table->decimal('tax_amount', 10, 2);
            $table->decimal('total_paid', 10, 2);
            $table->timestamps();
            $table->index(['cashier_id', 'created_at']);
        });

        Schema::create('transaction_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('sales_transaction_id')->constrained()->cascadeOnDelete();
            $table->foreignId('beverage_id')->constrained()->restrictOnDelete();
            $table->foreignId('add_on_id')->nullable()->constrained('add_ons')->restrictOnDelete();
            $table->string('size');
            $table->decimal('unit_price', 10, 2);
            $table->decimal('add_on_price', 10, 2)->default(0);
            $table->unsignedSmallInteger('quantity');
            $table->timestamps();
            $table->index(['sales_transaction_id', 'beverage_id', 'add_on_id'], 'transaction_items_lookup_index');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('transaction_items');
        Schema::dropIfExists('sales_transactions');
        Schema::dropIfExists('add_ons');
        Schema::dropIfExists('beverages');
    }
};
