
let bengaliAudio = null;
const chatHistory = [];

const micButton = document.getElementById("micButton");
const clearButton = document.getElementById("clearButton");
const chatForm = document.getElementById("chatForm");
const messageInput = document.getElementById("messageInput");
const messages = document.getElementById("messages");
const statusText = document.getElementById("statusText");
const languageSelect = document.getElementById("languageSelect");
const speakToggle = document.getElementById("speakToggle");

let mediaRecorder = null;
let mediaStream = null;
let audioChunks = [];
let isRecording = false;
let isTranscribing = false;

function addMessage(role, text) {
  const message = document.createElement("div");
  message.className = `message ${role}`;

  const avatar = document.createElement("div");
  avatar.className = "avatar";
  avatar.textContent = role === "assistant" ? "I" : "Y";

  const bubble = document.createElement("div");
  bubble.className = "bubble";

  if (role === "assistant") {
    const name = document.createElement("b");
    name.textContent = "INDRA AI";
    bubble.appendChild(name);
  }

  const paragraph = document.createElement("p");
  paragraph.textContent = text;
  bubble.appendChild(paragraph);

  message.append(avatar, bubble);
  messages.appendChild(message);
  messages.scrollTop = messages.scrollHeight;
}

async function sendMessage(text) {
  const message = String(text || "").trim();
  if (!message) return;

  addMessage("user", message);
  messageInput.value = "";
  chatHistory.push({ role: "user", content: message });
  statusText.textContent = "INDRA AI is thinking...";

  const sendButton = chatForm.querySelector(".send-btn");
  sendButton.disabled = true;

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message,
        history: chatHistory.slice(0, -1)
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "INDRA AI could not answer.");
    }

    const reply = data.reply || "Sorry, I could not prepare a reply.";
    addMessage("assistant", reply);
    chatHistory.push({ role: "assistant", content: reply });
    statusText.textContent = "Reply ready";

    if (speakToggle.checked) {
      await speakReply(reply);
    }
  } catch (error) {
    console.error("Chat:", error);
    addMessage("assistant", error.message);
    statusText.textContent = error.message;
  } finally {
    sendButton.disabled = false;
  }
}

chatForm.addEventListener("submit", (event) => {
  event.preventDefault();
  sendMessage(messageInput.value);
});

clearButton.addEventListener("click", () => {
  chatHistory.length = 0;
  messages.replaceChildren();

  const greeting = document.createElement("div");
  greeting.className = "message assistant";
  greeting.innerHTML =
    '<div class="avatar">I</div><div class="bubble"><b>INDRA AI</b><p>Hello! I\'m ready. তুমি কী জানতে চাও? आप क्या जानना चाहते हैं?</p></div>';
  messages.appendChild(greeting);

  statusText.textContent = "Tap the microphone and start speaking";
  messageInput.value = "";
  messageInput.focus();
});

