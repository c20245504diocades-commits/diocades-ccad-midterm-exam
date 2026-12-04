<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreBeverageRequest;
use App\Http\Requests\UpdateBeverageRequest;
use App\Models\Beverage;
use App\Models\BeverageCategory;
use App\Models\CustomerType;
use App\Services\CoffeeShopService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class BeverageController extends Controller
{
    public function index(Request $request): JsonResponse|Response
    {
        $beverages = Beverage::query()
            ->with(['categoryDefinition', 'transactionItems.salesTransaction'])
            ->orderBy('name')
            ->paginate(15);

        if ($request->expectsJson()) {
            return response()->json($beverages);
        }

        return Inertia::render('beverages/index', [
            'beverages' => $beverages,
            'categories' => BeverageCategory::query()->withCount('beverages')->orderBy('name')->get(),
            'customerTypes' => CustomerType::query()->withCount('salesTransactions')->orderBy('name')->get(),
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('beverages/index', [
            'beverages' => Beverage::query()
                ->with('categoryDefinition')
                ->orderBy('name')
                ->paginate(15),
            'categories' => BeverageCategory::query()->orderBy('name')->get(['id', 'name']),
            'customerTypes' => CustomerType::query()->orderBy('name')->get(),
            'openCreateDialog' => true,
        ]);
    }

    public function store(StoreBeverageRequest $request, CoffeeShopService $service): JsonResponse|RedirectResponse
    {
        $beverage = $service->createBeverage($request->validated());

        if ($request->expectsJson()) {
            return response()->json($beverage, 201);
        }

        return redirect()->route('beverages.index')->with('success', 'Beverage added to the menu.');
    }

    public function update(UpdateBeverageRequest $request, string $beverage, CoffeeShopService $service): JsonResponse|RedirectResponse
    {
        $updated = $service->updateBeverage($beverage, $request->validated());

        if ($request->expectsJson()) {
            return response()->json($updated);
        }

        return redirect()->route('beverages.index')->with('success', 'Beverage details updated.');
    }
}
