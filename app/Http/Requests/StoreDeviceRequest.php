<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class StoreDeviceRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'ip_address' => ['required', 'string', 'max:45', 'unique:devices,ip_address'],
            'mac_address' => ['nullable', 'string', 'max:255'],
            'device_type' => ['required', 'string', 'in:router,switch,server,access_point,firewall,workstation,other'],
            'location' => ['nullable', 'string', 'max:255'],
            'check_interval' => ['required', 'integer', 'min:5', 'max:3600'],
            'description' => ['nullable', 'string'],
            'is_active' => ['boolean'],
        ];
    }
}
