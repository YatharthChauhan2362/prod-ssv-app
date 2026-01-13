# SSV Learning App - Development Documentation

## 📋 Project Overview

SSV Learning is a React Native (Expo) mobile application for educational content delivery, built with:
- **Frontend**: React Native (Expo)
- **Backend**: Google Apps Script
- **Database**: Google Sheets
- **Storage**: Google Drive
- **Payments**: Razorpay

---

## 🏗️ Project Structure

```
ssv_mac/
├── app/                    # Expo Router app directory
├── appscript/              # Google Apps Script files
│   ├── ssv_students.gs     # Main authentication & user management
│   ├── physics_courses.gs   # Physics course management
│   ├── chemistry_courses.gs # Chemistry course management
│   ├── mathematics_courses.gs # Mathematics course management
│   ├── pdfs.gs             # PDF management
│   └── payments.gs         # Payment processing
├── assets/                 # Images and static assets
├── docs/                   # Documentation
│   ├── appscript/          # Apps Script documentation
│   ├── database/           # Database structure docs
│   ├── setup/              # Setup guides
│   ├── USER_GUIDE.md       # User guide
│   └── DEVELOPMENT.md      # This file
├── src/
│   ├── components/         # Reusable components
│   ├── screens/            # Screen components
│   │   ├── admin/          # Admin screens
│   │   └── ...             # User screens
│   ├── services/           # API services
│   └── utils/              # Utility functions
└── package.json            # Dependencies
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js 16+ and npm
- Expo CLI
- Google account for Sheets/Drive
- Razorpay account (for payments)

### Installation
```bash
npm install
```

### Environment Variables
Create a `.env` file:
```
EXPO_PUBLIC_SSV_STUDENTS_API_URL=https://script.google.com/...
EXPO_PUBLIC_PHYSICS_API_URL=https://script.google.com/...
EXPO_PUBLIC_CHEMISTRY_API_URL=https://script.google.com/...
EXPO_PUBLIC_MATHEMATICS_API_URL=https://script.google.com/...
EXPO_PUBLIC_PDFS_API_URL=https://script.google.com/...
EXPO_PUBLIC_PAYMENTS_API_URL=https://script.google.com/...
```

### Running the App
```bash
# Development
npm start

# iOS
npm run ios

# Android
npm run android
```

---

## 📱 Key Features

### User Features
- Authentication (Login/Signup)
- Course browsing and video playback
- PDF viewing and downloading
- Progress tracking
- Purchase management
- Notifications
- Profile management

### Admin Features
- Dashboard with analytics
- Course management (CRUD)
- PDF management (CRUD)
- Registration code generation
- User management
- Security settings

---

## 🔧 Technical Details

### State Management
- React Hooks (useState, useEffect)
- AsyncStorage for local persistence
- Context API (if needed)

### Navigation
- React Navigation
- Stack Navigator for auth flow
- Tab Navigator for main app
- Drawer Navigator for admin

### API Integration
- Google Apps Script Web Apps
- RESTful API calls
- JSON request/response format

### Data Storage
- **Local**: AsyncStorage
  - User session
  - Video progress
  - Notifications
  - Profile images
- **Remote**: Google Sheets
  - User data
  - Courses
  - PDFs
  - Payments
  - Progress tracking

---

## 📚 Key Components

### Screens
- `HomeScreen`: Main dashboard
- `CourseScreen`: Course browsing
- `VideoPlayerScreen`: Video playback
- `NotesScreen`: PDF browsing
- `ProfileScreen`: User profile
- `AdminHomeScreen`: Admin dashboard

### Services
- `courseService.ts`: Course fetching
- `paymentService.ts`: Payment processing
- `userDataService.ts`: User data sync
- `notificationService.ts`: Notification management

---

## 🔐 Authentication Flow

1. User enters credentials
2. API call to `ssv_students.gs`
3. Backend validates and returns user data
4. Store session in AsyncStorage
5. Navigate to main app

### Registration Flow
1. User fills signup form
2. Validates registration code (if provided)
3. Creates account via API
4. OTP verification
5. Auto-login on success

---

## 💳 Payment Integration

### Razorpay Flow
1. User selects paid course
2. Create order via `payments.gs`
3. Initialize Razorpay checkout
4. Process payment
5. Update purchase status
6. Grant course access

---

## 📊 Database Schema

See [database/SHEET_STRUCTURE.md](./database/SHEET_STRUCTURE.md) for complete schema.

### Key Sheets
- **SSV Students**: User accounts, registration codes
- **Physics/Chemistry/Mathematics**: Course data
- **PDFs**: PDF metadata
- **Payments**: Transaction records

---

## 🧪 Testing

### Manual Testing Checklist
- [ ] User registration
- [ ] Login/logout
- [ ] Course browsing
- [ ] Video playback
- [ ] PDF viewing
- [ ] Payment flow
- [ ] Admin functions
- [ ] Notifications
- [ ] Profile updates

---

## 🐛 Debugging

### Common Issues

**API Errors**
- Check Google Apps Script deployments
- Verify API URLs in .env
- Check sheet permissions

**Video Playback Issues**
- Verify Google Drive file permissions
- Check video URL format
- Test network connectivity

**Authentication Issues**
- Clear AsyncStorage
- Check backend user data
- Verify password hashing

---

## 📦 Building for Production

### Android
```bash
eas build --platform android
```

### iOS
```bash
eas build --platform ios
```

---

## 🔄 Deployment

### Google Apps Script
1. Update script files
2. Deploy as web app
3. Update API URLs in .env
4. Test endpoints

### App Updates
1. Build new version
2. Submit to stores
3. Update version in app.json

---

## 📝 Code Style

### Naming Conventions
- Components: PascalCase (`HomeScreen.tsx`)
- Functions: camelCase (`handleLogin`)
- Constants: UPPER_SNAKE_CASE (`PRIMARY_BLUE`)
- Files: Match component name

### File Organization
- One component per file
- Group related files in folders
- Keep services separate from UI

---

## 🔗 Resources

- [React Native Docs](https://reactnative.dev/)
- [Expo Docs](https://docs.expo.dev/)
- [Google Apps Script](https://developers.google.com/apps-script)
- [React Navigation](https://reactnavigation.org/)

---

## 📞 Support

For development questions:
- Check documentation in `/docs`
- Review code comments
- Contact development team

---

**Last Updated**: January 2024
