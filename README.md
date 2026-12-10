# Made For CA Office Management System
# VBY - CA Office Management System

Desktop application built with Electron, modular HTML, CSS, and JavaScript.

---

## 📁 Project Structure

```text
e:/Shiv CA Project/
├── package.json                         # npm configuration & scripts
├── index.html                           # Main application HTML
├── VBY_157_Applications_PnL_Complete.html # Original file (updated to use modular assets)
├── README.md                            # Documentation & development guide
├── .gitignore                           # Git ignore rules
│
├── config/                              # Environment configurations
│   ├── index.js                         # Config selector (dev vs prod)
│   ├── dev.config.js                    # Development configuration (DevTools, hot reload, watch)
│   └── prod.config.js                   # Production configuration (optimized, secure)
│
├── src/                                 # Electron main process source
│   ├── main.js                          # Application lifecycle & window creation
│   ├── preload.js                       # Secure context bridge preload script
│   └── watcher.js                       # Auto-reload & auto-restart file watcher
│
├── css/                                 # Styling
│   └── style.css                        # App stylesheet & responsive layout
│
└── js/                                  # Application Scripts
    └── script.js                        # App data, Excel handlers, and dashboard logic
```

---

## ⚡ Development & Auto-Reloading

You do **NOT** need to rebuild an installer or package the app to test changes.

### Start Development Server:
```bash
npm run dev
```

### 🔥 Hot Reload Behavior:
1. **HTML / CSS / JS changes (`index.html`, `css/**`, `js/**`)**:
   - The application window **automatically refreshes instantly** without restarting Electron.
   - Any edits to styles or logic are visible immediately.
2. **Main-process changes (`src/**`, `config/**`)**:
   - Electron **automatically relaunches** to pick up main-process changes.
3. **Developer Shortcuts**:
   - `F5` / `Ctrl+R`: Force-reload application window without cache.
   - `F12`: Toggle Chrome Developer Tools.

### Alternative (with Nodemon):
```bash
npm run dev:nodemon
```

---

## 🚀 Running in Production Mode

To preview the app exactly as it will run in a production build:
```bash
npm start
```
In production mode:
- Developer Tools are closed by default.
- File watchers and auto-reloaders are completely disabled for peak performance and zero CPU overhead.
