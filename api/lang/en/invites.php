<?php

// The page a shared invite link opens in a browser (routes/web.php › invite.show).
// It never names the baby or the inviter: link previews and crawlers can see it.

return [
    'title' => 'You’re invited to Nappa',
    'intro' => 'Someone wants to share their baby’s naps, feeds and nappies with you.',
    'open' => 'Open in Nappa',
    'code_hint' => 'Or open Nappa, go to Family › Join with a code and enter:',
    'no_app' => 'Don’t have Nappa yet? Install it, sign in, then open this link again.',
];
