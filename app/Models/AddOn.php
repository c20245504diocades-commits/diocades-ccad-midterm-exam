<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class AddOn extends Model
{
    protected $fillable = ['name', 'price', 'is_available'];

    protected function casts(): array
    {
        return [
            'price' => 'decimal:2',
            'is_available' => 'boolean',
        ];
    }

    public function transactionItems(): HasMany
    {
        return $this->hasMany(TransactionItem::class);
    }

    public function salesTransactions(): BelongsToMany
    {
        return $this->belongsToMany(SalesTransaction::class, 'transaction_items')
            ->withPivot(['id', 'beverage_id', 'size', 'unit_price', 'add_on_price', 'quantity'])
            ->withTimestamps();
    }
}
