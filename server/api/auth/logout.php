<?php
require dirname(__DIR__) . '/_bootstrap.php';
require_method('POST');
require_csrf();
logout_user();
start_session();
json_out(['ok' => true, 'csrf' => csrf_token()]);
