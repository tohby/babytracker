<?php

namespace App\Http\Middleware;

use App\Models\User;
use App\Support\Locales;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\App;
use Symfony\Component\HttpFoundation\Response;

/**
 * Answers in the caller's language (Accept-Language), and keeps a signed-in user's
 * `locale` in step with their device so emails and pushes to them use it too.
 */
class SetLocale
{
    public function handle(Request $request, Closure $next): Response
    {
        App::setLocale(Locales::fromRequest($request) ?? Locales::fallback());

        $response = $next($request);

        // Only the app's own calls describe the device; a browser visit must not overwrite it.
        // Route auth (Sanctum) has run by now, so the user is known.
        $user = $request->is('api/*') ? $request->user() : null;
        $tag = Locales::preferredTag($request);
        if ($user instanceof User && $tag !== null && $user->locale !== $tag) {
            // A query, not save(): after `DELETE /me` the model is gone and save() would insert it again.
            User::query()->whereKey($user->getKey())->toBase()->update(['locale' => $tag]);
            $user->locale = $tag;
            $user->syncOriginalAttribute('locale');
        }

        return $response;
    }
}