if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
  micButton.disabled = true;
  micButton.title = "Audio recording is not supported by this browser";
  statusText.textContent = "Voice input is not supported. You can type instead.";
} else {
  function releaseMicrophone() {
    if (mediaStream) {
      mediaStream.getTracks().forEach((track) => track.stop());
      mediaStream = null;
    }
  }

  async function transcribeRecording(blob) {
    if (blob.size === 0) {
      statusText.textContent = "No audio recorded. Tap the microphone and try again.";
      return;
    }

    isTranscribing = true;
    micButton.disabled = true;
    statusText.textContent = "Transcribing audio...";

    try {
      const response = await fetch(
        `/api/transcribe?language=${encodeURIComponent(languageSelect.value)}`,
        {
          method: "POST",
          headers: { "Content-Type": blob.type || "audio/webm" },
          body: blob
        }
      );
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.error ||
          (response.status === 413
            ? "Recording is too large. Please record a shorter message."
            : "Could not transcribe audio.")
        );
      }

      const transcript = String(data.text || "").trim();
      if (!transcript) {
        statusText.textContent = "No speech detected. Tap the microphone and try again.";
        return;
      }

      messageInput.value = transcript;
      await sendMessage(transcript);
    } catch (error) {
      console.error("Audio transcription:", error);
      statusText.textContent = error.message;
    } finally {
      isTranscribing = false;
      micButton.disabled = false;
      micButton.setAttribute("aria-label", "Start voice input");
    }
  }

  async function startRecording() {
    try {
      mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });

      const mimeType = [
        "audio/webm;codecs=opus",
        "audio/webm",
        "audio/mp4"
      ].find((type) => MediaRecorder.isTypeSupported(type));

      mediaRecorder = new MediaRecorder(
        mediaStream,
        mimeType ? { mimeType } : undefined
      );
      audioChunks = [];

      mediaRecorder.addEventListener("dataavailable", (event) => {
        if (event.data.size > 0) audioChunks.push(event.data);
      });

      mediaRecorder.addEventListener("stop", () => {
        const blob = new Blob(audioChunks, {
          type: mediaRecorder.mimeType || "audio/webm"
        });
        releaseMicrophone();
        transcribeRecording(blob);
      }, { once: true });

      mediaRecorder.start();
      isRecording = true;
      micButton.classList.add("listening");
      micButton.setAttribute("aria-label", "Stop voice input");
      statusText.textContent = "Listening... Tap the microphone again when finished.";
    } catch (error) {
      releaseMicrophone();
      console.error("Microphone:", error);
      statusText.textContent = error.name === "NotAllowedError"
        ? "Microphone access was denied. Allow microphone access in browser settings."
        : error.name === "NotFoundError"
          ? "No microphone was found."
          : `Could not start microphone: ${error.message}`;
    }
  }

  micButton.addEventListener("click", () => {
    if (isTranscribing) return;

    if (isRecording && mediaRecorder?.state === "recording") {
      isRecording = false;
      micButton.classList.remove("listening");
      micButton.setAttribute("aria-label", "Recording stopped");
      statusText.textContent = "Uploading audio for transcription...";
      mediaRecorder.stop();
      return;
    }

    startRecording();
  });
}

async function speakReply(text) {
  const selectedLanguage = languageSelect.value;

  const isBengali =
    selectedLanguage.toLowerCase().includes("bengali") ||
    selectedLanguage.toLowerCase().includes("bangla") ||
    selectedLanguage.toLowerCase().startsWith("bn");

  if (isBengali) {
    try {
      speechSynthesis.cancel();

      if (bengaliAudio) {
        bengaliAudio.pause();
        bengaliAudio = null;
      }

      statusText.textContent = "Generating Bengali voice...";

      const response = await fetch("/api/speak", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ text })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Bengali voice failed");
      }

      const audioBlob = await response.blob();
      const audioURL = URL.createObjectURL(audioBlob);

      bengaliAudio = new Audio(audioURL);

      bengaliAudio.onended = () => {
        URL.revokeObjectURL(audioURL);
        bengaliAudio = null;
      };

      bengaliAudio.onerror = () => {
        URL.revokeObjectURL(audioURL);
        bengaliAudio = null;
        statusText.textContent = "Bengali audio playback failed.";
      };

      await bengaliAudio.play();

      statusText.textContent = "INDRA AI is speaking Bengali...";

    } catch (error) {
      console.error("Bengali TTS:", error);
      statusText.textContent = error.message;
    }

    return;
  }

  // English and Hindi use Windows voices
  speechSynthesis.cancel();

  const lang = selectedLanguage.toLowerCase().includes("hindi")
    || selectedLanguage.startsWith("hi")
    ? "hi-IN"
    : "en-IN";

  const utterance = new SpeechSynthesisUtterance(text);

  utterance.lang = lang;
  utterance.rate = 0.9;
  utterance.pitch = 0.85;
  utterance.volume = 1;

  const voices = speechSynthesis.getVoices();

  const preferredVoice = lang === "hi-IN"
    ? voices.find(v => v.name.includes("Hemant"))
    : voices.find(v => v.name.includes("Ravi"));

  if (preferredVoice) {
    utterance.voice = preferredVoice;
  }

  speechSynthesis.speak(utterance);
}
