<?php

namespace App\Services;

use App\Models\AddOn;
use App\Models\Beverage;
use App\Models\BeverageCategory;
use App\Models\CustomerType;
use App\Models\SalesTransaction;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class CoffeeShopService
{
    public function createBeverage(array $data): Beverage
    {
        return DB::transaction(
            fn () => Beverage::query()
                ->create($this->sanitizeBeverage($data))
                ->load('categoryDefinition')
        );
    }

    public function updateBeverage(string $id, array $data): Beverage
    {
        return DB::transaction(function () use ($id, $data) {
            $beverage = Beverage::query()->findOrFail($id);
            $beverage->update($this->sanitizeBeverage($data));

            return $beverage->refresh()->load('categoryDefinition');
        });
    }

    public function createCategory(array $data): BeverageCategory
    {
        return DB::transaction(function () use ($data) {
            $name = $this->sanitizeText($data['name']);

            if ($name === '') {
                throw ValidationException::withMessages(['name' => 'The category name must contain text.']);
            }

            return BeverageCategory::query()->create(['name' => $name]);
        });
    }

    public function createCustomerType(array $data): CustomerType
    {
        return DB::transaction(function () use ($data) {
            $name = $this->sanitizeText($data['name']);

            if ($name === '') {
                throw ValidationException::withMessages(['name' => 'The customer type must contain text.']);
            }

            return CustomerType::query()->create(['name' => $name]);
        });
    }

    public function updateCategory(string $id, array $data): BeverageCategory
    {
        return DB::transaction(function () use ($id, $data) {
            $category = BeverageCategory::query()->findOrFail($id);
            $name = $this->sanitizeText($data['name']);

            if ($name === '') {
                throw ValidationException::withMessages(['name' => 'The category name must contain text.']);
            }

            $category->update(['name' => $name]);

            return $category->refresh();
        });
    }

    public function updateCustomerType(string $id, array $data): CustomerType
    {
        return DB::transaction(function () use ($id, $data) {
            $customerType = CustomerType::query()->findOrFail($id);
            $name = $this->sanitizeText($data['name']);

            if ($name === '') {
                throw ValidationException::withMessages(['name' => 'The customer type name must contain text.']);
            }

            $customerType->update(['name' => $name]);

            return $customerType->refresh();
        });
    }

    public function deleteCategory(string $id): void
    {
        DB::transaction(function () use ($id) {
            $category = BeverageCategory::query()->lockForUpdate()->findOrFail($id);

            if ($category->beverages()->exists()) {
                throw ValidationException::withMessages([
                    'name' => 'Move all beverages to another category before removing this category.',
                ]);
            }

            $category->delete();
        });
    }

    public function deleteCustomerType(string $id): void
    {
        DB::transaction(function () use ($id) {
            $customerType = CustomerType::query()->lockForUpdate()->findOrFail($id);

            if ($customerType->salesTransactions()->exists()) {
                throw ValidationException::withMessages([
                    'name' => 'This customer type is used by existing sales and cannot be removed.',
                ]);
            }

            $customerType->delete();
        });
    }

    public function createTransaction(array $data): SalesTransaction
    {
        return DB::transaction(function () use ($data) {
            [$items, $subtotalCents] = $this->prepareItems($data['items']);
            $taxCents = intdiv($subtotalCents * 12 + 56, 112);

            $transaction = SalesTransaction::query()->create([
                'cashier_id' => User::query()->findOrFail($data['cashier_id'])->id,
                'receipt_code' => $this->newReceiptCode(),
                'customer_type_id' => CustomerType::query()
                    ->where('name', $this->sanitizeText($data['customer_type']))
                    ->firstOrFail()
                    ->id,
                'payment_channel' => $this->sanitizeText($data['payment_channel']),
                'subtotal' => $this->fromCents($subtotalCents),
                'tax_amount' => $this->fromCents($taxCents),
                'total_paid' => $this->fromCents($subtotalCents),
            ]);

            $transaction->items()->createMany($items);

            return $transaction->load(['cashier', 'customerTypeRecord', 'items']);
        });
    }

    public function updateTransaction(string $id, array $data): SalesTransaction
    {
        return DB::transaction(function () use ($id, $data) {
            $transaction = SalesTransaction::query()->lockForUpdate()->findOrFail($id);
            [$items, $subtotalCents] = $this->prepareItems($data['items']);
            $taxCents = intdiv($subtotalCents * 12 + 56, 112);

            $transaction->update([
                'cashier_id' => User::query()->findOrFail($data['cashier_id'])->id,
                'customer_type_id' => CustomerType::query()
                    ->where('name', $this->sanitizeText($data['customer_type']))
                    ->firstOrFail()
                    ->id,
                'payment_channel' => $this->sanitizeText($data['payment_channel']),
                'subtotal' => $this->fromCents($subtotalCents),
                'tax_amount' => $this->fromCents($taxCents),
                'total_paid' => $this->fromCents($subtotalCents),
            ]);

            $transaction->items()->delete();
            $transaction->items()->createMany($items);

            return $transaction->load(['cashier', 'customerTypeRecord', 'items']);
        });
    }

    private function prepareItems(array $inputItems): array
    {
        $subtotalCents = 0;
        $items = [];

        foreach ($inputItems as $item) {
            $beverage = Beverage::query()->where('is_available', true)->findOrFail($item['beverage_id']);
            $addOn = isset($item['add_on_id'])
                ? AddOn::query()->where('is_available', true)->findOrFail($item['add_on_id'])
                : null;
            $quantity = (int) $item['quantity'];
            $size = $this->standardizeSize($item['size']);
            $sizeAdjustmentCents = match ($size) {
                'Small' => -1000,
                'Large' => 1000,
                default => 0,
            };
            $unitPriceCents = max(0, $this->toCents($beverage->unit_price) + $sizeAdjustmentCents);
            $addOnPriceCents = $addOn ? $this->toCents($addOn->price) : 0;

            $subtotalCents += ($unitPriceCents + $addOnPriceCents) * $quantity;
            $items[] = [
                'beverage_id' => $beverage->id,
                'add_on_id' => $addOn?->id,
                'size' => $size,
                'unit_price' => $this->fromCents($unitPriceCents),
                'add_on_price' => $this->fromCents($addOnPriceCents),
                'quantity' => $quantity,
            ];
        }

        return [$items, $subtotalCents];
    }

    private function sanitizeBeverage(array $data): array
    {
        $data['name'] = $this->sanitizeText($data['name']);
        $data['category'] = $this->sanitizeText($data['category']);
        $data['description'] = isset($data['description']) ? $this->sanitizeText($data['description']) : null;
        $data['unit_price'] = $this->fromCents($this->toCents($data['unit_price']));
        $data['is_available'] ??= true;

        if ($data['name'] === '') {
            throw ValidationException::withMessages(['name' => 'The beverage name must contain text.']);
        }

        if ($data['category'] === '') {
            throw ValidationException::withMessages(['category' => 'The beverage category must contain text.']);
        }

        $category = BeverageCategory::query()->firstOrCreate(['name' => $data['category']]);
        $data['category_id'] = $category->id;
        unset($data['category']);

        return $data;
    }

    private function sanitizeText(string $value): string
    {
        return trim(strip_tags($value));
    }

    private function standardizeSize(string $size): string
    {
        return match (strtolower(trim($size))) {
            'small', 's' => 'Small',
            'medium', 'm' => 'Medium',
            'large', 'l' => 'Large',
            default => throw new \InvalidArgumentException('Unsupported beverage size.'),
        };
    }

    private function newReceiptCode(): string
    {
        return 'CC-'.now()->format('ymd').'-'.Str::upper(Str::random(6));
    }

    private function toCents(string|int|float $amount): int
    {
        return (int) round((float) $amount * 100, 0, PHP_ROUND_HALF_UP);
    }

    private function fromCents(int $amount): string
    {
        return number_format($amount / 100, 2, '.', '');
    }
}
