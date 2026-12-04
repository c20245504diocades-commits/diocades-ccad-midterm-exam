<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateBeverageRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $beverageId = $this->route('beverage');

        return [
            'name' => ['required', 'string', 'max:255', Rule::unique('beverages', 'name')->ignore($beverageId)],
            'category' => ['required', 'string', 'max:100'],
            'description' => ['nullable', 'string', 'max:2000'],
            'unit_price' => ['required', 'numeric', 'min:0', 'max:99999999.99'],
            'is_available' => ['required', 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'name.unique' => 'A beverage with this name already exists.',
            'unit_price.min' => 'The unit price cannot be negative.',
            'unit_price.max' => 'The unit price is too large.',
        ];
    }
}
