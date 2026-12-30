<div align="center">

<img src="assets/icon.png" alt="Personal Task Manager icon" width="96">

# Personal Task Manager

### Android application

**A planner made for your thumb: add, swipe, done.**

![React_Native](https://img.shields.io/badge/React_Native-0.88-20232A?logo=react&logoColor=white)
![Expo_SDK](https://img.shields.io/badge/Expo_SDK-58-000020?logo=expo&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Backend-3FCF8E?logo=supabase&logoColor=white)
![Android](https://img.shields.io/badge/Android-APK-3DDC84?logo=android&logoColor=white)

### [Download the latest APK](https://github.com/786riyaz/Personal_Task_Manager___React_Native/releases/latest) · [Web app](https://786riyaz.github.io/Personal_Task_Manager___React_JS/) · [Windows app](https://github.com/786riyaz/Personal_Task_Manager___ElectronJS/releases/latest)

</div>

---

## Table of contents

- [Project introduction](#project-introduction)
- [Project overview](#project-overview)
- [Screenshots](#screenshots)
- [Key features](#key-features)
- [Quick-add syntax](#quick-add-syntax)
- [Technology stack](#technology-stack)
- [System architecture](#system-architecture)
- [Architectural decisions](#architectural-decisions)
- [Frontend architecture](#frontend-architecture)
- [Backend architecture](#backend-architecture)
- [Database architecture](#database-architecture)
- [Database schema](#database-schema)
- [API documentation](#api-documentation)
- [Authentication and authorization](#authentication-and-authorization)
- [Security implementation](#security-implementation)
- [Third-party integrations](#third-party-integrations)
- [Project directory structure](#project-directory-structure)
- [Environment variables](#environment-variables)
- [Installation and setup](#installation-and-setup)
- [Local development](#local-development)
- [Error handling and validation](#error-handling-and-validation)
- [Performance considerations](#performance-considerations)
- [Deployment architecture](#deployment-architecture)
- [Testing and code quality](#testing-and-code-quality)
- [Important technical implementations](#important-technical-implementations)
- [Related applications](#related-applications)
- [Developer information](#developer-information)

## Project introduction

Personal Task Manager for Android is a touch-first task and habit planner that shares its account and data with the web and Windows apps.

## Project overview

The app is built with React Native and Expo on a Supabase backend. It is designed around phone patterns: bottom tabs, a floating add button, swipe gestures, action sheets and push notifications with buttons.

## Screenshots

### Getting started

<table>
<tr>
<td align="center" valign="top" width="33%"><img src="00_UT/01-app-icon.jpg" alt="App icon" width="100%"><br><sub>App icon</sub></td>
<td align="center" valign="top" width="33%"><img src="00_UT/02-sign-in.jpg" alt="Sign in" width="100%"><br><sub>Sign in</sub></td>
<td align="center" valign="top" width="33%"><img src="00_UT/03-notification-reminder.jpg" alt="Reminder notification" width="100%"><br><sub>Reminder notification</sub></td>
</tr>
</table>

### Planning your day

<table>
<tr>
<td align="center" valign="top" width="25%"><img src="00_UT/04-my-day.jpg" alt="My Day" width="100%"><br><sub>My Day</sub></td>
<td align="center" valign="top" width="25%"><img src="00_UT/05-regular-tasks.jpg" alt="Regular tasks" width="100%"><br><sub>Regular tasks</sub></td>
<td align="center" valign="top" width="25%"><img src="00_UT/06-planned.jpg" alt="Planned" width="100%"><br><sub>Planned</sub></td>
<td align="center" valign="top" width="25%"><img src="00_UT/07-important.jpg" alt="Important" width="100%"><br><sub>Important</sub></td>
</tr>
<tr>
<td align="center" valign="top" width="25%"><img src="00_UT/08-calendar-month.jpg" alt="Month" width="100%"><br><sub>Month</sub></td>
<td align="center" valign="top" width="25%"><img src="00_UT/09-calendar-week.jpg" alt="Week" width="100%"><br><sub>Week</sub></td>
<td align="center" valign="top" width="25%"><img src="00_UT/10-search.jpg" alt="Search" width="100%"><br><sub>Search</sub></td>
<td align="center" valign="top" width="25%"><img src="00_UT/11-filter.jpg" alt="Filter" width="100%"><br><sub>Filter</sub></td>
</tr>
</table>

### Creating and editing tasks

<table>
<tr>
<td align="center" valign="top" width="25%"><img src="00_UT/12-new-task-schedule.jpg" alt="New task: schedule" width="100%"><br><sub>New task: schedule</sub></td>
<td align="center" valign="top" width="25%"><img src="00_UT/13-new-task-details.jpg" alt="New task: details" width="100%"><br><sub>New task: details</sub></td>
<td align="center" valign="top" width="25%"><img src="00_UT/14-edit-task-schedule.jpg" alt="Edit task: schedule" width="100%"><br><sub>Edit task: schedule</sub></td>
<td align="center" valign="top" width="25%"><img src="00_UT/15-edit-task-subtasks.jpg" alt="Edit task: subtasks" width="100%"><br><sub>Edit task: subtasks</sub></td>
</tr>
</table>

### Lists and organisation

<table>
<tr>
<td align="center" valign="top" width="25%"><img src="00_UT/16-browse.jpg" alt="Browse" width="100%"><br><sub>Browse</sub></td>
<td align="center" valign="top" width="25%"><img src="00_UT/17-reorder-lists.jpg" alt="Reorder lists" width="100%"><br><sub>Reorder lists</sub></td>
<td align="center" valign="top" width="25%"><img src="00_UT/18-list-groups-subtasks.jpg" alt="Groups and subtasks" width="100%"><br><sub>Groups and subtasks</sub></td>
<td align="center" valign="top" width="25%"><img src="00_UT/19-more-options.jpg" alt="More options" width="100%"><br><sub>More options</sub></td>
</tr>
</table>

### Insights, settings and more

<table>
<tr>
<td align="center" valign="top" width="33%"><img src="00_UT/20-weekly-report.jpg" alt="Weekly report" width="100%"><br><sub>Weekly report</sub></td>
<td align="center" valign="top" width="33%"><img src="00_UT/21-streaks-and-history.jpg" alt="Streaks and history" width="100%"><br><sub>Streaks and history</sub></td>
<td align="center" valign="top" width="33%"><img src="00_UT/22-trash.jpg" alt="Trash" width="100%"><br><sub>Trash</sub></td>
</tr>
<tr>
<td align="center" valign="top" width="33%"><img src="00_UT/23-settings-dark.jpg" alt="Settings (dark)" width="100%"><br><sub>Settings (dark)</sub></td>
<td align="center" valign="top" width="33%"><img src="00_UT/24-settings-light.jpg" alt="Settings (light)" width="100%"><br><sub>Settings (light)</sub></td>
<td align="center" valign="top" width="33%"><img src="00_UT/25-get-app.jpg" alt="Get App" width="100%"><br><sub>Get App</sub></td>
</tr>
</table>


## Key features

### Tasks and organisation

| Feature | What it does |
|---|---|
| Lists and groups | Tasks live in lists; a list can be divided into groups, each with its own progress bar |
| Multiline tasks | A task title can span several lines |
| Subtasks | Checklist inside a task, reorderable; also drives the task's progress |
| Progress | 0 to 100 percent in steps of 10; 100 completes the task |
| Priority, tags, notes | High, medium or low priority, free tags, and notes with clickable links |
| Important and My Day | Star a task, or plan it for today |
| Work on this now | Marks one task as current and attaches the focus timer |
| Filters and search | Filter by priority or tag; search titles, notes and tags |

### Scheduling

| Feature | What it does |
|---|---|
| Due date, time and reminder | Dates are shown as DD-MMM-YYYY and times in 12-hour AM/PM |
| Regular tasks | Daily, weekly (chosen weekdays) or monthly (chosen dates), with separate reminder days and time |
| Skip today | Skips one occurrence without breaking the history |
| Streaks and history | Current and best streak with a day-by-day grid for every regular task |
| Calendar | Week view (one day under another) and month view; add a task on any day |
| Weekly report | Tasks completed in the last seven days, by day and by list |
| Quiet hours and daily summary | Hold alerts overnight and receive one morning overview |

### Safety and data

| Feature | What it does |
|---|---|
| Undo | Eight seconds to undo a deletion |
| Trash | Restore for seven days, delete permanently or empty |
| Backup | JSON export and import; import never overwrites live items |
| Automatic backup | One dated file per day in a folder you choose |
| Cleanup | Delete completed tasks, all tasks or all data, with confirmation |

### Mobile experience

| Gesture or control | Action |
|---|---|
| Floating **+** | Full-screen New task with every setting; date and time start at now |
| Swipe right | Complete or reopen |
| Swipe left | Delete, with Undo |
| Long press or **⋮** | Edit, work on it, skip, move, priority, delete |
| **⋮ > Reorder and move tasks** | Drag tasks and groups |
| Swipe on the calendar | Previous or next week or month |
| Bottom tabs | My Day, Regular, Planned, Calendar, Browse |

The app also provides notification buttons, a focus timer, dark and light themes, two columns on wide screens, **Get App** links and in-app updates.

## Quick-add syntax

Words at the **end of the first line** are read as settings:

| Typed | Result |
|---|---|
| `today`, `tomorrow`, `next week` | Due date |
| `5pm`, `at 9:30am`, `17:00` | Due time |
| `!high`, `!medium`, `!low` | Priority |
| `#home` | Tag |

`Pay electricity bill tomorrow 5pm #home !high`

## Technology stack

| Area | Technology |
|---|---|
| Framework | React Native 0.88, React 19, Expo SDK 58 |
| Language | TypeScript 5.9 (strict) |
| Server state | TanStack Query 5 |
| Storage | AsyncStorage |
| Notifications | expo-notifications, Expo Push, Firebase Cloud Messaging |
| Files | expo-file-system, expo-sharing, expo-document-picker |
| Graphics and fonts | react-native-svg, Plus Jakarta Sans |
| Builds | EAS Build |

## System architecture

```mermaid
flowchart LR
    subgraph Phone
      UI[Screens] --> Store[Data store]
      Store <--> KV[(AsyncStorage)]
      UI --> Local[Scheduled notifications]
    end
    Store <--> S[(Supabase)]
    Cron[pg_cron] --> Fn[send-reminders] --> S
    Fn --> Expo[Expo Push] --> FCM[Firebase Cloud Messaging] --> Phone
```

## Architectural decisions

| Decision | Reason |
|---|---|
| State-based navigation with five tabs | A small, dependency-free navigation model |
| Own date and time pickers | The same formats on every phone |
| Own drag-and-drop and swipe handling | Built on React Native's `PanResponder` |
| Shared schedule module | The phone and server agree on when alerts are due |

## Frontend architecture

| Module | Responsibility |
|---|---|
| `App.tsx` | Fonts, session, deep links |
| `screens/Main.tsx` | Tabs, views, filters |
| `screens/Composer.tsx`, `Detail.tsx` | Create and edit |
| `screens/TaskRow.tsx` | Row and gestures |
| `screens/Menu.tsx` | Browse tab and lists |
| `screens/Calendar.tsx`, `Views.tsx`, `Regular.tsx` | Calendar, report, Trash, streaks, focus, settings |
| `data.ts`, `kv.ts` | Sync, outbox, recurrence, storage |
| `reminders.ts`, `schedule.ts`, `push.ts` | Notifications |
| `kit.tsx`, `ui.tsx`, `drag.tsx`, `keyboard.tsx` | Interface building blocks |

## Backend architecture

Supabase provides authentication, the database and the `send-reminders` Edge Function. The server code lives in the web repository.

## Database architecture

Data is stored in Supabase PostgreSQL. All three applications use the same project and tables.

```mermaid
erDiagram
    lists ||--o{ task_groups : contains
    lists ||--o{ tasks : contains
    task_groups |o--o{ tasks : groups
    tasks ||--o{ subtasks : has
    tasks ||--o| snoozes : snoozed
    lists {
        uuid id PK
        uuid user_id
        text name
        float position
        bool is_my_day
        timestamptz deleted_at
    }
    task_groups {
        uuid id PK
        uuid list_id FK
        text name
        float position
        timestamptz deleted_at
    }
    tasks {
        uuid id PK
        uuid list_id FK
        uuid group_id FK
        text title
        bool is_completed
        date due_date
        time due_time
        timestamptz reminder_at
        text repeat_rule
    }
    subtasks {
        uuid id PK
        uuid task_id FK
        text title
        bool is_completed
        float position
    }
```

## Database schema

<details>
<summary><b>All columns</b></summary>

| Table | Columns |
|---|---|
| `lists` | `id`, `user_id`, `name`, `position`, `is_my_day`, `created_at`, `deleted_at` |
| `task_groups` | `id`, `user_id`, `list_id`, `name`, `position`, `created_at`, `deleted_at` |
| `tasks` | `id`, `user_id`, `list_id`, `group_id`, `title`, `is_important`, `is_completed`, `completed_at`, `is_current`, `due_date`, `due_time`, `my_day_date`, `reminder_at`, `repeat_rule`, `repeat_days`, `remind_days`, `remind_time`, `skip_dates`, `done_dates`, `progress_done`, `progress_total`, `notes`, `priority`, `tags`, `position`, `created_at`, `updated_at`, `deleted_at` |
| `subtasks` | `id`, `user_id`, `task_id`, `title`, `is_completed`, `position` |
| `push_devices` | `token`, `user_id`, `kind` (`web` or `expo`), `data`, `timezone`, `prefs`, `updated_at` |
| `push_sent` | `user_id`, `key`, `sent_at` |
| `push_status` | `id`, `last_run` |
| `snoozes` | `task_id`, `user_id`, `until` |

</details>

| Rule | Implementation |
|---|---|
| Ownership | Composite foreign keys keep lists, groups, tasks and subtasks under one user |
| Valid values | Check constraints on `repeat_rule`, `priority` and progress |
| One My Day list | Partial unique index on `lists` |
| Timestamps | A trigger maintains `tasks.updated_at` |
| Trash retention | A `pg_cron` job removes items deleted more than seven days ago |

## API documentation

The applications talk directly to Supabase through `@supabase/supabase-js`; Row Level Security enforces access.

| Operation | Call |
|---|---|
| Read | `select('*').order('position')` on `lists`, `task_groups`, `tasks`, `subtasks` |
| Create | `upsert(row)` with a client-generated UUID |
| Update | `update(row).eq('id', id)`; bulk changes use `.in('id', ids)` in batches of 100 |
| Move to Trash | `update({ deleted_at })` |
| Delete permanently | `delete()` for subtasks and Trash items |
| Sign up and sign in | `auth.signUp`, `auth.signInWithPassword` |
| Password recovery | `auth.resetPasswordForEmail`, `auth.updateUser` |
| Sign out | `auth.signOut` |
| Register a device | `rpc('register_device', { p_token, p_kind, p_data, p_timezone })` |
| Snooze | `from('snoozes').upsert({ task_id, until })` |

| Edge Function | `send-reminders` |
|---|---|
| Method | `POST` |
| Authorisation | `x-cron-secret` header |
| Success | `{ "sent": 0 }` |
| Errors | `403` wrong secret, `500` database error |

## Authentication and authorization

Supabase Auth provides email and password accounts with persisted, automatically refreshed sessions. Passwords need at least six characters and can be shown or hidden while typing. Confirmation and password-reset emails are delivered through Brevo, configured as the SMTP provider in Supabase.

Email links open the app through the `taskmanager://` scheme.

## Security implementation

| Area | Measure |
|---|---|
| Data access | Row Level Security on every table limits each user to their own rows |
| Keys | Only the public anon key ships in the applications; it grants nothing without a signed-in session |
| Backups | A backup belonging to another account is rejected on import |
| Configuration | Keys are supplied at build time through environment variables |
| Firebase | The service account key is uploaded to EAS and kept out of the repository |
| Sign out | The device is unregistered from push and scheduled notifications are cleared |

## Third-party integrations

| Service | Use |
|---|---|
| Supabase | Authentication, database, reminder function |
| Brevo | SMTP delivery of authentication emails |
| Expo (EAS, Push) | Builds and notification delivery |
| Firebase Cloud Messaging | Android push transport |

## Project directory structure

```text
├── App.tsx
├── app.config.js       # Expo configuration
├── eas.json            # build profile
├── assets/             # icons and splash
├── src/
│   └── screens/
└── supabase/           # initial SQL
```

## Environment variables

| Variable | Purpose |
|---|---|
| `EXPO_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Anon or publishable key |

Set them in `.env` for local runs and in the EAS **preview** environment for builds.

## Installation and setup

Requirements: Node.js 22.13 or newer and an Android phone.

```bash
git clone https://github.com/786riyaz/Personal_Task_Manager___React_Native.git
cd Personal_Task_Manager___React_Native
cp .env.example .env
npm install
npx expo start
```

Add `taskmanager://auth` (and `exp://**` while using Expo Go) to the Supabase redirect URLs.

### Database setup

In the Supabase SQL Editor, run these files in order.

| Step | Files | Source |
|---|---|---|
| Core schema | `001_schema.sql` to `007_skip_today.sql` | [`supabase/` in the Windows repository](https://github.com/786riyaz/Personal_Task_Manager___ElectronJS/tree/main/supabase) |
| Server push | `004_push.sql`, `008_push_snooze.sql` | [`supabase/` in the web repository](https://github.com/786riyaz/Personal_Task_Manager___React_JS/tree/main/supabase) |
| Schedule | `005_cron.sql`, after the function is deployed | Web repository |

### Android push

1. In Firebase, add an Android app with package `com.tasks.mobile` and save `google-services.json` in the project root.
2. Upload the FCM V1 service account key with `npx eas-cli credentials -p android`.
3. Deploy `send-reminders` as described in the web repository.

## Local development

| Command | Description |
|---|---|
| `npx expo start` | Development server for Expo Go |
| `npm run typecheck` | Type check |

Expo Go runs on-phone reminders; server push needs an installed build.

## Error handling and validation

| Situation | Handling |
|---|---|
| Missing configuration | Setup message |
| Offline edits | Queued and sent later |
| Rejected save | Alert with the reason |
| Notifications blocked | Shortcut to system settings |
| Push unavailable | On-phone reminders are used |

## Performance considerations

- Optimistic updates and a local cache
- Up to 60 upcoming alerts are scheduled on the phone
- Data refreshes when the app returns to the foreground

## Deployment architecture

```bash
npx eas-cli env:push --environment preview --path .env
npx eas-cli build -p android --profile preview
```

The `preview` profile produces an installable APK for internal distribution, and raises the Android version code on every build.

### In-app updates

The installed app checks the latest GitHub release when it opens and offers to install a newer APK. **Settings > Check for updates** does the same on demand and shows the installed version. Android asks you to confirm each installation, and the first time asks you to allow installs from this app.

To publish an update:

1. Raise `version` in `app.config.js`.
2. Commit, build with EAS and download the new APK.
3. Create a GitHub release tagged `v<version>`, attach the APK and publish it as **Latest**.

The tag must match `version`, and every build must use the same EAS keystore.

## Testing and code quality

TypeScript runs in strict mode through `npm run typecheck`.

## Important technical implementations

### Offline changes

```mermaid
flowchart LR
    A[User action] --> B[Update screen]
    B --> C[Queue change locally]
    C --> D{Online?}
    D -- Yes --> E[Send in order]
    D -- No --> F[Keep and retry every 15 s]
    E --> G[(Supabase)]
```

Data is refreshed every 30 seconds. A network or server error keeps a change in the queue; a rejected change is reported and dropped. The last loaded data is used when the server cannot be reached.

### Repeating tasks

A repeating task is a single row. When it is ticked it shows as done for that day and records the date in `done_dates`. After the day passes, the app saves a completed copy as history, moves the task to its next scheduled day and resets subtasks and progress. The copy's ID is derived from the task ID and date, so several devices doing this at once produce one record.

### Notifications

```mermaid
sequenceDiagram
    participant Cron as pg_cron (every minute)
    participant Fn as send-reminders
    participant DB as PostgreSQL
    participant Push as Web Push / Expo Push
    participant Device
    Cron->>Fn: POST with x-cron-secret
    Fn->>DB: devices, open tasks, snoozes
    Fn->>Fn: work out due alerts per time zone
    Fn->>DB: claim alert in push_sent
    Fn->>Push: send
    Push->>Device: notification
    Fn->>DB: update push_status
```

The function covers one-time and repeating tasks, skipped days, snoozes, quiet hours and the daily summary. Each alert is claimed per device before sending, which prevents duplicates; a failed send is released and retried. An app relies on the server only while `push_status` shows a run within the last five minutes, and otherwise raises its own reminders.

Android notifications offer **Mark complete**, **Snooze 10 min** and **Snooze 1 hour**. The app asks for notification permission on start until you answer. Exact-alarm permissions keep on-phone reminders punctual. Aggressive battery saving on some phones can delay alerts; set the app's battery use to **Unrestricted**.

## Related applications

Every app has a **Get App** menu that links to the others. All of them use the same account and data.

| Platform | Get it | Source |
|---|---|---|
| Web | [Open the app](https://786riyaz.github.io/Personal_Task_Manager___React_JS/) | [Repository](https://github.com/786riyaz/Personal_Task_Manager___React_JS) |
| Windows | [Download latest installer](https://github.com/786riyaz/Personal_Task_Manager___ElectronJS/releases/latest) | [Repository](https://github.com/786riyaz/Personal_Task_Manager___ElectronJS) |
| Android | [Download latest APK](https://github.com/786riyaz/Personal_Task_Manager___React_Native/releases/latest) | [Repository](https://github.com/786riyaz/Personal_Task_Manager___React_Native) |

## Developer information

**Riyaz Pathan** · [github.com/786riyaz](https://github.com/786riyaz)
