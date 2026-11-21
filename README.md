# Memory Maker 4K Videography — Official Production Portal

Live production & quotation website for **Memory Maker 4K Videography**, covering Weddings, Pre-Weddings, Engagements, and Birthday Celebrations.

---

## 📁 Clean Professional Folder Architecture

All website assets are strictly organized under `assets/`, while private client documents and raw Photoshop/Canva source files are protected by `.gitignore` so they are **never** published online.

```text
Memory Maker/
│
├── .gitignore                  # Keeps /docs, /logo, and internal files PRIVATE
├── index.html                  # Main production landing page & quotation portal
│
├── assets/                     # Dedicated public static assets directory
│   ├── brand/                  # Optimized web logos & brand icons
│   │   ├── logo_light.png
│   │   └── logo_dark.png
│   │
│   ├── images/                 # Compressed, web-ready photography
│   │   ├── hero.jpg
│   │   ├── essential.jpg
│   │   ├── signature.jpg
│   │   ├── heirloom.jpg
│   │   ├── engagement.jpg
│   │   ├── prewedding.jpg
│   │   └── g1.jpg ... g4.jpg
│   │
│   ├── css/                    # Modular stylesheet & luxury design system
│   │   └── style.css
│   │
│   └── js/                     # Client-side quotation calculator & WhatsApp API logic
│       └── main.js
│
├── vercel.json                 # Caching rules & security headers for Vercel
├── robots.txt                  # Search engine crawl rules
├── sitemap.xml                 # XML sitemap for SEO ranking
│
├── docs/                       # [PRIVATE / GITIGNORED] Internal Word quotations & client records
└── logo/                       # [PRIVATE / GITIGNORED] Raw uncompressed Photoshop/Canva exports
```

---

## 💻 How to Run and Test Locally

You can test the website on your local machine using any of the following simple methods:

### Method 1: Instant Python Local Server (Recommended)
Open your terminal (PowerShell, Command Prompt, or VS Code terminal) in this folder and run:
```bash
python -m http.server 3000
```
Then open your browser and go to:
👉 **[http://localhost:3000](http://localhost:3000)**

*(Press `Ctrl + C` in the terminal when you want to stop the server)*

---

### Method 2: Node.js / npx serve
If you have Node.js installed, simply run:
```bash
npx serve .
```

---

### Method 3: VS Code Live Server
If you use VS Code:
1. Install the **Live Server** extension.
2. Right-click on `index.html` and click **"Open with Live Server"**.

---

### Method 4: Direct Browser Double-Click
You can also simply double-click `index.html` in Windows File Explorer. It will open directly in Google Chrome or Microsoft Edge.

---

## 🚀 How to Push to GitHub & Deploy to Vercel / Render

Since Git is initialized and `.gitignore` is already protecting your private files, follow these commands to push:

### 1. Commit Your Code Locally
In PowerShell / Command Prompt inside this folder:
```bash
git add .
git commit -m "feat: complete production website with interactive quotation calculator"
```

### 2. Connect to Your GitHub Repository
1. Go to [github.com](https://github.com) and create a **New Repository** (e.g., `memory-maker-videography`).
2. Run:
```bash
git branch -M main
git remote add origin https://github.com/<YOUR_USERNAME>/<YOUR_REPO_NAME>.git
git push -u origin main
```

*(Notice that `/docs` and `/logo` will NOT be uploaded to GitHub, keeping your proprietary records private!)*

### 3. Deploy on Vercel (1-Click Automated Deployment)
1. Go to [vercel.com](https://vercel.com) and sign in with GitHub.
2. Click **"Add New..."** → **"Project"**.
3. Select your GitHub repository (`memory-maker-videography`).
4. Click **Deploy**.
5. Every time you push changes to GitHub in the future, Vercel will automatically update the live website!

---

## 📞 Support & Contacts
- **Proprietor:** Dharmendra Kumar Singh (`+91 79923 82506`)
- **Management:** Chitu Saini (`+91 62027 55988` / `+91 99735 29974`)
- **Email:** memorymakerhdvideography@gmail.com
