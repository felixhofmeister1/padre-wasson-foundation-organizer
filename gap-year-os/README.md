# Gap Year OS

Your personal planner for the gap year: what to do **today**, a **timeline** of the whole year, your **week**, and your big **goals**.

- **Private.** Everything is saved on your device only. There are no accounts, no tracking and no outside services. Even the hosted website cannot send your data anywhere, because its security settings only let it talk to itself.
- **Works offline.** Once opened, it runs without internet.
- **Installable.** Add it to your iPhone or iPad home screen and it behaves like a normal app.

---

## 1. Run it on your computer

You need **Node.js** once. Download the "LTS" version (22 or newer) from <https://nodejs.org> and install it.

Then open the **Terminal** app (on Windows: "PowerShell") and type these commands one by one. Press Enter after each one.

```bash
cd path/to/padre-wasson-foundation-organizer/gap-year-os   # go into the app folder
npm install                                                # downloads the building blocks (only needed once)
npm run dev                                                # starts the app
```

Then open **<http://localhost:5173>** in your browser.

To try it on your iPad or iPhone while it runs on your computer:
1. Make sure both are on the same Wi-Fi.
2. Find the line starting with `Network:` in the Terminal, for example `http://192.168.0.23:5173`.
3. Open that address in Safari.

Press `Ctrl + C` in the Terminal to stop it.

| Command           | What it does                                               |
| ----------------- | ---------------------------------------------------------- |
| `npm run dev`     | Runs the app while you work on it (updates as you save).   |
| `npm run build`   | Makes the final, optimised version in the `dist` folder.   |
| `npm run preview` | Runs that final version, including offline mode.           |
| `npm test`        | Checks the date, habit, timeline and backup logic.         |

---

## 2. Put it online with Vercel (free)

The app lives in the `gap-year-os` folder of the `padre-wasson-foundation-organizer` repository. Your other project lives in the same repository, so the one important step is telling Vercel which folder to use.

**Step 1: get the code onto the `main` branch.**
1. Open the repository on github.com.
2. GitHub shows a yellow bar for the branch `claude/kind-carson-jhxe9y`. Click **Compare & pull request**.
3. Click **Create pull request**, then **Merge pull request**.

This only adds the `gap-year-os` folder; your other project is not changed.

**Step 2: create a new Vercel project.**
1. Go to <https://vercel.com> and sign in with GitHub.
2. Click **Add New… → Project**.
3. Next to `padre-wasson-foundation-organizer`, click **Import**.
4. Under **Root Directory**, click **Edit** and choose **`gap-year-os`**. This is the important bit.
5. **Framework Preset** should say **Vite**. Leave everything else as it is.
6. Give it a name you like, e.g. `gap-year-os`, and click **Deploy**.

After about a minute you get an address like `https://gap-year-os.vercel.app`. That's your app.

From now on, every change merged into `main` updates the app automatically. The next time you open the app, it shows an **Update** button. Tap it to load the new version; your data stays.

> Anyone who opens the address only sees their own, empty planner. Your data never leaves your device.

*Optional tidy-up:* your other project's Vercel setup is separate and keeps working as before. If you don't want Gap Year OS to rebuild when only the other project changes:
1. In Vercel, open the Gap Year OS project, then **Settings → Git → Ignored Build Step**.
2. Choose "Custom" and enter: `git diff --quiet HEAD^ HEAD ./`

---

## 3. Add it to your iPhone or iPad home screen

1. Open your app's address in **Safari** (it must be Safari).
2. Tap the **Share** button (the square with the arrow pointing up). On newer iOS versions you may need to tap **⋯** first.
3. Tap **Add to Home Screen**. If you see **Open as Web App**, keep it switched on.
4. Tap **Add**.

The Gap Year OS icon is now on your home screen. It opens full screen and works offline.

**Important:**
- **Use the home-screen app.** On iPhone and iPad, the home-screen app keeps its own data, separate from the Safari tab. If you already added things in Safari, move them over:
  1. In Safari: **Settings → Export JSON**.
  2. In the home-screen app: **Settings → Import JSON**.
- **Each device has its own data.** To copy your plans from your iPhone to your iPad:
  1. On the iPhone: **Export JSON**, then send the file to the iPad (AirDrop or the Files app).
  2. On the iPad: **Import JSON** and pick that file.
- **Back up now and then**, for example every Sunday. Tap **Export JSON** and keep the file in iCloud Drive. If your phone is lost or reset, **Import JSON** brings everything back.

On a computer (Chrome or Edge), click the install icon in the address bar to get a desktop app.

---

## 4. Using the app (quick tour)

- **+ button** (bottom right, on every screen): add a task, event, deadline, period, daily goal (habit) or goal.
- **Tap anything** to edit every detail, mark it done, skip it, move it to another day, or delete it. Deleting has **Undo**.
- **Today:** tick off your daily goals (finish them all for a surprise), see countdowns, what's next and anything overdue.
- **Timeline:**
  - Scroll sideways through the year.
  - **Press and hold** a bar or diamond, then drag to move it.
  - Drag the **ends** of a bar to change its dates.
  - Tap an empty spot to add a period there.
  - Switch between Week, Month, Quarter and Full with the buttons at the top.
  - The ⚠ button shows overlapping commitments.
- **Week:** your 7 days. Tap a day's date to tick off that day's goals, or tap the empty space in a day to add something.
- **Goals:** big things you're working toward. Link tasks and habits to a goal and its progress fills in by itself, or set the progress by hand.
- **Search:** the magnifying glass, or `Ctrl/⌘ + K` on a keyboard. Press `N` on a keyboard to add something new.
- **Settings** (gear icon):
  - Your name and light or dark mode.
  - Categories: rename, recolour, reorder, add or delete.
  - Backups.
  - Delete all data.

### About reminders

Reminders show up **while the app is open** (also as a notification if you allowed it). Web apps on iPhone and iPad can't wake themselves up at a set time without a server, and this app deliberately has no server. For alarms that must ring when the app is closed, use your phone's Clock or Reminders app as well.

---

## 5. Changing things

- **App name:** edit `src/config.ts`. The name, short home-screen name and colours all live there.
- **Default categories and colours:** `src/store/defaults.ts`. These only apply to a fresh start; existing categories are edited in Settings.
- **Look and feel:** colours and effects are at the top of `src/index.css` (dark and light theme).

### How saved data stays safe when the app changes

All data is stored in the browser under the key `gyos-data`, together with a **version number**.

If a future change needs a different data format:
1. Change the types in `src/store/types.ts`.
2. Increase `DATA_VERSION` in `src/store/migrations.ts` by 1.
3. Add an upgrade step to `STEPS` in the same file. It turns old data into the new shape.

When the app loads old data, or an old backup file, it upgrades it automatically, step by step. It also repairs damaged entries instead of crashing. `npm test` checks this.

### Where things are

```
gap-year-os/
├── index.html            the page shell (title, icons, phone settings)
├── vite.config.ts        build setup + offline/installable app settings
├── vercel.json           hosting settings (security and caching)
├── public/               icons and the favicon
└── src/
    ├── config.ts         app name and colours
    ├── App.tsx           puts the screens together
    ├── screens/          Today, Timeline, Week, Goals, Settings
    ├── features/         the parts of each screen (editor, timeline, week, goals, search)
    ├── components/       buttons, cards, sheets, the tab bar and side rail
    ├── store/            the saved data: types, defaults, upgrades
    └── lib/              date maths, habits and streaks, backups, reminders
```
