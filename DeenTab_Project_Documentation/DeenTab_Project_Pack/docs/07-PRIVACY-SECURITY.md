# 07 — Privacy and Security

## 1. Privacy promise

DeenTab does not operate an application backend. User preferences, quick links, bookmarks and progress are stored locally.

No:
- user accounts
- cloud sync
- analytics by default
- advertising
- tracking pixels
- sale or sharing of user data
- remote configuration service

## 2. Network requests

The extension may contact only the documented providers required for enabled features:
- `https://api.alquran.cloud`
- `https://cdn.islamic.network` (audio, if used)
- `https://api.aladhan.com`
- `https://api.kafela.net`
- SupportKori only if the user activates its support link/widget.

Document every additional host before adding it.

## 3. Permissions

Request the minimum permissions:
- `storage` for settings.
- `alarms` only if scheduled reminders are implemented.
- `notifications` only if the user enables prayer notifications.
- Host permissions only for the API domains actually used.

Do not request:
- `<all_urls>`
- browsing history
- cookies
- tabs permission unless a clearly justified feature requires it
- webRequest
- downloads unless a user-facing download feature requires it

Location:
- Manual city/country is the default.
- Ask for geolocation only after explicit user action.
- Explain that coordinates are sent to AlAdhan when calculating prayer times.
- Do not store precise location unless user chooses to save it.

## 4. API keys

No secret API keys may be included in:
- source code
- manifest
- local config committed to Git
- build output

If a provider changes to require a private secret, remove it from the direct integration plan unless the provider offers a public client-safe token or another no-backend option.

## 5. Content integrity

- Never alter Quran Arabic text.
- Preserve diacritics.
- Keep Quran and translation visually separate.
- Show source and edition.
- Show Hadith collection/reference and grade only when supplied.
- Do not generate Islamic rulings or references.
- Do not claim a dua or Hadith is authentic without a verifiable source.

## 6. Extension Content Security Policy

Manifest V3 extension pages disallow remotely hosted executable JavaScript. Do not add remote `<script src="https://...">` to the extension page. Bundle application JavaScript locally.

Third-party widgets must use an approved compatible integration, such as a documented iframe embed if the provider supports it. Review the iframe origin, sandbox needs, permissions and CSP. If no compatible embed is available, use an ordinary link.

## 7. User controls

Settings should provide:
- clear API cache
- reset settings
- export local data
- remove saved location
- manage optional cards
- manage notifications if implemented

## 8. Incident response

If a provider or dependency is compromised or begins requesting unexpected permissions:
- disable the integration
- remove the dependency or host permission
- document the issue
- publish a patch and release note
