<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateCustomerTypeRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => [
                'required',
                'string',
                'max:100',
                Rule::unique('customer_types', 'name')->ignore($this->route('customerType')),
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'name.unique' => 'This customer type already exists.',
        ];
    }
}
