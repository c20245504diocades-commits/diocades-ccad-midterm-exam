<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreBeverageCategoryRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:100', 'unique:beverage_categories,name'],
        ];
    }

    public function messages(): array
    {
        return [
            'name.unique' => 'This beverage category already exists.',
        ];
    }
}
