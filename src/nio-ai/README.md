# Nio — AI Assistant

Futuristic AI chat interface with an interactive HTML5 Canvas particle network, prompt suggestion chips, offline demo mode, and an optional local Flask API (`app.py`).

## Files
- `index.html` — Chat UI and canvas container
- `styles.css` — Dark cyan glassmorphism layout
- `app.js` — Particle network + chat client (`Offline Demo` / `Flask Connected`)
- `app.py` — Optional Flask backend (`POST http://127.0.0.1:5000/ask`)
- `requirements.txt` — Python dependencies (`flask`, `flask-cors`, `openai`)
- `Run_Nio_AI.bat` — Windows quick-launch script

## Run Frontend Only (Offline Demo Mode)
Open `index.html` directly in any browser (or double-click `Run_Nio_AI.bat`).

## Optional Flask Backend
```bash
pip install -r requirements.txt
python app.py
```
Optionally set `OPENAI_API_KEY` before running `python app.py` for live OpenAI completions.
