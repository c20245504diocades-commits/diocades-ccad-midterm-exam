<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreBeverageCategoryRequest;
use App\Http\Requests\UpdateBeverageCategoryRequest;
use App\Services\CoffeeShopService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class BeverageCategoryController extends Controller
{
    public function store(StoreBeverageCategoryRequest $request, CoffeeShopService $service): JsonResponse|RedirectResponse
    {
        $category = $service->createCategory($request->validated());

        if ($request->expectsJson()) {
            return response()->json($category, 201);
        }

        return redirect()->route('beverages.index')->with('success', 'Category created.');
    }

    public function update(
        UpdateBeverageCategoryRequest $request,
        string $category,
        CoffeeShopService $service,
    ): JsonResponse|RedirectResponse {
        $updated = $service->updateCategory($category, $request->validated());

        if ($request->expectsJson()) {
            return response()->json($updated);
        }

        return redirect()->route('beverages.index')->with('success', 'Category updated.');
    }

    public function destroy(Request $request, string $category, CoffeeShopService $service): JsonResponse|RedirectResponse
    {
        $service->deleteCategory($category);

        if ($request->expectsJson()) {
            return response()->json(['message' => 'Category removed.']);
        }

        return redirect()->route('beverages.index')->with('success', 'Category removed.');
    }
}
