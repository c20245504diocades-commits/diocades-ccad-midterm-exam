<?php

use App\Http\Controllers\BeverageCategoryController;
use App\Http\Controllers\BeverageController;
use App\Http\Controllers\CustomerTypeController;
use App\Http\Controllers\SalesTransactionController;
use App\Models\Beverage;
use App\Models\SalesTransaction;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/welcome', fn () => Inertia::render('welcome'))->name('welcome');

Route::middleware(['auth'])->group(function () {
    Route::get('/', [SalesTransactionController::class, 'pos'])->name('pos');
    Route::get('/home', [SalesTransactionController::class, 'pos'])->name('home');
    Route::post('/cashier-on-shift', function (Illuminate\Http\Request $request) {
        $validated = $request->validate([
            'cashier_id' => ['required', 'integer', 'exists:users,id'],
        ]);

        $request->session()->put('cashier_on_shift_id', (int) $validated['cashier_id']);

        return back();
    })->name('cashier-on-shift.update');
    Route::post('/transactions', [SalesTransactionController::class, 'store'])->name('transactions.store');
    Route::resource('sales-transactions', SalesTransactionController::class)->only(['index', 'create', 'store', 'update', 'destroy']);

    Route::resource('beverages', BeverageController::class)->only(['index', 'create', 'store', 'update']);
    Route::post('beverage-categories', [BeverageCategoryController::class, 'store'])->name('beverage-categories.store');
    Route::put('beverage-categories/{category}', [BeverageCategoryController::class, 'update'])->name('beverage-categories.update');
    Route::delete('beverage-categories/{category}', [BeverageCategoryController::class, 'destroy'])->name('beverage-categories.destroy');
    Route::post('customer-types', [CustomerTypeController::class, 'store'])->name('customer-types.store');
    Route::put('customer-types/{customerType}', [CustomerTypeController::class, 'update'])->name('customer-types.update');
    Route::delete('customer-types/{customerType}', [CustomerTypeController::class, 'destroy'])->name('customer-types.destroy');

    Route::get('dashboard', function () {
        $now = now();
        $todayStart = $now->copy()->startOfDay();
        $weekStart = $now->copy()->subDays(6)->startOfDay();
        $dailyTransactions = SalesTransaction::query()
            ->whereBetween('created_at', [$weekStart, $now])
            ->get(['created_at', 'total_paid']);
        $todayTransactions = SalesTransaction::query()->whereBetween('created_at', [$todayStart, $now]);
        $todayOrders = (clone $todayTransactions)->count();
        $todaySales = (float) (clone $todayTransactions)->sum('total_paid');

        $weeklySales = collect(range(0, 6))->map(function (int $offset) use ($weekStart, $dailyTransactions) {
            $day = $weekStart->copy()->addDays($offset);
            $sales = $dailyTransactions
                ->filter(fn (SalesTransaction $transaction) => $transaction->created_at->isSameDay($day))
                ->sum('total_paid');

            return [
                'label' => $day->format('D'),
                'date' => $day->toDateString(),
                'sales' => round((float) $sales, 2),
            ];
        });

        $topItems = DB::table('transaction_items')
            ->join('beverages', 'beverages.id', '=', 'transaction_items.beverage_id')
            ->select('beverages.name')
            ->selectRaw('SUM(transaction_items.quantity) as quantity')
            ->selectRaw('SUM((transaction_items.unit_price + transaction_items.add_on_price) * transaction_items.quantity) as revenue')
            ->groupBy('beverages.id', 'beverages.name')
            ->orderByDesc('quantity')
            ->limit(5)
            ->get();

        return Inertia::render('dashboard', [
            'today' => $now->toDateString(),
            'summary' => [
                'todaySales' => round($todaySales, 2),
                'todayOrders' => $todayOrders,
                'menuItems' => Beverage::query()->count(),
            ],
            'weeklySales' => $weeklySales,
            'topItems' => $topItems,
            'recentTransactions' => SalesTransaction::query()
                ->with(['cashier:id,name', 'customerTypeRecord:id,name', 'items.beverage:id,name'])
                ->latest()
                ->limit(6)
                ->get(['id', 'receipt_code', 'cashier_id', 'customer_type_id', 'payment_channel', 'total_paid', 'created_at']),
        ]);
    })->name('dashboard');
});

require __DIR__.'/settings.php';
require __DIR__.'/auth.php';
