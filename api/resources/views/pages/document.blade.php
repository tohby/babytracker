{{-- Public document page (/privacy, /terms, /support): same palette as the invite page, system fonts so no third party sees the visit. --}}
<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="referrer" content="no-referrer">
    <title>{{ $title }} · Nappa</title>
    <style>
        body { margin: 0; min-height: 100vh; background: linear-gradient(#FBF6F2, #EEE7F8); font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #3E2A47; }
        main { max-width: 680px; margin: 0 auto; padding: 24px 20px 32px; }
        nav { display: flex; flex-wrap: wrap; gap: 16px; margin-bottom: 24px; font-size: 15px; }
        nav .brand { margin-inline-end: auto; font-weight: 600; font-size: 17px; color: #3E2A47; }
        nav a { color: #7A6A82; text-decoration: none; }
        nav a[aria-current="page"] { color: #3E2A47; font-weight: 600; }
        article { padding: 32px 24px; background: #FFFFFF; border-radius: 32px; }
        h1 { margin: 0 0 16px; font-size: 30px; font-weight: 600; line-height: 1.25; }
        .version { margin: -12px 0 24px; color: #7A6A82; font-size: 14px; }
        h2 { margin: 32px 0 8px; font-size: 21px; font-weight: 600; line-height: 1.3; }
        h3 { margin: 24px 0 4px; font-size: 17px; font-weight: 600; }
        p, li { font-size: 16px; line-height: 1.6; }
        p { margin: 0 0 12px; }
        ul { margin: 0 0 12px; padding-inline-start: 20px; }
        li { margin-bottom: 8px; }
        a { color: #C4621A; overflow-wrap: anywhere; }
        footer { margin-top: 24px; color: #7A6A82; font-size: 14px; text-align: center; }
    </style>
</head>
<body>
<main>
    <nav>
        <span class="brand">Nappa</span>
        @foreach (\App\Http\Controllers\PublicPageController::PAGES as $link)
            <a href="{{ route($link) }}" @if ($link === $page) aria-current="page" @endif>{{ __("pages.nav.{$link}") }}</a>
        @endforeach
    </nav>
    <article>
        <h1>{{ $title }}</h1>
        @if ($version)
            <p class="version">{{ __('pages.version', ['version' => $version]) }}</p>
        @endif
        {!! $body !!}
    </article>
    <footer>{{ __('pages.footer', ['company' => config('nappa.legal.company')]) }}</footer>
</main>
</body>
</html>
