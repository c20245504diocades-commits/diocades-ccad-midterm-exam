<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Beverage extends Model
{
    use HasFactory;

    protected $fillable = ['name', 'category_id', 'description', 'unit_price', 'is_available'];

    protected $appends = ['category'];

    protected function casts(): array
    {
        return [
            'unit_price' => 'decimal:2',
            'is_available' => 'boolean',
        ];
    }

    public function transactionItems(): HasMany
    {
        return $this->hasMany(TransactionItem::class);
    }

    public function categoryDefinition(): BelongsTo
    {
        return $this->belongsTo(BeverageCategory::class, 'category_id');
    }

    public function getCategoryAttribute(): string
    {
        return $this->categoryDefinition?->name ?? '';
    }

    public function salesTransactions(): BelongsToMany
    {
        return $this->belongsToMany(SalesTransaction::class, 'transaction_items')
            ->withPivot(['id', 'add_on_id', 'size', 'unit_price', 'add_on_price', 'quantity'])
            ->withTimestamps();
    }
}
