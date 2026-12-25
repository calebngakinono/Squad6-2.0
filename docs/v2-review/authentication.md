# Phase 4 · Signing in, creating an account and passwords

The screens someone uses before the app opens, plus Change password in Settings. The questions of onboarding itself are the second half of Phase 4 and are not in this change, apart from its account step.

## Before and after

| Sign in · before | Now | Email, keyboard open · before | Now |
|---|---|---|---|
| ![A form with two buttons, two fields and three underlined links](ios/app-signin.png) | ![Welcome back over the winter print, with Apple, Google and email](authentication/sign-in-after.jpg) | ![The password field and the button are hidden](authentication/email-before.jpg) | ![Both fields, the message and the button above the keyboard](authentication/email-after.jpg) |

| Creating an account · before | Now | Reset code · before | Now |
|---|---|---|---|
| ![Welcome back, shown to someone new](authentication/sign-up-before.jpg) | ![Create your account](authentication/sign-up-after.jpg) | ![A plain field for the code](authentication/code-before.jpg) | ![Six boxes for the code](authentication/code-after.jpg) |

| Account step in onboarding | Check your email | Change password |
|---|---|---|
| ![Save your plan, with the same three choices](authentication/account-step.jpg) | ![Check your email over the winter print](authentication/confirm-email.jpg) | ![A screen of its own with the button above the keyboard](authentication/change-password.jpg) |

Sign in and Check your email use the print of the season the squad is playing.

![The sign-in screen in winter, spring, summer and fall](authentication/seasons.jpg)

Simulator captures of the real app on a local backend. The addresses are test data.

## What changed for people

| Situation | Before | Now |
|---|---|---|
| Choosing how to sign in | Apple, Google, a form and three links on one screen | Three equal choices. Email opens a screen of its own |
| Typing with the keyboard open | The password field and the button were hidden | Both fields, their messages and the button stay in view |
| A new person creating an account from Sign in | Greeted with "Welcome back" | "Create your account" |
| Getting a password wrong | One message under the whole form | The message is on the field it is about, and typing clears it |
| Checking what was typed | Not possible | An eye on every password field |
| Confirming the email address | A sentence, then sign in again by hand | "Check your email", with ways to send it again or fix the address. Coming back from the link carries on |
| Resetting a password when only the last step fails | **The message was lost and the app opened as if the new password had been saved** | "Your code worked and you're signed in. Your old password stays until you save a new one." |
| Signing in | A blank screen, then Home slid in from the left with grey corners | The screen stays until the account has loaded, then fades |
| Changing the password | A field that opened inside the list of settings | A screen of its own: Settings → Change password |

Nothing changed in how accounts work: the same Supabase calls, providers, password rule (8 characters), 6-digit code and session storage. No database change.

## How it works

- `placeFor` in `src/features/auth/place.ts` decides which screens exist: signed out, still in onboarding, or the app. While a new sign-in loads it keeps the signed-out screens. The root layout used to go blank there, which threw away the reset screen together with its message.
- `sign-in` is the front door, `email-sign-in` the form for both signing in and creating an account. `AccountChoices` draws the three choices on the front door and in onboarding's account step. `auth-form.tsx` and the old `ChangePassword` card are gone.
- Server errors become words in `messages.ts` and `recovery.ts`. Each names the field it belongs to. A reset never says whether an address has an account.
- `Screen` lifts its pinned button above the keyboard itself (`src/lib/keyboard.ts`) and keeps the focused field in view with its message. React Native's `KeyboardAvoidingView` kept using a first estimate of the header, so the button could touch the keyboard. Every screen with a pinned button gets this.
- `ArtScreen` is a title and actions with this season's print filling what is left. Use it when a screen has one thing to say.
- A password that was wrong or never sent is emptied on every way out (`useClearPasswordOnLeaving`, and `emptyPassword` in `email-sign-in`), because iOS offers to save whatever is left in the field. After one that works the offer still comes.

## Reproduce

S6 Dev on a simulator, signed out, on a local backend ([setup](../mobile-setup.md)). Start on the welcome screen. No account is needed.

```sh
maestro test apps/mobile/preview/flows/sign-in.yaml
```

Look at the captures as well. Maestro calls a field visible when only a sliver of it shows.

## Checks

- iPhone 17 simulator, iOS 27.2, 402 × 874, on a local backend · Wrong and too-short passwords. Creating an account from onboarding, by button and by return key, landing on the next question. Finished and unfinished accounts signing in. Signing out. Closing and reopening with an unfinished account. A full reset with a wrong code, then the old password, then a new one. A reset for an account that never finished onboarding. Changing the password from Settings.
- "Check your email" · Checked with the server's answer replaced, because the local backend does not ask for confirmation.
- Other sizes · The app drawn at 360 × 800, and at 375 × 667 with the room an iPhone SE keyboard leaves, inside the same simulator. Both fields, a two-line message and the button fit. The strong-password panel fits as well. These were not run on those devices.
- Text sizes · Default and two larger ones. Everything can be read and reached by scrolling.

![The account step, sign in and the reset code at a very large text size](authentication/large-text.jpg)

- Appearance · Light and dark. These screens stay navy in both, with a dark keyboard. Change password follows the setting.
- Other screens that use the changed `Screen` and `TextField` · Create squad, new post, describe meal and chat, with the keyboard open.

**Not checked** · Real Apple and Google accounts. The way back from the browser after confirming an address. Android, VoiceOver, TalkBack, a hardware keyboard and physical devices.

**Known** · iOS sets the text size of Apple's button itself, so it is slightly larger than the two below it and does not grow with larger text.
