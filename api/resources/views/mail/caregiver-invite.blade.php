<x-mail.layout :title="__('notifications.caregiver_invite.title', $replace)" :preview="__('notifications.caregiver_invite.preview', $replace)" mascot="waving" :email="$email" reason="invite">
    <x-mail.intro>{{ __('notifications.caregiver_invite.intro_'.$role, $replace) }}</x-mail.intro>
    <x-mail.button :url="$url">{{ __('notifications.caregiver_invite.action', $replace) }}</x-mail.button>
    <x-mail.note>{{ __('notifications.caregiver_invite.code_hint') }}</x-mail.note>
    <x-mail.code :code="$code" :split="5" :expiry="trans_choice('notifications.caregiver_invite.expiry', $days, ['days' => $days])" />
    <x-mail.note>{{ __('notifications.caregiver_invite.ignore', $replace) }}</x-mail.note>
</x-mail.layout>
