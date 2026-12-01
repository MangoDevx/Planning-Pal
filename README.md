# 🗓️ Planning Pal

**Planning Pal** is a clean, modern, open-source calendar and task-flow app.  
It helps you visualize time not as lists, but as connected paths of events — so you can plan your story, not just your schedule.

Share a calendar with your team, see who's viewing it, chat beside the schedule, and get reminders before anything is due.

![Planning Pal landing page](docs/screenshots/landing-hero.png)

> Screenshots use fictional demo data.

---

## 🚀 Features

| Category | Description |
|-----------|--------------|
| **Collaborative Calendars** | Edit a shared calendar together. Changes arrive in real time over SignalR, and presence avatars show who's viewing. |
| **Live Chat** | Each calendar has a chat panel, so the discussion stays next to the schedule. |
| **Sharing & Permissions** | Invite people by email as **Viewer** or **Editor**, track pending invites, change roles, or revoke access. |
| **Dashboard** | Today's agenda, upcoming and important events, a monthly calendar and your notes on one screen. |
| **Labels & Colors** | Color-coded labels keep tasks grouped and easy to scan. |
| **Reminders & Push Notifications** | Choose how many days ahead and what time to be reminded. Notifications go out as web push (PWA). |
| **Time-Zone Aware** | Each calendar has its own time zone, and times convert correctly for each collaborator. |
| **Priority Calendar** | Star one calendar to make it the focus of your dashboard. |
| **Task Flow Visualization** | Connect tasks with straight (recommended) or dotted (optional) lines. |
| **Google Sign-In** | Sign in with Google (single sign-on); no separate password to manage. |

---

## 📸 Screenshots

### Collaborative calendar with presence and live chat
Everyone viewing the calendar shows up as an avatar in the header. Edits from collaborators appear immediately, and the chat panel stays open beside the schedule.

![Collaborative calendar](docs/screenshots/collaborative-calendar.png)

<table>
  <tr>
    <td width="30%" valign="top">
      <h4>Live chat</h4>
      <img src="docs/screenshots/live-chat.png" alt="Live chat panel" />
    </td>
    <td width="70%" valign="top">
      <h4>Share & manage access</h4>
      <img src="docs/screenshots/share-calendar.png" alt="Share calendar dialog" />
      <p>Invite teammates by email, choose Viewer or Editor, and see who has accepted, who is pending, and when each person was last active.</p>
    </td>
  </tr>
</table>

### Dashboard
Today's events, what's coming up, what's important, and your notes, all in one place.

![Dashboard](docs/screenshots/dashboard.png)

### Your calendars
Manage owned and shared calendars, set a priority calendar, and accept or decline invitations.

![Calendars list](docs/screenshots/calendars-list.png)

### Task editor with reminders
Set the date, time and label, mark a task as optional, and schedule a push reminder. Each task records who last updated it.

![Task editor](docs/screenshots/task-editor.png)

### Visual task flow
Connect moments on a timeline to show how a day unfolds.

![Task flow visualization](docs/screenshots/landing-flow.png)

---

## 🧩 Tech Stack

| Layer | Technology |
|-------|-------------|
| Frontend | [Next.js 15](https://nextjs.org) (App Router, Turbopack), React 19, TypeScript |
| Styling | [Tailwind CSS 4](https://tailwindcss.com) |
| Icons | [Lucide React](https://lucide.dev) |
| Real-time | [ASP.NET Core SignalR](https://learn.microsoft.com/aspnet/core/signalr) (presence, chat, live updates) |
| Backend | ASP.NET Core (.NET 9) Web API, Entity Framework Core + SQLite |
| Background jobs | [Hangfire](https://www.hangfire.io) (reminder scheduling) |
| Notifications | Web Push (VAPID) via a service worker; transactional email via [Brevo](https://www.brevo.com) |
| Auth | Google OAuth with cookie sessions |
| Deployment | GitHub Actions + Raspberry Pi 4 |

---

## 🛠️ Development Setup

### Prerequisites
- Node.js 20+
- [.NET 9 SDK](https://dotnet.microsoft.com/download)
- Google OAuth credentials (redirect URI `https://localhost:5055/signin-google`)

### Backend

The API listens on `https://localhost:5055`. Configure secrets with `dotnet user-secrets`:

```bash
cd PlanningPalBackend
dotnet user-secrets set "Db:ConnectionString" "Data Source=data.db"
dotnet user-secrets set "Google:ClientId" "<client-id>"
dotnet user-secrets set "Google:ClientSecret" "<client-secret>"
# Optional: push notifications and email invites
dotnet user-secrets set "Vapid:Public" "<vapid-public-key>"
dotnet user-secrets set "Vapid:Private" "<vapid-private-key>"
dotnet user-secrets set "Brevo:ApiKey" "<brevo-api-key>"

dotnet dev-certs https --trust
dotnet run
```

Database migrations run automatically on startup. In Development, the Hangfire dashboard is available at `https://localhost:5055/jobs`.

### Frontend

```bash
npm install
npm run dev:https
```

Create `.env.development.local` with:

```
NEXT_PUBLIC_API_BASE=https://localhost:5055
```

Visit `https://localhost:3000`. HTTPS is required because the auth cookie is `Secure` and `SameSite=None`.

---

## 🧠 Project Structure

```
src/
  app/
    page.tsx                 # Landing page (hero carousel + features)
    login/                   # Google sign-in
    dashboard/               # Today / upcoming / important events, notes
    calendars/list/          # Owned & shared calendars, invitations
    calendars/builder/       # Collaborative editor: presence, chat, sharing
    account/details/         # Account settings
    components/              # MonthlyCalendar, CalendarTaskModal, ShareCalendarModal, NotesCard, ...
  lib/
    api/                     # REST clients (calendars, labels, notes, notifications)
    hooks/                   # Data hooks (useCalendar, useCalendars, useNotes, ...)
    types/                   # DTOs and mappers
PlanningPalBackend/
  Controllers/               # Auth, Calendars, Labels, Notes, Colors, Notifications
  Hubs/CalendarHub.cs        # SignalR hub: presence, chat, live calendar updates
  Services/                  # Reminder scheduling, push delivery, share emails
public/
  sw.js                      # Service worker for push notifications
```

---

## 🧑‍💻 Scripts

| Command | Description |
|----------|-------------|
| `npm run dev` | Start development server |
| `npm run dev:https` | Start development server with a self-signed HTTPS certificate |
| `npm run build` | Build for production |
| `npm run start` | Run production server |
| `npm run lint` | Lint with the Next.js ESLint preset |

---

## 📜 License

Creative Commons Attribution-NonCommercial 4.0 International Public License © 2025 Planning Pal  
Free for personal use only.

---

## 🌐 Links

| Resource | URL |
|-----------|-----|
| Next.js Docs | [https://nextjs.org/docs](https://nextjs.org/docs) |
| Tailwind Docs | [https://tailwindcss.com/docs](https://tailwindcss.com/docs) |
| Lucide Icons | [https://lucide.dev](https://lucide.dev) |
| SignalR Docs | [https://learn.microsoft.com/aspnet/core/signalr](https://learn.microsoft.com/aspnet/core/signalr) |
| GitHub Actions | [https://docs.github.com/en/actions](https://docs.github.com/en/actions) |

---

> _“Plan not only what happens — plan how it unfolds.”_
