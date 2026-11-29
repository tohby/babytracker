{!! __('notifications.caregiver_invite.title', $replace) !!}

{!! __('notifications.caregiver_invite.intro_'.$role, $replace) !!}

{!! __('notifications.caregiver_invite.action', $replace) !!}: {!! $url !!}

{!! __('notifications.caregiver_invite.code_hint') !!} {!! $code !!}
{!! trans_choice('notifications.caregiver_invite.expiry', $days, ['days' => $days]) !!}

{!! __('notifications.caregiver_invite.ignore', $replace) !!}

--
{!! __('notifications.footer.reason_invite', ['email' => $email]) !!}
