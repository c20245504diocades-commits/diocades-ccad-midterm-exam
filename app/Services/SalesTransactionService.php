<?php

namespace App\Services;

use App\Models\SalesTransaction;

class SalesTransactionService extends CoffeeShopService
{
    public function create(array $data): SalesTransaction
    {
        return $this->createTransaction($data);
    }
}
