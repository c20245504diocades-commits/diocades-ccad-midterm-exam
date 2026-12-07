<?php

namespace Tests\Feature;

use App\Models\AddOn;
use App\Models\Beverage;
use App\Models\BeverageCategory;
use App\Models\CustomerType;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class CoffeeShopResourceTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->actingAs(User::factory()->create([
            'email' => 'auth@coffee-shop.invalid',
        ]));
    }

    public function test_coffee_shop_schema_has_six_domain_tables_and_uses_users_for_cashiers(): void
    {
        foreach ([
            'beverages',
            'add_ons',
            'sales_transactions',
            'transaction_items',
            'beverage_categories',
            'customer_types',
        ] as $table) {
            $this->assertTrue(Schema::hasTable($table));
        }

        $this->assertFalse(Schema::hasTable('cashiers'));
        $this->assertTrue(Schema::hasTable('users'));
        $this->assertTrue(Schema::hasColumn('beverages', 'category_id'));
        $this->assertTrue(Schema::hasColumn('sales_transactions', 'customer_type_id'));
        $this->assertFalse(Schema::hasColumn('beverages', 'category'));
        $this->assertFalse(Schema::hasColumn('sales_transactions', 'customer_type'));
    }

    public function test_categories_and_customer_types_are_related_and_returned_as_labels(): void
    {
        $this->seed();
        $beverage = Beverage::query()->where('name', 'Espresso')->firstOrFail();

        $this->assertSame('Coffee', $beverage->category);
        $this->assertSame('Coffee', $beverage->categoryDefinition->name);

        $cashier = User::query()->where('name', 'Alex Morgan')->firstOrFail();
        $response = $this->postJson(route('sales-transactions.store'), [
            'cashier_id' => $cashier->id,
            'customer_type' => 'Student',
            'payment_channel' => 'Cash',
            'items' => [
                ['beverage_id' => $beverage->id, 'size' => 'Small', 'quantity' => 1],
            ],
        ])->assertCreated();

        $this->assertSame('Student', $response->json('customer_type'));
        $this->assertDatabaseHas('customer_types', ['name' => 'Student']);
        $this->assertDatabaseHas('sales_transactions', [
            'id' => $response->json('id'),
            'customer_type_id' => CustomerType::query()->where('name', 'Student')->value('id'),
        ]);
    }

    public function test_beverage_resource_sanitizes_and_formats_catalog_data(): void
    {
        $this->actingAs(User::factory()->create());

        $response = $this->postJson(route('beverages.store'), [
            'name' => ' <b>Seasonal Latte</b> ',
            'category' => ' <i>Seasonal</i> ',
            'description' => ' <p>Limited offer</p> ',
            'unit_price' => '4.256',
            'is_available' => true,
        ]);

        $response->assertCreated()
            ->assertJsonPath('name', 'Seasonal Latte')
            ->assertJsonPath('category', 'Seasonal')
            ->assertJsonPath('description', 'Limited offer')
            ->assertJsonPath('unit_price', '4.26');
    }

    public function test_beverage_resource_updates_an_existing_catalog_record(): void
    {
        $this->seed();
        $this->actingAs(User::query()->where('name', 'Alex Morgan')->firstOrFail());
        $beverage = Beverage::query()->where('name', 'Espresso')->firstOrFail();

        $this->putJson(route('beverages.update', $beverage->id), [
            'name' => ' <b>Espresso Reserve</b> ',
            'category' => 'Coffee',
            'description' => ' <p>Single origin</p> ',
            'unit_price' => '7.999',
            'is_available' => false,
        ])->assertOk()
            ->assertJsonPath('name', 'Espresso Reserve')
            ->assertJsonPath('description', 'Single origin')
            ->assertJsonPath('unit_price', '8.00')
            ->assertJsonPath('is_available', false);
    }

    public function test_beverage_index_is_paginated_and_eager_loads_transaction_items(): void
    {
        $this->seed();
        $this->actingAs(User::query()->where('name', 'Alex Morgan')->firstOrFail());

        $this->getJson(route('beverages.index'))
            ->assertOk()
            ->assertJsonStructure([
                'data' => [['id', 'name', 'transaction_items']],
                'links',
                'current_page',
                'last_page',
            ]);
    }

    public function test_beverage_management_page_renders_with_category_and_customer_type_data(): void
    {
        $this->seed();
        $this->actingAs(User::query()->where('name', 'Alex Morgan')->firstOrFail());

        $this->get(route('beverages.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('beverages/index')
                ->has('beverages.data', 6)
                ->has('categories', 3)
                ->has('customerTypes', 3));
    }

    public function test_category_and_customer_type_forms_create_lookup_records(): void
    {
        $this->actingAs(User::factory()->create());

        $this->postJson(route('beverage-categories.store'), ['name' => ' <b>Seasonal</b> '])
            ->assertCreated()
            ->assertJsonPath('name', 'Seasonal');

        $this->postJson(route('customer-types.store'), ['name' => ' <i>Member</i> '])
            ->assertCreated()
            ->assertJsonPath('name', 'Member');

        $this->assertDatabaseHas('beverage_categories', ['name' => 'Seasonal']);
        $this->assertDatabaseHas('customer_types', ['name' => 'Member']);
    }

    public function test_categories_and_customer_types_can_be_renamed_and_unused_ones_removed(): void
    {
        $this->seed();

        $coffee = BeverageCategory::query()->where('name', 'Coffee')->firstOrFail();
        $this->putJson(route('beverage-categories.update', $coffee->id), ['name' => 'Hot Coffee'])
            ->assertOk()
            ->assertJsonPath('name', 'Hot Coffee');
        $this->assertDatabaseHas('beverages', ['name' => 'Americano', 'category_id' => $coffee->id]);

        $unusedCategory = BeverageCategory::query()->create(['name' => 'Seasonal']);
        $this->deleteJson(route('beverage-categories.destroy', $unusedCategory->id))
            ->assertOk()
            ->assertJsonPath('message', 'Category removed.');
        $this->assertDatabaseMissing('beverage_categories', ['id' => $unusedCategory->id]);

        $student = CustomerType::query()->where('name', 'Student')->firstOrFail();
        $this->putJson(route('customer-types.update', $student->id), ['name' => 'Member'])
            ->assertOk()
            ->assertJsonPath('name', 'Member');

        $unusedCustomerType = CustomerType::query()->create(['name' => 'Visitor']);
        $this->deleteJson(route('customer-types.destroy', $unusedCustomerType->id))
            ->assertOk()
            ->assertJsonPath('message', 'Customer type removed.');
        $this->assertDatabaseMissing('customer_types', ['id' => $unusedCustomerType->id]);
    }

    public function test_categories_and_customer_types_in_use_cannot_be_removed(): void
    {
        $this->seed();
        $category = BeverageCategory::query()->where('name', 'Coffee')->firstOrFail();
        $customerType = CustomerType::query()->where('name', 'Regular')->firstOrFail();
        $beverage = Beverage::query()->where('name', 'Americano')->firstOrFail();
        $cashier = User::query()->where('name', 'Alex Morgan')->firstOrFail();

        app(\App\Services\CoffeeShopService::class)->createTransaction([
            'cashier_id' => $cashier->id,
            'customer_type' => $customerType->name,
            'payment_channel' => 'Cash',
            'items' => [
                ['beverage_id' => $beverage->id, 'size' => 'Medium', 'quantity' => 1],
            ],
        ]);

        $this->deleteJson(route('beverage-categories.destroy', $category->id))
            ->assertUnprocessable()
            ->assertJsonValidationErrors('name');
        $this->deleteJson(route('customer-types.destroy', $customerType->id))
            ->assertUnprocessable()
            ->assertJsonValidationErrors('name');

        $this->assertDatabaseHas('beverage_categories', ['id' => $category->id]);
        $this->assertDatabaseHas('customer_types', ['id' => $customerType->id]);
    }

    public function test_beverage_management_redirects_guests_to_login(): void
    {
        auth()->logout();

        $this->get(route('beverages.index'))->assertRedirect(route('login'));
    }

    public function test_transaction_resource_update_replaces_items_and_recalculates_receipt(): void
    {
        $this->seed();
        $beverage = Beverage::query()->where('name', 'Cappuccino')->firstOrFail();
        $addOn = AddOn::query()->where('name', 'Oat milk')->firstOrFail();
        $cashier = User::query()->where('name', 'Alex Morgan')->firstOrFail();

        $created = $this->postJson(route('sales-transactions.store'), [
            'cashier_id' => $cashier->id,
            'customer_type' => 'Regular',
            'payment_channel' => 'Cash',
            'items' => [
                ['beverage_id' => $beverage->id, 'size' => 'Small', 'quantity' => 1],
            ],
        ])->assertCreated();

        $id = $created->json('id');

        $this->putJson(route('sales-transactions.update', $id), [
            'cashier_id' => $cashier->id,
            'customer_type' => 'Student',
            'payment_channel' => 'Card',
            'items' => [
                ['beverage_id' => $beverage->id, 'add_on_id' => $addOn->id, 'size' => 'large', 'quantity' => 2],
            ],
        ])->assertOk()
            ->assertJsonPath('customer_type', 'Student')
            ->assertJsonPath('payment_channel', 'Card')
            ->assertJsonPath('subtotal', '160.00')
            ->assertJsonPath('tax_amount', '17.14')
            ->assertJsonPath('total_paid', '160.00')
            ->assertJsonPath('items.0.unit_price', '75.00');
    }

    public function test_transaction_resource_delete_removes_transaction_and_items(): void
    {
        $this->seed();
        $beverage = Beverage::query()->where('name', 'Americano')->firstOrFail();
        $cashier = User::query()->where('name', 'Alex Morgan')->firstOrFail();
        $transaction = app(\App\Services\CoffeeShopService::class)->createTransaction([
            'cashier_id' => $cashier->id,
            'customer_type' => 'Regular',
            'payment_channel' => 'Cash',
            'items' => [
                ['beverage_id' => $beverage->id, 'size' => 'Medium', 'quantity' => 1],
            ],
        ]);
        $itemId = $transaction->items()->firstOrFail()->id;

        $this->deleteJson(route('sales-transactions.destroy', $transaction->id))
            ->assertOk()
            ->assertJsonPath('message', 'Transaction deleted.');

        $this->assertDatabaseMissing('sales_transactions', ['id' => $transaction->id]);
        $this->assertDatabaseMissing('transaction_items', ['id' => $itemId]);
    }

}
