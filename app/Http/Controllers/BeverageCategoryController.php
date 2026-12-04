<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreBeverageCategoryRequest;
use App\Services\CoffeeShopService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;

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
}
