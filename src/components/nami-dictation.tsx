import { useEffect, useRef, useState } from "react"
import { VoiceInput, type VoiceStatus } from "./voice-input"

interface Recognition extends EventTarget {
  lang: string
  continuous: boolean
  interimResults: boolean
  start(): void
  stop(): void
  abort(): void
}

type RecognitionWindow = Window & {
  SpeechRecognition?: new () => Recognition
  webkitSpeechRecognition?: new () => Recognition
}

type ResultEvent = Event & {
  results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>
}

export function NamiDictation({ onText }: { onText: (text: string) => void }) {
  const active = useRef<Recognition | null>(null)
  const [status, setStatus] = useState<VoiceStatus>("idle")
  const [transcript, setTranscript] = useState("")
  const [startedAt, setStartedAt] = useState<number>()
  const [errorText, setErrorText] = useState("")

  function abort() {
    const recognition = active.current
    active.current = null
    recognition?.abort()
  }

  useEffect(() => abort, [])

  function start() {
    if (active.current) return
    const browser = window as RecognitionWindow
    const SpeechRecognition = browser.SpeechRecognition ?? browser.webkitSpeechRecognition
    if (!SpeechRecognition) {
      setErrorText("Questo browser non supporta la dettatura.")
      setStatus("error")
      return
    }

    const recognition = new SpeechRecognition()
    recognition.lang = "it-IT"
    recognition.continuous = true
    recognition.interimResults = true
    let finalText = ""
    active.current = recognition
    setTranscript("")
    setStartedAt(Date.now())
    setStatus("listening")

    recognition.addEventListener("result", (event) => {
      if (active.current !== recognition) return
      const results = Array.from((event as ResultEvent).results)
      finalText = results.filter((result) => result.isFinal).map((result) => result[0].transcript.trim()).join(" ").trim()
      setTranscript(results.map((result) => result[0].transcript.trim()).join(" "))
    })
    recognition.addEventListener("error", (event) => {
      if (active.current !== recognition) return
      active.current = null
      const code = (event as Event & { error: string }).error
      const blocked = code === "not-allowed" || code === "service-not-allowed"
      setErrorText(blocked ? "Consenti l’accesso al microfono nelle impostazioni del sito." : "Controlla il microfono e riprova.")
      setStatus(blocked ? "blocked" : "error")
    })
    recognition.addEventListener("end", () => {
      if (active.current !== recognition) return
      active.current = null
      if (finalText) {
        onText(finalText)
        setStatus("idle")
      } else {
        setErrorText("Non ho riconosciuto parole. Riprova.")
        setStatus("error")
      }
    })

    try {
      recognition.start()
    } catch {
      active.current = null
      setErrorText("Impossibile avviare la dettatura.")
      setStatus("error")
    }
  }

  return (
    <VoiceInput
      className="nami-dictation"
      align="end"
      status={status}
      transcript={transcript}
      startedAt={startedAt}
      errorText={errorText}
      onStart={start}
      onStop={() => {
        if (!active.current) return
        setStatus("transcribing")
        active.current.stop()
      }}
      onCancel={() => {
        abort()
        setStatus("idle")
      }}
    />
  )
}
