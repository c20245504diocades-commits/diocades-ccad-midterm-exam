<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class SalesTransaction extends Model
{
    protected $fillable = [
        'cashier_id',
        'receipt_code',
        'customer_type_id',
        'payment_channel',
        'subtotal',
        'tax_amount',
        'total_paid',
    ];

    protected $appends = ['customer_type'];

    protected function casts(): array
    {
        return [
            'subtotal' => 'decimal:2',
            'tax_amount' => 'decimal:2',
            'total_paid' => 'decimal:2',
        ];
    }

    public function cashier(): BelongsTo
    {
        return $this->belongsTo(User::class, 'cashier_id');
    }

    public function customerTypeRecord(): BelongsTo
    {
        return $this->belongsTo(CustomerType::class, 'customer_type_id');
    }

    public function getCustomerTypeAttribute(): string
    {
        return $this->customerTypeRecord?->name ?? '';
    }

    public function items(): HasMany
    {
        return $this->hasMany(TransactionItem::class)->orderBy('id');
    }

    public function beverages(): BelongsToMany
    {
        return $this->belongsToMany(Beverage::class, 'transaction_items')
            ->withPivot(['id', 'add_on_id', 'size', 'unit_price', 'add_on_price', 'quantity'])
            ->withTimestamps();
    }
}
