# MyPet — Pet Health Portal

A React frontend application that connects **pet owners** and **veterinarians**, providing a centralised platform for managing pet health records, appointments, lost/found pet declarations, and more. The application was developed in collaboration with [Adamantia Malioti-Thermou](https://github.com/dendrouj) and [Semeli Mouti](https://github.com/SemeliMouti) as part of the 2025 winter semester Human-Computer Interaction class at DIT, NKUA .

The app is backed by **json-server**, a lightweight mock REST API that handles all data persistence and works seamlessly for the scope of this project.

> Featured in the department's showcase as one of the best projects of the semester in the Human-Computer Interaction class — [watch the video presentation](https://www.youtube.com/watch?v=fWED3oYIYhc&t=1s)

---

## Features

### For Pet Owners
- Register, log in, and manage your profile
- Add and maintain a **digital health booklet** for each pet (vaccinations, treatments, records)
- Browse and **select a vet**, then book appointments directly
- View, manage, and track your **upcoming and past appointments**
- **Declare a lost pet** or report a found pet
- Receive **in-app notifications** for appointment updates
- Leave **reviews** for vets after completed appointments
- Export health booklet as PDF

### For Veterinarians
- Register and manage your vet profile (specialties, availability)
- Set and update your **availability schedule**
- View all scheduled appointments in a unified calendar view
- Access a **pet's health booklet** during a consultation
- Receive and manage appointment requests
- View your **reviews** from pet owners

### General / Guests
- Browse the vets and owners directories
- View **lost pets** board and submit found pet reports
- Contact page
- Search across the site via the navbar

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, React Router v7 |
| UI | Custom CSS, React Icons |
| Backend / DB | json-server (REST mock API) |
| PDF Export | html2pdf.js |
| Testing | React Testing Library, Jest |

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v16 or later recommended)
- npm (comes with Node.js)

### Installation

```bash
git clone https://github.com/pavloskaragiorgos/pet-health-portal.git
cd pet-health-portal
npm install
```

### Running the App

The app requires **two terminals** running simultaneously:

**Terminal 1 — Start the mock API (port 3001):**
```bash
npx json-server --watch db.json --port 3001
```

**Terminal 2 — Start the React dev server (port 3000):**
```bash
npm start
```

Then open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Test Credentials

Use the following accounts to explore each role:

| Role | Email | Password |
|---|---|---|
| Veterinarian | mm@email.com | m123456 |
| Pet Owner | sm@email.com | sm1234 |

---

## Project Structure

```
pet-health-portal/
├── public/               # Static assets
├── src/
│   ├── components/       # Reusable UI components (Navbar, Modals, Cards, etc.)
│   ├── pages/            # Route-level page components
│   ├── App.js            # Root component with all routes
│   ├── utils.js          # Shared utility functions
│   └── index.js          # Entry point
├── db.json               # json-server database (all persisted data)
└── package.json
```

### Key Pages

| Route | Description |
|---|---|
| `/` | Home |
| `/login` | Login modal |
| `/register` | Owner registration |
| `/vets` | Browse veterinarians |
| `/owners` | Browse pet owners |
| `/health-booklet` | Owner's pet health booklet |
| `/health-booklet-vet` | Vet view of a pet's health booklet |
| `/pet-record` | Add/edit a pet record |
| `/select-vet` | Browse and select a vet |
| `/book-appointment/:vetId` | Book an appointment with a specific vet |
| `/owner-appointments` | Owner's appointment management |
| `/vet-appointments` | Vet's appointment management |
| `/vets-appointments-gathered` | Vet's full schedule view |
| `/lost-pets` | Lost pets board |
| `/lost-pets/:petId` | Report a found pet |
| `/pet-declarations` | Owner's lost/found declarations |
| `/notifications` | In-app notifications |
| `/reviews/:vetId` | Vet reviews |
| `/my-profile` | View profile |
| `/edit-profile` | Edit owner profile |
| `/edit-vet-profile` | Edit vet profile |

---

## Known Limitations

- **Search** works for public pages (Vets, Owners, Contact, Lost Pets) when not logged in. Role-specific pages (e.g. Health Booklet) are only searchable when logged in with the appropriate role.
- **Reviews** are only available for confirmed appointments whose date has already passed. To test the review flow, use a pre-existing past appointment in the database or manually set an appointment's date to a past date in `db.json`.
- Wait for automatic redirections to complete before navigating away, as interrupting them may cause unexpected behaviour.

---

## License

[MIT](LICENSE)
