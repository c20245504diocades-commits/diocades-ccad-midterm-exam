<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class BeverageCategory extends Model
{
    protected $fillable = ['name'];

    public function beverages(): HasMany
    {
        return $this->hasMany(Beverage::class, 'category_id');
    }
}
