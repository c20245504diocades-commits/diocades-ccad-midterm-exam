<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreCustomerTypeRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:100', 'unique:customer_types,name'],
        ];
    }

    public function messages(): array
    {
        return [
            'name.unique' => 'This customer type already exists.',
        ];
    }
}
