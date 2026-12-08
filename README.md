# INDRA AI — Personal Voice Assistant

A beginner-friendly personal AI voice assistant website with:
- Voice input recorded by the browser and transcribed with Groq Whisper
- AI responses through an Express backend and Groq API
- Spoken replies using browser text-to-speech
- English (India), Hindi, and Bengali language choices
- Responsive dark futuristic interface

## Requirements
- Node.js 18 or newer
- Google Chrome or Microsoft Edge recommended for voice input
- A Groq API key with API usage enabled

## Setup on Windows
1. Install Node.js LTS from https://nodejs.org/
2. Extract this ZIP file.
3. Open the extracted `indra-ai-voice-assistant` folder in VS Code.
4. In VS Code, choose **Terminal → New Terminal**.
5. Run:

   ```bash
   npm install
   ```

6. Copy `.env.example` and rename the copy to `.env`.
7. Open `.env` and replace the placeholder with your API key:

   ```env
   GROQ_API_KEY=your_real_api_key_here
   PORT=3000
   ```

   Keep the key private. Never put it in `public/app.js`, GitHub, or a screenshot.

8. Start the app:

   ```bash
   npm start
   ```

9. Open http://localhost:3000 in Chrome or Edge.
10. Allow microphone permission. Choose a language, tap the microphone, and speak.

## Important notes
- Microphone audio is sent to Groq for transcription after you stop recording. Allow microphone access in browser settings; if voice input does not work, type in the chat box.
- Browser speech synthesis uses voices installed/provided by the operating system and browser. The app prefers a voice that appears male when one is available, but cannot guarantee a male voice on every device. Install/select a suitable voice in Windows language/speech settings if needed.
- Bengali and Hindi recognition quality varies by browser and device.
- This starter version does not control your computer, send messages, access private files, or run in the background. Those features require additional permissions and secure integrations.
- For public hosting, deploy the Node.js server to a backend host and set `OPENAI_API_KEY` as a private environment variable there. GitHub Pages alone cannot run this backend.

## Troubleshooting
- **Missing API key:** confirm `GROQ_API_KEY` is set in `.env` in the project root beside `server.js`, then restart `npm start`.
- **Microphone blocked:** click the lock/site-settings icon beside the browser address and allow Microphone.
- **Port busy:** change `PORT=3001` in `.env` and visit http://localhost:3001.
- **Voice not supported:** use a current Chrome or Edge browser.
