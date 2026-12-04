<?php

namespace Database\Seeders;

use App\Models\AddOn;
use App\Models\Beverage;
use App\Models\BeverageCategory;
use App\Models\CustomerType;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        User::factory()->create([
            'name' => 'Test User',
            'email' => 'test@example.com',
        ]);

        User::query()->firstOrCreate(
            ['name' => 'Alex Morgan'],
            ['email' => 'cashier@coffee-shop.invalid', 'password' => str()->random(64)],
        );

        foreach (['Regular', 'Student', 'Senior'] as $customerType) {
            CustomerType::query()->firstOrCreate(['name' => $customerType]);
        }

        foreach ([
            ['name' => 'Espresso', 'category' => 'Coffee', 'description' => 'Rich, concentrated and bold.', 'unit_price' => 35.00],
            ['name' => 'Americano', 'category' => 'Coffee', 'description' => 'Espresso softened with hot water.', 'unit_price' => 40.00],
            ['name' => 'Cappuccino', 'category' => 'Coffee', 'description' => 'Espresso, steamed milk and silky foam.', 'unit_price' => 65.00],
            ['name' => 'Cafe Latte', 'category' => 'Coffee', 'description' => 'A smooth espresso and steamed milk.', 'unit_price' => 55.00],
            ['name' => 'Cold Brew', 'category' => 'Cold', 'description' => 'Slow-steeped for a naturally sweet finish.', 'unit_price' => 50.00],
            ['name' => 'Matcha Latte', 'category' => 'Tea', 'description' => 'Ceremonial matcha whisked with milk.', 'unit_price' => 75.00],
        ] as $beverage) {
            $category = BeverageCategory::query()->firstOrCreate(['name' => $beverage['category']]);
            unset($beverage['category']);
            $beverage['category_id'] = $category->id;

            Beverage::query()->updateOrCreate(['name' => $beverage['name']], $beverage);
        }

        foreach ([
            ['name' => 'Extra espresso shot', 'price' => 10.00],
            ['name' => 'Oat milk', 'price' => 5.00],
            ['name' => 'Vanilla syrup', 'price' => 5.00],
        ] as $addOn) {
            AddOn::query()->updateOrCreate(['name' => $addOn['name']], $addOn);
        }
    }
}
