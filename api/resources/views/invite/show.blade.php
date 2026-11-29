{{-- Landing page for shared invite links: hands the code to the app (nappa://invite/{code}) and shows it for typing. --}}
<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex, nofollow">
    <meta name="referrer" content="no-referrer">
    <title>{{ __('invites.title') }}</title>
    <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600&display=swap" rel="stylesheet">
    <style>
        body { margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center; background: linear-gradient(#FBF6F2, #EEE7F8); font-family: 'Outfit', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #3E2A47; }
        main { max-width: 420px; margin: 20px; padding: 32px 24px; background: #FFFFFF; border-radius: 32px; text-align: center; }
        h1 { margin: 0 0 8px; font-size: 26px; font-weight: 600; line-height: 1.25; }
        p { margin: 0; color: #7A6A82; font-size: 16px; line-height: 1.5; }
        .button { display: block; margin: 24px 0 32px; padding: 16px 24px; border-radius: 999px; background: #F28A3C; color: #FFFFFF; font-size: 17px; font-weight: 600; text-decoration: none; }
        .code { margin: 12px 0 0; padding: 16px; border-radius: 16px; background: #EEE7F8; color: #3E2A47; font-size: 30px; font-weight: 300; letter-spacing: 4px; user-select: all; }
        .small { margin-top: 24px; font-size: 14px; }
    </style>
</head>
<body>
<main>
    <h1>{{ __('invites.title') }}</h1>
    <p>{{ __('invites.intro') }}</p>
    <a class="button" href="{{ $appUrl }}">{{ __('invites.open') }}</a>
    <p>{{ __('invites.code_hint') }}</p>
    <div class="code">{{ substr($code, 0, 5) }}&#8203;{{ substr($code, 5) }}</div>
    <p class="small">{{ __('invites.no_app') }}</p>
</main>
</body>
</html>
