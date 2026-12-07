<?php

use App\Http\Controllers\PublicPageController;
use App\Models\BabyInvite;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

// Privacy policy, terms and support: linked from the app, emails and the store listings.
foreach (PublicPageController::PAGES as $page) {
    Route::get($page, [PublicPageController::class, 'show'])->defaults('page', $page)->name($page);
}

// Where shared invite links land: opens the app with the code. Doesn't check the code (no oracle for guessing).
Route::get('invite/{code}', function (string $code) {
    $code = BabyInvite::normalizeCode($code);
    abort_unless(strlen($code) === BabyInvite::CODE_LENGTH, 404);

    return response()->view('invite.show', ['code' => $code, 'appUrl' => 'nappa://invite/'.$code])
        ->header('Cache-Control', 'no-store');
})->name('invite.show');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::inertia('dashboard', 'dashboard')->name('dashboard');
});

require __DIR__.'/settings.php';

if (app()->isLocal()) {
    require __DIR__.'/dev.php';
}
