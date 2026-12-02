<?php

// Câu báo lỗi kiểm dữ liệu, bản tiếng Anh: cùng khoá với lang/vi/validation.php. Quy tắc khác dùng bản tiếng Anh của Laravel.

return [
    'accepted' => 'Please accept the :attribute.',
    'array' => 'The :attribute is not in the right format.',
    'boolean' => 'The :attribute must be true or false.',
    'confirmed' => 'The two :attribute entries do not match.',
    'current_password' => 'The password is incorrect.',
    'date' => 'The :attribute is not a valid date.',
    'email' => 'The :attribute is not a valid email address.',
    'exists' => 'The :attribute is not in the list.',
    'in' => 'The :attribute is not valid.',
    'integer' => 'The :attribute must be a whole number.',
    'json' => 'The :attribute is not valid JSON.',
    'max' => [
        'array' => 'The :attribute can have at most :max items.',
        'numeric' => 'The :attribute cannot be greater than :max.',
        'string' => 'The :attribute can be at most :max characters.',
    ],
    'min' => [
        'array' => 'The :attribute needs at least :min items.',
        'numeric' => 'The :attribute must be at least :min.',
        'string' => 'The :attribute needs at least :min characters.',
    ],
    'numeric' => 'The :attribute must be a number.',
    'password' => [
        'letters' => 'The :attribute needs at least one letter.',
        'mixed' => 'The :attribute needs both uppercase and lowercase letters.',
        'numbers' => 'The :attribute needs at least one number.',
        'symbols' => 'The :attribute needs at least one symbol.',
        'uncompromised' => 'This :attribute has appeared in a data leak. Please choose another password.',
    ],
    'required' => 'Please enter the :attribute.',
    'string' => 'The :attribute must be text.',
    'timezone' => 'The :attribute is not a valid time zone.',
    'unique' => 'This :attribute is already in use.',
    'url' => 'The :attribute is not a valid web address.',

    'attributes' => [
        'name' => 'name',
        'email' => 'email',
        'password' => 'password',
        'password_confirmation' => 'password confirmation',
        'current_password' => 'current password',
        'token' => 'reset code',
    ],
];
