<?php

namespace Tests\Feature;

use App\Models\AddOn;
use App\Models\Beverage;
use App\Models\SalesTransaction;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SalesTransactionTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->actingAs(User::factory()->create([
            'email' => 'auth@coffee-shop.invalid',
        ]));
    }

    public function test_root_redirects_guests_to_login(): void
    {
        auth()->logout();

        $this->get('/')
            ->assertRedirect(route('login'));
    }

    public function test_selected_cashier_stays_on_shift_after_visiting_dashboard(): void
    {
        $this->seed();
        $cashier = User::query()->where('name', 'Alex Morgan')->firstOrFail();

        $this->post(route('cashier-on-shift.update'), ['cashier_id' => $cashier->id])
            ->assertRedirect();
        $this->get('/dashboard')->assertOk();
        $this->get('/')
            ->assertOk()
            ->assertInertia(fn ($page) => $page->where('cashier.id', $cashier->id));
    }

    public function test_pos_displays_available_menu_and_cashier(): void
    {
        $this->seed();

        $this->get('/')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('pos')
                ->has('beverages', 6)
                ->has('addOns', 3)
                ->has('customerTypes', 3)
                ->has('cashiers', 3)
                ->has('recentTransactions', 0)
                ->where('beverages.0.unit_price', '40.00')
                ->where('addOns.0.price', '10.00')
                ->where('addOns.1.price', '5.00')
                ->where('addOns.2.price', '5.00')
                ->where('cashier.name', 'Alex Morgan'));
    }

    public function test_pos_includes_recent_order_details_for_editing(): void
    {
        $this->seed();
        $beverage = Beverage::query()->where('name', 'Americano')->firstOrFail();
        $addOn = AddOn::query()->where('name', 'Oat milk')->firstOrFail();
        $cashier = User::query()->where('name', 'Alex Morgan')->firstOrFail();
        app(\App\Services\CoffeeShopService::class)->createTransaction([
            'cashier_id' => $cashier->id,
            'customer_type' => 'Regular',
            'payment_channel' => 'Cash',
            'items' => [
                ['beverage_id' => $beverage->id, 'add_on_id' => $addOn->id, 'size' => 'Medium', 'quantity' => 2],
            ],
        ]);

        $this->get('/')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('pos')
                ->has('recentTransactions', 1)
                ->where('recentTransactions.0.cashier_id', $cashier->id)
                ->where('recentTransactions.0.customer_type', 'Regular')
                ->where('recentTransactions.0.payment_channel', 'Cash')
                ->where('recentTransactions.0.items.0.beverage.name', 'Americano')
                ->where('recentTransactions.0.items.0.size', 'Medium')
                ->where('recentTransactions.0.items.0.add_on.name', 'Oat milk'));
    }

    public function test_checkout_calculates_vat_and_stores_standardized_sizes_and_receipt_code(): void
    {
        $this->seed();
        $beverage = Beverage::query()->where('name', 'Cappuccino')->firstOrFail();
        $espresso = Beverage::query()->where('name', 'Espresso')->firstOrFail();
        $addOn = AddOn::query()->where('name', 'Oat milk')->firstOrFail();
        $cashier = User::query()->where('name', 'Alex Morgan')->firstOrFail();

        $response = $this->post(route('transactions.store'), [
            'cashier_id' => $cashier->id,
            'customer_type' => 'Regular',
            'payment_channel' => 'E-Wallet',
            'items' => [
                ['beverage_id' => $beverage->id, 'add_on_id' => $addOn->id, 'size' => 'medium', 'quantity' => 2],
                ['beverage_id' => $espresso->id, 'size' => 's', 'quantity' => 1],
            ],
        ]);

        $transaction = SalesTransaction::query()->with('items')->firstOrFail();
        $response->assertRedirect(route('pos'));
        $this->assertMatchesRegularExpression('/^CC-\d{6}-[A-Z0-9]{6}$/', $transaction->receipt_code);
        $this->assertSame('165.00', $transaction->subtotal);
        $this->assertSame('17.68', $transaction->tax_amount);
        $this->assertSame('165.00', $transaction->total_paid);
        $this->assertSame(['Medium', 'Small'], $transaction->items->pluck('size')->all());
        $this->assertSame(['65.00', '25.00'], $transaction->items->pluck('unit_price')->all());
        $this->assertSame($addOn->id, $transaction->items->first()->add_on_id);
    }

    public function test_checkout_requires_at_least_one_item(): void
    {
        $this->seed();

        $this->post(route('transactions.store'), [
            'cashier_id' => User::query()->where('name', 'Alex Morgan')->firstOrFail()->id,
            'customer_type' => 'Regular',
            'payment_channel' => 'Cash',
            'items' => [],
        ])->assertSessionHasErrors('items');
    }
}
