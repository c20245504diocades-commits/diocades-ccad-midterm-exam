<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreCustomerTypeRequest;
use App\Http\Requests\UpdateCustomerTypeRequest;
use App\Services\CoffeeShopService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class CustomerTypeController extends Controller
{
    public function store(StoreCustomerTypeRequest $request, CoffeeShopService $service): JsonResponse|RedirectResponse
    {
        $customerType = $service->createCustomerType($request->validated());

        if ($request->expectsJson()) {
            return response()->json($customerType, 201);
        }

        return redirect()->route('beverages.index')->with('success', 'Customer type created.');
    }

    public function update(
        UpdateCustomerTypeRequest $request,
        string $customerType,
        CoffeeShopService $service,
    ): JsonResponse|RedirectResponse {
        $updated = $service->updateCustomerType($customerType, $request->validated());

        if ($request->expectsJson()) {
            return response()->json($updated);
        }

        return redirect()->route('beverages.index')->with('success', 'Customer type updated.');
    }

    public function destroy(Request $request, string $customerType, CoffeeShopService $service): JsonResponse|RedirectResponse
    {
        $service->deleteCustomerType($customerType);

        if ($request->expectsJson()) {
            return response()->json(['message' => 'Customer type removed.']);
        }

        return redirect()->route('beverages.index')->with('success', 'Customer type removed.');
    }
}
