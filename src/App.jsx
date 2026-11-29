
import { useEffect, useRef, useState } from 'react'
import './App.css'

const SpeechRecognition =
  window.SpeechRecognition || window.webkitSpeechRecognition

function App() {
  const [medicine, setMedicine] = useState('')
  const [time, setTime] = useState('08:00')
  const [language, setLanguage] = useState('hi-IN')
  const [listening, setListening] = useState(false)
  const [message, setMessage] = useState(
    'Namaste! Main Sahara hoon. Aaj main aapki kya madad kar sakta hoon?'
  )
  const [transcript, setTranscript] = useState('')

  const [reminders, setReminders] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('sahara-reminders') || '[]')
    } catch {
      return []
    }
  })

  const recognitionRef = useRef(null)
  const listeningRef = useRef(false)
  const speakingRef = useRef(false)
  const handledResultRef = useRef(false)
  const pendingTranscriptRef = useRef('')
  const spokenAlerts = useRef(new Set())

  // Save reminders
  useEffect(() => {
    localStorage.setItem('sahara-reminders', JSON.stringify(reminders))
  }, [reminders])

  // Stop recognition safely
  function stopListening() {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop()
      } catch {
        // Recognition may already have stopped
      }
    }
  }

  // Speak without allowing the microphone to hear SAHARA
  function speak(text) {
    if (!('speechSynthesis' in window)) return

    stopListening()
    window.speechSynthesis.cancel()

    speakingRef.current = true

    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = language
    utterance.rate = 0.9
    utterance.volume = 1

    utterance.onend = () => {
      speakingRef.current = false
    }

    utterance.onerror = () => {
      speakingRef.current = false
    }

    window.speechSynthesis.speak(utterance)
  }

  // Normalize medicine names for matching
  function normalizeMedicine(value) {
    return value
      .toLowerCase()
      .replace(/विटामिन बी/g, ' vitamin b ')
      .replace(/बीपी/g, ' bp ')
      .replace(/विटामिन/g, ' vitamin ')
      .replace(
        /की दवाई|की दवा|दवाई|दवा|medicine|medicines|tablet|tablets/gi,
        ' '
      )
      .replace(/[.,!?।]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .split(' ')
      .filter(word =>
        word &&
        ![
          'maine', 'main', 'ne', 'ki', 'ka', 'ke',
          'dawai', 'dawa', 'kha', 'li', 'liya', 'le',
          'i', 'have', 'has', 'had', 'already', 'just',
          'taken', 'take', 'took', 'ate', 'eat', 'eaten',
          'my', 'the', 'a', 'an', 'to', 'me', 'it',
          'is', 'am', 'done', 'finished', 'today',
          'मैंने', 'मैं', 'की', 'का', 'के',
          'खा', 'ली', 'लिया', 'ले'
        ].includes(word)
      )
  }

  // Mark medicine as taken by voice
  function markMedicineByVoice(text) {
    const spokenWords = normalizeMedicine(text)
    const pending = reminders.filter(item => !item.taken)

    if (pending.length === 0) {
      setMessage('You have no pending medicines right now.')
      speak('You have no pending medicines right now.')
      return
    }

    const matches = pending.filter(item => {
      const medicineWords = normalizeMedicine(item.medicine)

      return (
        medicineWords.length > 0 &&
        medicineWords.every(word => spokenWords.includes(word))
      )
    })

    let selectedMedicine = null

    if (matches.length === 1) {
      selectedMedicine = matches[0]
    } else if (matches.length > 1) {
      setMessage(
        'I found multiple reminders. Please specify the medicine name.'
      )
      speak('I found multiple reminders. Please specify the medicine name.')
      return
    } else if (spokenWords.length === 0 && pending.length === 1) {
      selectedMedicine = pending[0]
    } else if (spokenWords.length === 0 && pending.length > 1) {
      setMessage('Which medicine did you take? Please say its name.')
      speak('Which medicine did you take? Please say its name.')
      return
    } else {
      setMessage('I could not identify the medicine. Please say its name again.')
      speak('I could not identify the medicine. Please say its name again.')
      return
    }

    setReminders(current =>
      current.map(item =>
        item.id === selectedMedicine.id
          ? { ...item, taken: true }
          : item
      )
    )

    setMessage(
      `Well done! ${selectedMedicine.medicine} marked as taken.`
    )

    speak(
      `Well done! Your ${selectedMedicine.medicine} has been marked as taken.`
    )
  }

  // Detect medicine completion phrases
  function isCompletionCommand(text) {
    return (
      /\b(?:i\s+)?(?:(?:have|has)\s+)?(?:(?:already|just)\s+)?(?:ate|eaten|had|took|taken)\b/i.test(text) ||
      /\b(?:i\s+)?(?:already\s+)?(?:finished|completed)\s+(?:my\s+)?(?:medicine|medicines|tablet|tablets|dose)\b/i.test(text) ||
      /\b(?:medicine|medicines|tablet|tablets|dose)\s+(?:is\s+)?taken\b/i.test(text) ||
      /\b(?:i\s+)?(?:have\s+)?taken\s+(?:it|them)\b/i.test(text) ||
      /kha li|kha liya|le li|le liya|dawai le li|dawa kha li|खा ली|खा लिया|ले ली|ले लिया/i.test(text)
    )
  }

  // Convert spoken number words into numbers
  function spokenNumber(value) {
    const numbers = {
      one: 1,
      two: 2,
      three: 3,
      four: 4,
      five: 5,
      six: 6,
      seven: 7,
      eight: 8,
      nine: 9,
      ten: 10,
      eleven: 11,
      twelve: 12
    }

    return numbers[value.toLowerCase()]
  }

  // Extract reminder time
  function extractTime(text) {
    const normalized = text
      .toLowerCase()
      .replace(/\ba\.?\s*m\.?\b/g, 'am')
      .replace(/\bp\.?\s*m\.?\b/g, 'pm')

    let match = normalized.match(
      /\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/i
    )

    let hour
    let minute = 0
    let period = ''

    if (match) {
      hour = Number(match[1])
      minute = Number(match[2] || 0)
      period = (match[3] || '').toLowerCase()
    } else {
      match = normalized.match(
        /\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)(?:\s+(\d{1,2})\s+minutes?)?(?:\s+(am|pm))?(?:\s+o'?clock)?\b/i
      )

      if (!match) return null

      hour = spokenNumber(match[1])
      minute = Number(match[2] || 0)
      period = (match[3] || '').toLowerCase()
    }

    if (hour < 1 || hour > 23 || minute > 59) return null

    if (period === 'pm' && hour < 12) hour += 12
    if (period === 'am' && hour === 12) hour = 0

    return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
  }

  // Extract medicine name from voice input
  


function extractMedicineName(text) {
  const original = text.toLowerCase().trim();

  // Recognize Vitamin B and common speech recognition variations
  const vitaminBPatterns = [
    /\bvitamin\s*b\b/i,
    /\bvitamin\s*bee\b/i,
    /\bwill\s*be\b/i,
    /\btime\s*will\s*be\b/i,
    /\bme\s*down\b/i,
    /\bvit\s*b\b/i
  ];

  if (vitaminBPatterns.some(pattern => pattern.test(original))) {
    return 'Vitamin B';
  }

  // Recognize BP
  if (/\bbp\b/i.test(original) || /\bb\s*p\b/i.test(original)) {
    return 'BP';
  }

  let cleaned = original
    .replace(/\b\d{1,2}(?::\d{2})?\s*(?:am|pm)?\b/gi, ' ')
    .replace(/\b(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\s*(?:am|pm)?\s*(?:o'?clock)?\b/gi, ' ')
    .replace(/\b(remind|reminder|me|to|take|took|taken|ate|eaten|had|already|have|has|my|medicine|medicines|tablet|tablets|at|please|set|daily|every|day|want|give|a|an|the|o'clock|name|time|add|confirm|your|i|am|is)\b/gi, ' ')
    .replace(/[.,!?।]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return cleaned;
}




  // Process voice only after microphone has stopped
  
function processVoiceCommand(text) {
  if (!text) return

  setTranscript(text)
  setMessage(`I heard: "${text}". Please check the details below.`)

  if (isCompletionCommand(text)) {
    markMedicineByVoice(text)
    return
  }

  const extractedTime = extractTime(text)
  const cleaned = extractMedicineName(text)

  if (cleaned.length > 1) {
    setMedicine(cleaned)
  }

  if (extractedTime) {
    setTime(extractedTime)
  }

  if (cleaned.length > 1 && extractedTime) {
    setMessage(
      `I heard: "${text}". Please check the medicine name and time below.`
    )
    speak(
      'Please check the medicine name and time, then confirm your reminder.'
    )
  } else if (cleaned.length > 1) {
    setMessage(
      `I identified ${cleaned}. Please select the reminder time below.`
    )
    speak(
      `I identified ${cleaned}. Please tell me the reminder time.`
    )
  } else {
    setMessage(
      'I could not identify the medicine name. Please say it again.'
    )
    speak(
      'I could not identify the medicine name. Please say it again.'
    )
  }
}


  // Start voice recognition
  function startListening() {
    if (!SpeechRecognition) {
      setMessage(
        'Voice input is not supported in this browser. Please use the form below.'
      )
      return
    }

    if (listeningRef.current || speakingRef.current) return

    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }

    const recognition = new SpeechRecognition()

    recognition.lang = language
    recognition.continuous = false
    recognition.interimResults = false
    recognition.maxAlternatives = 1

    recognitionRef.current = recognition
    listeningRef.current = true
    handledResultRef.current = false
    pendingTranscriptRef.current = ''

    recognition.onstart = () => {
      setListening(true)
      setMessage(
        language === 'hi-IN'
          ? 'Main sun raha hoon. Kripya boliye.'
          : 'I am listening. Please speak now.'
      )
    }

    recognition.onresult = event => {
      if (handledResultRef.current) return

      const result = event.results[event.resultIndex]

      if (result && result.isFinal) {
        const text = result[0].transcript.trim()

        if (text) {
          handledResultRef.current = true
          pendingTranscriptRef.current = text
        }
      }

      // Stop the microphone before any response is spoken
      stopListening()
    }

    recognition.onerror = () => {
      pendingTranscriptRef.current = ''

      setMessage(
        'Sorry, I could not understand. Please try again or type the details.'
      )

      listeningRef.current = false
      setListening(false)
      recognitionRef.current = null
    }

    recognition.onend = () => {
      listeningRef.current = false
      setListening(false)
      recognitionRef.current = null

      const text = pendingTranscriptRef.current
      pendingTranscriptRef.current = ''

      if (text) {
        processVoiceCommand(text)
      }
    }

    try {
      recognition.start()
    } catch {
      listeningRef.current = false
      setListening(false)
      recognitionRef.current = null
      setMessage('Could not start voice recognition. Please try again.')
    }
  }

  // Add a new medicine reminder
  function addReminder(event) {
    event.preventDefault()

    if (!medicine.trim() || !time) {
      setMessage('Please enter the medicine name and reminder time.')
      return
    }

    const newReminder = {
      id: Date.now(),
      medicine: medicine.trim(),
      time,
      taken: false
    }

    setReminders(current =>
      [...current, newReminder].sort((a, b) =>
        a.time.localeCompare(b.time)
      )
    )

    setMessage(
      `Your reminder for ${medicine} at ${time} has been saved.`
    )

    speak(
      `Your reminder for ${medicine} at ${time} has been saved.`
    )

    setMedicine('')
    setTranscript('')
  }

  // Mark medicine as taken manually
  function markTaken(id) {
    const item = reminders.find(reminder => reminder.id === id)

    if (!item) return

    setReminders(current =>
      current.map(reminder =>
        reminder.id === id
          ? { ...reminder, taken: true }
          : reminder
      )
    )

    setMessage(
      `Well done! ${item.medicine} has been marked as taken.`
    )

    speak('Well done. I have marked your medicine as taken.')
  }

  // Delete a reminder
  function deleteReminder(id) {
    setReminders(current =>
      current.filter(item => item.id !== id)
    )
  }

  // Check reminders while app is open
  useEffect(() => {
    const checkReminders = () => {
      const now = new Date()

      const currentTime =
        `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`

      const today = now.toLocaleDateString('en-CA')

      reminders.forEach(item => {
        const alertKey = `${today}-${item.id}`

        if (
          item.time === currentTime &&
          !item.taken &&
          !spokenAlerts.current.has(alertKey)
        ) {
          spokenAlerts.current.add(alertKey)

          const alertText =
            `It is time to take your ${item.medicine} medicine.`

          setMessage(alertText)
          speak(alertText)

          if (
            'Notification' in window &&
            Notification.permission === 'granted'
          ) {
            new Notification('SAHARA medicine reminder', {
              body: alertText
            })
          }
        }
      })
    }

    const timer = setInterval(checkReminders, 15000)

    return () => clearInterval(timer)
  }, [reminders, language])

  // Enable browser notifications
  function requestNotifications() {
    if (!('Notification' in window)) {
      setMessage('Browser notifications are not supported here.')
      return
    }

    Notification.requestPermission().then(permission => {
      setMessage(
        permission === 'granted'
          ? 'Notifications enabled.'
          : 'Notifications were not enabled. SAHARA can still speak reminders while the app is open.'
      )
    })
  }

  // Clean up voice features when component closes
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort()
        } catch {
          // Already stopped
        }
      }

      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  return (
    <main className="app-shell">

      <header className="topbar">
        <div className="brand">
          <div className="brand-icon">✿</div>

          <div>
            <h1>SAHARA</h1>
            <p>Your caring voice companion</p>
          </div>
        </div>

        <select
          aria-label="Choose language"
          value={language}
          onChange={event => setLanguage(event.target.value)}
        >
          <option value="hi-IN">हिन्दी</option>
          <option value="en-IN">English</option>
        </select>
      </header>

      <section className="welcome">
        <span className="eyebrow">
          YOUR DAILY WELLNESS COMPANION
        </span>

        <h2>Namaste! <span>🙏</span></h2>

        <p>
          I'm here to help you remember your medicines. Just speak to me.
        </p>

        <button
          className={`mic-button ${listening ? 'listening' : ''}`}
          onClick={startListening}
          aria-label="Start speaking"
          disabled={listening}
        >
          <span className="mic-symbol">🎙</span>
          <span>{listening ? 'Listening...' : 'Tap to speak'}</span>
        </button>

        <p className="voice-hint">
          {language === 'hi-IN'
            ? 'उदाहरण: मुझे सुबह 8 बजे BP की दवाई याद दिलाना'
            : 'Try: Remind me to take my BP medicine at 8 AM'}
        </p>

        <div className="assistant-message">
          <span>SAHARA</span>
          <p>{message}</p>
        </div>

        {transcript && (
          <p className="transcript">
            You said: “{transcript}”
          </p>
        )}
      </section>

      <section className="content-grid">

        <form
          className="panel reminder-form"
          onSubmit={addReminder}
        >
          <div className="panel-heading">
            <div>
              <span className="eyebrow">NEW REMINDER</span>
              <h3>Add a medicine</h3>
            </div>

            <span className="panel-icon">＋</span>
          </div>

          <label htmlFor="medicine">Medicine name</label>

          <input
            id="medicine"
            value={medicine}
            onChange={event => setMedicine(event.target.value)}
            placeholder="e.g. BP medicine"
            required
          />

          <label htmlFor="time">Reminder time</label>

          <input
            id="time"
            type="time"
            value={time}
            onChange={event => setTime(event.target.value)}
            required
          />

          <button className="primary-button" type="submit">
            Confirm reminder
          </button>

          <button
            className="secondary-button"
            type="button"
            onClick={requestNotifications}
          >
            Enable browser notifications
          </button>

          <p className="small-note">
            Please check the medicine name and time before saving.
          </p>
        </form>

        <section className="panel schedule">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">YOUR MEDICINES</span>
              <h3>Today's reminders</h3>
            </div>

            <span className="count">{reminders.length}</span>
          </div>

          {reminders.length === 0 ? (
            <div className="empty-state">
              <span>🌷</span>
              <p>No reminders yet.</p>
              <small>Add one by speaking or using the form.</small>
            </div>
          ) : (
            <div className="reminder-list">
              {reminders.map(item => (
                <article
                  className="reminder-item"
                  key={item.id}
                >
                  <div className="medicine-icon">💊</div>

                  <div className="medicine-details">
                    <strong>{item.medicine}</strong>
                    <span>{item.time}</span>

                    <small
                      className={
                        item.taken
                          ? 'taken-label'
                          : 'pending-label'
                      }
                    >
                      {item.taken ? '✓ Taken' : '○ Pending'}
                    </small>
                  </div>

                  {!item.taken && (
                    <button
                      className="taken-button"
                      type="button"
                      onClick={() => markTaken(item.id)}
                    >
                      Taken
                    </button>
                  )}

                  <button
                    className="delete-button"
                    type="button"
                    onClick={() => deleteReminder(item.id)}
                    aria-label={`Delete ${item.medicine} reminder`}
                  >
                    ×
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>
      </section>

      <footer>
        <p>
          Made with care 💜 SAHARA is a reminder companion, not a medical advice service.
        </p>
      </footer>

    </main>
  )
}

export default App
