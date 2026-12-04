<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreCustomerTypeRequest;
use App\Services\CoffeeShopService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;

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
}
