<?php

namespace Tests\Feature;

use App\Models\Beverage;
use App\Models\User;
use App\Services\CoffeeShopService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DashboardTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_are_redirected_to_the_login_page()
    {
        $this->get('/dashboard')->assertRedirect('/login');
    }

    public function test_authenticated_users_can_visit_the_dashboard()
    {
        $this->actingAs($user = User::factory()->create());

        $this->get('/dashboard')->assertOk();
    }

    public function test_recent_transactions_include_the_ordered_beverage_names()
    {
        $this->actingAs(User::factory()->create());
        $this->seed();
        $beverage = Beverage::query()->where('name', 'Americano')->firstOrFail();
        $cashier = User::query()->where('name', 'Alex Morgan')->firstOrFail();

        app(CoffeeShopService::class)->createTransaction([
            'cashier_id' => $cashier->id,
            'customer_type' => 'Student',
            'payment_channel' => 'Cash',
            'items' => [
                ['beverage_id' => $beverage->id, 'size' => 'Medium', 'quantity' => 2],
            ],
        ]);

        $this->get('/dashboard')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('recentTransactions.0.items.0.quantity', 2)
                ->where('recentTransactions.0.items.0.beverage.name', 'Americano')
                ->where('recentTransactions.0.customer_type', 'Student'));
    }
}
