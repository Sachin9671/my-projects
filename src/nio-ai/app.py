"""Optional local Flask API server for Nio - AI Assistant."""

from datetime import datetime
import os
from flask import Flask, jsonify, request
from flask_cors import CORS

app = Flask(__name__)
CORS(app)


def fallback_answer(question: str) -> str:
    q = question.lower()
    if any(word in q for word in ("hello", "hi", "hey")):
        return "Hello from Nio Flask Backend! Ask me anything or set OPENAI_API_KEY for live LLM answers."
    if any(word in q for word in ("who", "built", "creator", "sachin")):
        return "Nio was created by Sachin Yadav (Sachin9671) as part of the my-projects showcase."
    if "time" in q:
        return f"Server local time is {datetime.now().strftime('%I:%M:%S %p')}."
    return (
        "Flask backend is connected! Set the OPENAI_API_KEY environment variable to enable "
        "live OpenAI completions, or enjoy built-in responses."
    )


@app.get("/health")
def health():
    return jsonify({"status": "ok", "openai_configured": bool(os.environ.get("OPENAI_API_KEY"))})


@app.post("/ask")
def ask():
    data = request.get_json(silent=True) or {}
    question = str(data.get("question", "")).strip()
    if not question:
        return jsonify({"error": "Question is required"}), 400

    api_key = os.environ.get("OPENAI_API_KEY")
    if api_key:
        try:
            from openai import OpenAI

            client = OpenAI(api_key=api_key)
            completion = client.chat.completions.create(
                model=os.environ.get("NIO_OPENAI_MODEL", "gpt-4o-mini"),
                messages=[
                    {"role": "system", "content": "You are Nio, a concise helpful AI assistant."},
                    {"role": "user", "content": question},
                ],
                max_tokens=200,
            )
            answer = completion.choices[0].message.content.strip()
            return jsonify({"answer": answer, "mode": "openai"})
        except Exception as exc:
            return jsonify({"answer": f"{fallback_answer(question)} (OpenAI fallback: {exc})", "mode": "fallback"})

    return jsonify({"answer": fallback_answer(question), "mode": "flask-local"})


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)
