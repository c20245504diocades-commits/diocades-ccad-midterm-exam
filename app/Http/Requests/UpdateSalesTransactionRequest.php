<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateSalesTransactionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'cashier_id' => ['required', 'integer', 'exists:users,id'],
            'customer_type' => ['required', 'string', Rule::exists('customer_types', 'name')],
            'payment_channel' => ['required', 'in:Cash,Card,E-Wallet'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.beverage_id' => ['required', 'integer', 'exists:beverages,id'],
            'items.*.add_on_id' => ['nullable', 'integer', 'exists:add_ons,id'],
            'items.*.size' => ['required', 'string', 'in:Small,Medium,Large,small,medium,large,S,M,L,s,m,l'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:99'],
        ];
    }

    public function messages(): array
    {
        return [
            'items.required' => 'Add at least one beverage to the transaction.',
            'items.min' => 'A transaction must contain at least one item.',
            'items.*.beverage_id.exists' => 'The selected beverage does not exist.',
            'items.*.add_on_id.exists' => 'The selected add-on does not exist.',
            'customer_type.exists' => 'Select a valid customer type.',
            'items.*.size.in' => 'Select Small, Medium, or Large for each item.',
            'items.*.quantity.max' => 'An item quantity cannot exceed 99.',
        ];
    }
}
