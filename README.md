# TextMotion — AI-Powered Text-to-Animation Chat Platform

Type a sentence, get a short animated video "sticker" in return — like chatting
with a bot that draws what you describe. Register, log in, and every sticker
you generate is saved to your personal chat history.

🔗 **Live Demo:** _add your Render link here after deployment_



## ✨ Features

- **User authentication** — secure registration & login (bcrypt password hashing + JWT sessions)
- **Chat-style interface** — type a sentence, see it appear as a message, get an animated reply
- **Keyword-based scene understanding** — recognizes English + Hinglish words (garden/bagicha, walk/ja rahi, dance/naach, etc.)
- **Procedural 2D animation** — canvas-drawn character + background scenes (garden, beach, night, home, school)
- **Real video generation** — animation is recorded live using the browser's MediaRecorder API into a genuine `.webm` video
- **Persistent history** — every generated sticker is saved to your account and reloads on next login
- **Download / Delete** — manage your generated stickers anytime


## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| Frontend | HTML5, CSS3, Vanilla JavaScript (ES Modules) |
| Animation | HTML5 Canvas API + MediaRecorder API |
| Backend | Node.js + Express |
| Auth | JWT (jsonwebtoken) + bcryptjs |
| Database | JSON files (`users.json`, `animations.json`) — videos stored as base64 directly in the database |

No frameworks, no build tools, no native-compiled dependencies — runs anywhere Node.js runs.



## 📁 Project Structure

textmotion/
├── server.js          → Express backend + REST API
├── config.js            → JWT secret + port config
├── package.json
├── middleware/
│   └── auth.js             → JWT verification middleware
└── public/
├── register.html
├── login.html
├── chat.html
├── style.css
├── scene-engine.js       → keyword analysis + canvas animation + recording
└── chat.js                 → chat UI logic + API calls

`data/` folder (with `users.json` and `animations.json`) is created automatically on first run.



## ▶️ Run Locally


git clone https://github.com/<your-username>/textmotion.git
cd textmotion
npm install
node server.js

Open `http://localhost:3000` in your browser (Chrome or Edge recommended, for MediaRecorder support).



## 🕹 How to Use

1. **Register** an account, then **log in**
2. On the chat page, type a sentence like:
   - *"I am walking in the garden"*
   - *"main beach par naach rahi hoon"*
   - *"so rahi hoon ghar par"*
3. Click **Generate** — a short animated sticker is created and saved automatically
4. Revisit anytime — your full sticker history reloads on login
5. Download or delete any sticker from its chat bubble


## 🧠 How It Works

1. Your sentence is scanned against keyword dictionaries to pick a **background** (garden/beach/night/home/school) and an **action** (walk/run/dance/jump/sleep/fly)
2. A matching scene is procedurally drawn on an HTML5 canvas, frame by frame
3. `canvas.captureStream()` + `MediaRecorder` record that live animation into a real `.webm` video — entirely in your browser
4. The video is converted to a base64 string and saved to the backend, linked to your account
5. Your chat history reloads it directly from the database on every visit



## 🚀 Deployment

Deployed on [Render.com](https://render.com) (free tier):
- Build Command: `npm install`
- Start Command: `node server.js`

> Note: the free tier's filesystem is not permanent — data may reset on
> redeploys or extended inactivity. For production use, swap the JSON-file
> database for a real database (e.g. MongoDB Atlas free tier).



## 🛠 Future Improvements

- Expand keyword dictionary and add more scenes/actions
- Move from JSON files to a real database (MongoDB/PostgreSQL)
- Add shareable sticker links
- Add a countdown animation before recording starts
- Mobile-responsive chat layout



## 👩‍💻 Author

**Nikita Selokar**
— MCA, Suryodaya College of Engineering and Technology, Nagpur
Deploy karne ke baad koi step me atko (build fail ho, ya link kaam na kare), exact error/screenshot bhej dena.
