<?php

namespace App\Notifications;

use App\Models\BabyInvite;
use Illuminate\Notifications\AnonymousNotifiable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/**
 * "Ada invited you to Tobi's logs": a button to the invite link, plus the code to type into the app.
 */
class CaregiverInvite extends Notification
{
    public function __construct(public readonly BabyInvite $invite) {}

    /** @return list<string> */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(AnonymousNotifiable $notifiable): MailMessage
    {
        $replace = [
            'inviter' => $this->invite->inviter->name ?? __('notifications.caregiver_invite.someone'),
            'baby' => $this->invite->babyNames(),
        ];

        return (new MailMessage)
            ->subject(__('notifications.caregiver_invite.subject', $replace))
            ->view(['mail.caregiver-invite', 'mail.text.caregiver-invite'], [
                'replace' => $replace,
                'role' => $this->invite->role,
                'code' => $this->invite->code,
                'url' => $this->invite->url(),
                'days' => BabyInvite::TTL_DAYS,
                'email' => $notifiable->routeNotificationFor('mail'),
            ]);
    }
}
