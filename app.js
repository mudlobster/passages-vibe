const express = require('express');
const fs = require('fs');
const path = require('path');
const app = express();

const PORT = 3000;

// Serve static files (like passages.json)
app.use(express.static(__dirname));
app.use(express.json());

// Load passages
const passagesPath = path.join(__dirname, 'passages.json');
let passages = JSON.parse(fs.readFileSync(passagesPath, 'utf-8'));

// Likes file
const likesPath = path.join(__dirname, 'likes.json');
let likes = {};
if (fs.existsSync(likesPath)) {
  likes = JSON.parse(fs.readFileSync(likesPath, 'utf-8') || '{}');
}

// Serve main HTML
app.get('/', (req, res) => {
  res.send(`
  <!DOCTYPE html>
  <html lang="en">
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Passages</title>
    <style>
      body {
        font-family: sans-serif;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        min-height: 100vh;
        margin: 0;
        background: #f5f5f5;
        text-align: center;
      }
      .card {
        max-width: 400px;
        background: white;
        padding: 20px;
        border-radius: 16px;
        box-shadow: 0 4px 10px rgba(0,0,0,0.1);
      }
      button {
        border: none;
        padding: 10px 20px;
        margin: 10px;
        border-radius: 12px;
        font-size: 18px;
        cursor: pointer;
      }
      .like {
        background: #ffb3b3;
      }
      .next {
        background: #ddd;
      }
    </style>
  </head>
  <body>
    <div class="card">
      <h3 id="title"></h3>
      <p id="text"></p>
      <p><em id="author"></em></p>
      <button class="like">❤️</button>
      <button class="next">Next ➜</button>
    </div>

    <script>
      let passages = [];
      let current = 0;
      let seenToday = JSON.parse(localStorage.getItem('seenToday') || '[]');
      const today = new Date().toDateString();
      const lastDay = localStorage.getItem('lastDay');
      if (lastDay !== today) {
        seenToday = [];
        localStorage.setItem('lastDay', today);
      }

      async function loadPassages() {
        const res = await fetch('/passages.json');
        passages = await res.json();
        showNext();
      }

      function showNext() {
        const unseen = passages.filter(p => !seenToday.includes(p.id));
        if (unseen.length === 0) {
          alert("You've seen them all for today! Resetting.");
          seenToday = [];
          localStorage.setItem('seenToday', JSON.stringify([]));
          return showNext();
        }
        const random = unseen[Math.floor(Math.random() * unseen.length)];
        document.getElementById('title').innerText = random.title;
        document.getElementById('text').innerText = random.text;
        document.getElementById('author').innerText = random.author;
        document.querySelector('.like').onclick = () => sendLike(random.id);
        document.querySelector('.next').onclick = showNext;
        seenToday.push(random.id);
        localStorage.setItem('seenToday', JSON.stringify(seenToday));
      }

      async function sendLike(id) {
        await fetch('/api/like', { 
          method: 'POST', 
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id })
        });
        alert("❤️ Liked!");
      }

      loadPassages();
    </script>
  </body>
  </html>
  `);
});

// API endpoint for likes
app.post('/api/like', (req, res) => {
  const { id } = req.body;
  if (!id) return res.sendStatus(400);
  likes[id] = (likes[id] || 0) + 1;
  fs.writeFileSync(likesPath, JSON.stringify(likes, null, 2));
  res.sendStatus(200);
});

app.listen(PORT, () => console.log('✅ Server running on http://localhost:' + PORT));
