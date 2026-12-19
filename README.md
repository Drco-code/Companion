# UG Sakai Companion

An unofficial Expo app that shows University of Ghana Sakai deadlines, announcements and courses at a glance.

## How it connects to Sakai

The app signs in to `https://sakai.ug.edu.gh` directly with the student's Student ID and PIN (the same as the Sakai website) and reads data from Sakai's `/direct` API:

| Data | Endpoint |
|---|---|
| Sign in | `POST /direct/session` |
| Student | `GET /direct/user/current.json` |
| Courses | `GET /direct/site.json` |
| Assignments + your submission, grade, instructions | `GET /direct/assignment/my.json` |
| Announcements | `GET /direct/announcement/user.json` |
| Tests & quizzes (calendar deadlines) | `GET /direct/calendar/my.json` |

- **Privacy:** the Student ID and PIN are stored only in the phone's secure storage (iOS Keychain / Android Keystore) and are sent only to `sakai.ug.edu.gh`. There is no backend.
- **Offline:** each sync is saved in SQLite, so the app opens with the last data and keeps counting time left without a connection.
- **Gentle on Sakai:** one sync is a sign-in (reused for 20 minutes) plus five reads, one at a time. UG's network drops bursts of connections, and some networks can't reach Sakai at all (campus Wi-Fi works); the app says so instead of retrying hard.
- **Reminders:** local notifications 3 days / 24 h / 1 h before each unsubmitted deadline, re-scheduled after every sync.

## Development

This project uses Bun and Expo SDK 57. It needs a development build (it uses `expo-notifications`, `expo-calendar`, `expo-haptics` and `@expo/ui`):

```bash
bun install
bunx expo run:android   # or: bunx expo run:ios (macOS), or eas build --profile development
```

## Validation

```bash
bunx tsc --noEmit
bunx expo lint
```
