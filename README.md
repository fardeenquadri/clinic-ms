# Clinic Management System

A web-based clinic management system built with Firebase, featuring role-based access for doctors, reception staff, and patients.

## Features

- **User Authentication**: Secure login and signup with Firebase Authentication
- **Role-Based Access**: Different interfaces for doctors, reception staff, and patients
- **Firestore Database**: Cloud-based data storage and management
- **Responsive Design**: Modern, user-friendly interface with CSS styling
- **Real-time Updates**: Firebase integration for real-time data synchronization

## Project Structure

```
clinic-ms/
├── public/
│   ├── index.html          # Main landing page
│   ├── login.html          # User login page
│   ├── signup.html         # User registration page
│   ├── doctor.html         # Doctor dashboard
│   ├── reception.html      # Reception staff dashboard
│   ├── assets/
│   │   └── styles.css      # Global styling
│   └── js/
│       ├── auth.js         # Authentication logic
│       ├── firebase.js     # Firebase configuration
│       ├── doctor.js       # Doctor page functionality
│       ├── reception.js    # Reception page functionality
│       └── logger.js       # Logging utilities
├── firebase.json           # Firebase configuration
├── firestore.rules         # Firestore security rules
├── firestore.indexes.json  # Firestore index configuration
└── package.json            # Project dependencies
```

## Technologies Used

- **Frontend**: HTML5, CSS3, JavaScript
- **Backend**: Firebase/Firestore
- **Authentication**: Firebase Authentication
- **Database**: Firestore
- **Hosting**: Firebase Hosting

## Setup Instructions

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd clinic-ms
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure Firebase**
   - Update `public/js/firebase.js` with your Firebase project credentials
   - Ensure `firebase.json` contains your Firebase project settings

4. **Deploy to Firebase**
   ```bash
   firebase deploy
   ```

## Running Locally

Start a local development server:
```bash
firebase emulators:start
```

Then open your browser and navigate to the application.

## Usage

### For Patients
1. Sign up or log in
2. Access the main dashboard to view appointments and medical records

### For Doctors
1. Log in with doctor credentials
2. Access the doctor dashboard to manage patient appointments and records

### For Reception Staff
1. Log in with reception credentials
2. Access the reception dashboard to manage appointments and patient check-ins

## Security

- Review and customize Firestore security rules in `firestore.rules`
- Ensure proper authentication is configured in Firebase Console
- Keep Firebase credentials secure and never commit them to version control

## Contributing

Please follow the existing code structure and naming conventions when contributing.

## License

[Add your license here]
