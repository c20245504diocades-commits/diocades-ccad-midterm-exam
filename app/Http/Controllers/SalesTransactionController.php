<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreSalesTransactionRequest;
use App\Http\Requests\UpdateSalesTransactionRequest;
use App\Models\AddOn;
use App\Models\Beverage;
use App\Models\CustomerType;
use App\Models\SalesTransaction;
use App\Models\User;
use App\Services\CoffeeShopService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SalesTransactionController extends Controller
{
    public function index(): JsonResponse
    {
        $transactions = SalesTransaction::query()
            ->with(['cashier', 'customerTypeRecord', 'items.beverage.categoryDefinition', 'items.addOn'])
            ->latest()
            ->paginate(15);

        return response()->json($transactions);
    }

    public function create(): JsonResponse
    {
        return response()->json([
            'cashiers' => User::query()->orderBy('name')->get(['id', 'name']),
            'beverages' => Beverage::query()->where('is_available', true)->orderBy('name')->get(),
            'add_ons' => AddOn::query()->where('is_available', true)->orderBy('name')->get(),
            'customer_types' => CustomerType::query()->orderBy('name')->get(['id', 'name']),
        ]);
    }

    public function pos(): Response
    {
        $cashier = request()->user()->only(['id', 'name']);

        return Inertia::render('pos', [
            'beverages' => Beverage::query()
                ->with('categoryDefinition')
                ->where('is_available', true)
                ->orderBy('name')
                ->get(),
            'addOns' => AddOn::query()->where('is_available', true)->orderBy('name')->get(),
            'customerTypes' => CustomerType::query()->orderBy('name')->get(['id', 'name']),
            'cashiers' => User::query()->orderBy('name')->get(['id', 'name']),
            'cashier' => $cashier,
            'recentTransactions' => SalesTransaction::query()
                ->with(['items.beverage.categoryDefinition', 'items.addOn'])
                ->latest()
                ->limit(5)
                ->get(),
        ]);
    }

    public function store(StoreSalesTransactionRequest $request, CoffeeShopService $service): JsonResponse|RedirectResponse
    {
        $data = $request->validated();
        $data['cashier_id'] = $request->user()->id;
        $transaction = $service->createTransaction($data);

        if ($request->expectsJson()) {
            return response()->json($transaction, 201);
        }

        return redirect()->route('pos')->with('receipt', [
            'receiptCode' => $transaction->receipt_code,
            'subtotal' => $transaction->subtotal,
            'taxAmount' => $transaction->tax_amount,
            'totalPaid' => $transaction->total_paid,
        ]);
    }

    public function update(
        UpdateSalesTransactionRequest $request,
        string $sales_transaction,
        CoffeeShopService $service,
    ): JsonResponse|RedirectResponse {
        $data = $request->validated();
        $data['cashier_id'] = $request->user()->id;
        $transaction = $service->updateTransaction($sales_transaction, $data);

        if ($request->expectsJson()) {
            return response()->json($transaction);
        }

        return redirect()->route('pos')->with('receipt', [
            'receiptCode' => $transaction->receipt_code,
            'subtotal' => $transaction->subtotal,
            'taxAmount' => $transaction->tax_amount,
            'totalPaid' => $transaction->total_paid,
            'updated' => true,
        ]);
    }

    public function destroy(Request $request, string $sales_transaction): RedirectResponse|JsonResponse
    {
        $transaction = SalesTransaction::query()->findOrFail($sales_transaction);
        $transaction->delete();

        if ($request->expectsJson()) {
            return response()->json(['message' => 'Transaction deleted.']);
        }

        return redirect()->route('pos')->with('success', 'Order deleted.');
    }
}
