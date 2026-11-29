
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
  const spokenAlerts = useRef(new Set())

  // Save reminders in browser storage
  useEffect(() => {
    localStorage.setItem('sahara-reminders', JSON.stringify(reminders))
  }, [reminders])

  // Speak a message
  function speak(text) {
    if (!('speechSynthesis' in window)) return

    window.speechSynthesis.cancel()

    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = language
    utterance.rate = 0.9

    window.speechSynthesis.speak(utterance)
  }

  // Normalize medicine names for matching
  function normalizeMedicine(value) {
    return value
      .toLowerCase()
      .replace(/बीपी/g, ' bp ')
      .replace(/विटामिन/g, ' vitamin ')
      .replace(/विटामिन बी/g, ' vitamin b ')
      .replace(/की दवाई|की दवा|दवाई|दवा|medicine|tablet/gi, ' ')
      .replace(/[.,!?।]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .split(' ')
      .filter(word =>
        word &&
        ![
          'maine', 'main', 'ne', 'ki', 'ka', 'ke',
          'dawai', 'dawa', 'kha', 'li', 'liya', 'le',
          'i', 'have', 'took', 'my', 'the',
          'मैंने', 'मैं', 'की', 'का', 'के',
          'खा', 'ली', 'लिया', 'ले'
        ].includes(word)
      )
  }

  // Mark a medicine as taken using its spoken name
  function markMedicineByVoice(text) {
    const spokenWords = normalizeMedicine(text)

    const pending = reminders.filter(item => !item.taken)

    const matches = pending.filter(item => {
      const medicineWords = normalizeMedicine(item.medicine)

      return (
        medicineWords.length > 0 &&
        medicineWords.every(word => spokenWords.includes(word))
      )
    })

    if (matches.length === 1) {
      const item = matches[0]

      setReminders(current =>
        current.map(reminder =>
          reminder.id === item.id
            ? { ...reminder, taken: true }
            : reminder
        )
      )

      setMessage(`Well done! ${item.medicine} marked as taken.`)
      speak(`Well done! Your ${item.medicine} has been marked as taken.`)

    } else if (matches.length > 1) {
      setMessage('I found more than one matching medicine. Please say its full name.')
      speak('Please say the full medicine name.')

    } else {
      setMessage('I could not identify that medicine. Please say its name again.')
      speak('I could not identify the medicine. Please say its name again.')
    }
  }

  // Start voice recognition
  function startListening() {
    if (!SpeechRecognition) {
      setMessage('Voice input is not supported in this browser. Please use the form below.')
      return
    }

    const recognition = new SpeechRecognition()

    recognition.lang = language
    recognition.continuous = false
    recognition.interimResults = false

    recognitionRef.current = recognition

    recognition.onstart = () => {
      setListening(true)
      setMessage('I am listening. Please speak now.')
    }

    recognition.onresult = (event) => {
      const text = event.results[0][0].transcript.trim()
      const lower = text.toLowerCase()

      setTranscript(text)
      setMessage(`I heard: "${text}". Please check the details below.`)

      // Detect medicine completion phrases
      const completionIntent =
        /kha li|kha liya|le li|le liya|taken|i have taken|i took|खा ली|खा लिया|ले ली|ले लिया/i.test(text)

      if (completionIntent) {
        markMedicineByVoice(text)
        return
      }

      // Extract reminder time
      const timeMatch = lower.match(
        /(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?/
      )

      if (timeMatch) {
        let hour = Number(timeMatch[1])
        const minute = Number(timeMatch[2] || 0)

        if (timeMatch[3] === 'pm' && hour < 12) hour += 12
        if (timeMatch[3] === 'am' && hour === 12) hour = 0

        if (hour <= 23 && minute <= 59) {
          setTime(
            `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
          )
        }
      }

      // Extract medicine name from reminder request
      const cleaned = text
        .replace(/मुझे|रोज|हर दिन|सुबह|शाम|याद दिलाना|याद दिला देना/gi, ' ')
        .replace(/बीपी/gi, 'BP')
        .replace(/विटामिन बी/gi, 'Vitamin B')
        .replace(/विटामिन/gi, 'Vitamin')
        .replace(/की दवाई|की दवा|दवाई|दवा/gi, ' ')
        .replace(/\d{1,2}(?:[:.]\d{2})?\s*(am|pm)?/gi, ' ')
        .replace(/remind me|reminder|medicine|dawai|dawa|daily|every day|yaad dilana|yaad dila dena|at/gi, ' ')
        .replace(/\s+/g, ' ')
        .trim()

      if (cleaned.length > 1) {
        setMedicine(cleaned)
        speak('Please check the medicine name and time, then confirm your reminder.')
      } else {
        setMessage('Please tell me the medicine name and reminder time.')
        speak('Please tell me the medicine name and reminder time.')
      }
    }

    recognition.onerror = () => {
      setMessage('Sorry, I could not understand. Please try again or type the details.')
    }

    recognition.onend = () => {
      setListening(false)
    }

    recognition.start()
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

    setMessage(`Your reminder for ${medicine} at ${time} has been saved.`)

    speak(`Your reminder for ${medicine} at ${time} has been saved.`)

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

    setMessage(`Well done! ${item.medicine} has been marked as taken.`)
    speak('Well done. I have marked your medicine as taken.')
  }

  // Delete a reminder
  function deleteReminder(id) {
    setReminders(current =>
      current.filter(item => item.id !== id)
    )
  }

  // Check reminders while the app is open
  useEffect(() => {
    const checkReminders = () => {
      const now = new Date()

      const currentTime =
        `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`

      const today = new Date().toLocaleDateString('en-CA')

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
