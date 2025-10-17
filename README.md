# 🗓️ Planning Pal

**Planning Pal** is a clean, modern, open-source calendar and task-flow app.  
It helps you visualize time not as lists, but as connected paths of events — so you can plan your story, not just your schedule.

---

## 🚀 Features

| Category | Description |
|-----------|--------------|
| **Calendar View** | Minimal weekly calendar with smooth animations and highlight effects. |
| **Task Flow Visualization** | Connect tasks with straight (recommended) or dotted (optional) lines. |
| **Collaboration Ready** | Built to evolve into real-time planning and commenting. |
| **Responsive Design** | Works beautifully across desktop and mobile. |
| **Open Source** | Lightweight Next.js + Tailwind CSS stack, easily customizable. |

---

## 🧩 Tech Stack

| Layer | Technology |
|-------|-------------|
| Framework | [Next.js 14](https://nextjs.org) |
| Styling | [Tailwind CSS](https://tailwindcss.com) |
| Icons | [Lucide React](https://lucide.dev) |
| Deployment | GitHub Actions + Raspberry Pi 4 |

---

## 🛠️ Development Setup

```bash
git clone https://github.com/<your-username>/planning-pal.git
cd planning-pal
npm install
npm run dev
```

Visit `http://localhost:3000`.

---

## 🧠 Project Structure

```
components/
  ├── Navbar.tsx          # Compact expanding navbar
  ├── FeatureCard.tsx     # Hover-animated feature tiles
  ├── CalendarSlide.tsx   # Calendar carousel slide
  ├── TaskFlowSlide.tsx   # Visual flow with connected tasks
  ├── Carousel.tsx        # Auto-playing carousel logic
app/
  ├── page.tsx            # Landing page composition
public/
  └── assets/logo.svg
```

---

## 🧑‍💻 Scripts

| Command | Description |
|----------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm run start` | Run production server |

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
| GitHub Actions | [https://docs.github.com/en/actions](https://docs.github.com/en/actions) |

---

> _“Plan not only what happens — plan how it unfolds.”_