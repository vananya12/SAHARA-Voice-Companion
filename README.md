# SAHARA – Voice Companion for Elderly People

**A voice-first medicine reminder companion designed to help elderly people manage their daily medication independently.**

## About the Project

SAHARA is a voice-enabled medicine reminder application designed especially for elderly users who may find it difficult to interact with traditional mobile applications.

Many elderly people forget medication timings, struggle with small text and complicated interfaces, or need assistance managing their daily medicines. SAHARA aims to make this process simpler through natural voice interaction.

Instead of navigating multiple screens or typing information, users can simply speak to SAHARA to add medicine reminders and update their medication status.

## Problem We Are Solving

Medication management can become challenging for elderly people, particularly those who:

- Frequently forget medicine timings.
- Have difficulty typing or navigating smartphone applications.
- Are uncomfortable with complicated digital interfaces.
- Prefer speaking in their own language rather than typing.

SAHARA addresses these challenges through a simple, accessible, voice-first experience.

## Key Features

- **Voice-based medicine reminders:** Users can speak to add medicine names and reminder times.
- **Multilingual interaction:** Supports English and Hindi voice input.
- **Medicine tracking:** Users can view their added medicines and their reminder details.
- **Mark as Taken:** Users can manually mark medicines as taken.
- **Voice-based completion:** Users can speak to indicate that they have taken a particular medicine.
- **Reminder storage:** Medicine information is stored locally in the browser using localStorage.
- **Simple interface:** Designed to make medication management easier for elderly users.

## How It Works

1. The user opens the SAHARA application.
2. The user interacts using the voice input option.
3. The user speaks a medicine name and its reminder time.
4. SAHARA processes the voice input and adds the medicine to the reminder list.
5. The user can view their medicines and mark them as taken.
6. Users can also use voice input to update the status of a specific medicine.

## Technology Stack

| Technology | Purpose |
|---|---|
| React.js | Frontend application |
| Vite | Development and build tool |
| JavaScript | Application logic |
| CSS | User interface and styling |
| Web Speech API | Browser-based speech recognition |
| localStorage | Local storage of medicine reminders |
| Git and GitHub | Version control and project hosting |
| Vercel | Planned/optional application deployment |

## Running the Project Locally

### Prerequisites

- Node.js and npm installed.
- Git installed.

### Installation

Clone the repository:

```bash
git clone https://github.com/vananya12/SAHARA-Voice-Companion.git
```

Move into the project directory:

```bash
cd SAHARA-Voice-Companion
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open the local URL displayed in the terminal, usually:

```text
http://localhost:5173
```

### Production Build

To create a production build:

```bash
npm run build
```

## Design Philosophy

SAHARA follows a voice-first design approach:

- Reduce dependency on typing.
- Keep interactions simple and understandable.
- Support natural communication in Hindi and English.
- Make everyday medication management more accessible.
- Encourage independence among elderly users.

## Current Project Scope

SAHARA is currently a working prototype demonstrating voice-based medicine entry and medicine status management.

The current prototype stores reminder information in the browser. It does not yet provide a medical diagnosis, prescription service, or guaranteed background notifications.

## Future Improvements

- Scheduled notifications and more reliable reminder alerts.
- Additional Indian language support.
- Caregiver integration so family members can assist with medication management.
- Cloud-based synchronisation across devices.
- Improved speech recognition in noisy environments.
- Accessibility improvements for users with hearing or speech difficulties.

## Project Information

**Project Name:** SAHARA – Voice Companion  
**Category:** Voice-first Accessibility / Assistive Technology  
**Target Users:** Elderly people and individuals who need assistance managing daily medicines.

**GitHub Repository:** https://github.com/vananya12/SAHARA-Voice-Companion

---

*SAHARA – Making everyday medication management simpler through voice.*