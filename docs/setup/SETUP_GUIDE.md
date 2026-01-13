# SSV Students Authentication Setup Guide

## Overview

This system now supports:
1. **Admin login** with `info@ssv.com` through the SSV students login screen
2. **Registration code generation** - Admin can generate codes with expiry times
3. **Student registration** - Students need a valid code to create an account
4. **Automatic student ID generation** - New students get auto-generated IDs

## Step 1: Add Admin User to Google Sheet

1. Open the SSV Students Google Sheet:
   https://docs.google.com/spreadsheets/d/1bCmdRK8KjrRgG7ZoEU-A9Bvh8B_SCCqi9QOqkckGW1Q/edit

2. Add a new row with the following information:
   - **Column A (Student ID)**: `info@ssv.com` (or any ID you prefer)
   - **Column B (Password)**: Your desired admin password
   - **Column C (Name)**: `SSV Admin` (or your name)
   - **Column D (Email)**: `info@ssv.com`
   - **Column E (Phone)**: Your phone number (optional)
   - **Column F (Role)**: `admin`

**Example Row:**
```
info@ssv.com | YourPassword123 | SSV Admin | info@ssv.com | +919876543210 | admin
```

## Step 2: Create RegistrationCodes Sheet

1. In the same Google Sheet, create a new sheet tab named **"RegistrationCodes"**
2. Add the following headers in row 1:
   - **Column A**: Code
   - **Column B**: Expiry
   - **Column C**: Created By
   - **Column D**: Used
   - **Column E**: Used By

The AppScript will automatically create this sheet if it doesn't exist, but it's better to create it manually.

## Step 3: Update AppScript

1. Open the Google Sheet
2. Go to **Extensions** → **Apps Script**
3. Replace the entire code with the updated `ssv_students.gs` from the `appscript` folder
4. Save the project
5. If you already deployed it, create a **new deployment**:
   - Click **Deploy** → **Manage deployments**
   - Click the edit icon (pencil) on your existing deployment
   - Click **New version**
   - Click **Deploy**
   - Copy the new Web App URL if it changed

## Step 4: Test Admin Login

1. Open your React Native app
2. Go to the SSV Student Login screen
3. Enter:
   - **Student ID/Email**: `info@ssv.com`
   - **Password**: Your admin password
4. You should be logged in as admin and see the admin dashboard

## Step 5: Generate Registration Codes

1. After logging in as admin, go to the Admin Dashboard
2. Scroll to the **"Registration Codes"** section
3. Enter your admin password
4. Set the expiry time (in hours, e.g., 24 for 1 day)
5. Click **"Generate New Code"**
6. Copy the generated code and share it with students

## Step 6: Student Registration Flow

1. Students go to the signup screen
2. They enter the **8-character registration code** you provided
3. The code is validated automatically
4. If valid, they can complete the registration form
5. After registration, they get an auto-generated Student ID (e.g., `ssv001`, `ssv002`)
6. They can then login with their Student ID and password

## Features

### Registration Code System
- **Unique codes**: Each code is 8 characters (alphanumeric, no confusing characters)
- **Expiry time**: Admin sets how long the code is valid (1-720 hours)
- **One-time use**: Each code can only be used once
- **Tracking**: See which codes were used and by whom

### Admin Features
- Login with email (`info@ssv.com`) or Student ID
- Generate registration codes with custom expiry
- View all generated codes and their status
- Access admin dashboard with all admin features

### Student Features
- Register with a valid registration code
- Auto-generated Student ID
- Login with Student ID and password
- Access courses and all features after registration

## API Endpoints

The AppScript now supports these actions via POST requests:

### Login
```json
{
  "action": "login",
  "studentId": "info@ssv.com",
  "password": "yourpassword"
}
```

### Generate Code (Admin only)
```json
{
  "action": "generateCode",
  "adminId": "info@ssv.com",
  "password": "yourpassword",
  "expiryHours": 24
}
```

### Validate Code
```json
{
  "action": "validateCode",
  "code": "ABC12345"
}
```

### Register Student
```json
{
  "action": "register",
  "code": "ABC12345",
  "name": "Student Name",
  "email": "student@example.com",
  "phone": "+919876543210",
  "password": "SecurePassword123"
}
```

### List Codes (Admin only)
```json
{
  "action": "listCodes",
  "adminId": "info@ssv.com",
  "password": "yourpassword"
}
```

## Troubleshooting

### "Admin authentication required" error
- Make sure you're logged in as admin (role = "admin" in the sheet)
- Verify your password is correct
- Check that the email/Student ID matches exactly in the sheet

### "Invalid registration code" error
- Code may have expired (check expiry time)
- Code may have already been used
- Code format must be exactly 8 characters

### "Email or phone number already registered"
- A student with that email or phone already exists
- Use a different email/phone or contact admin

### Sheet not found errors
- Make sure the sheet name is "Sheet1" (or update SHEET_NAME constant)
- Make sure "RegistrationCodes" sheet exists (or let AppScript create it)

## Security Notes

- Admin passwords are stored in plain text in Google Sheets
- Consider using a strong password for admin account
- Registration codes expire automatically
- Each code can only be used once
- Students cannot register without a valid code

## Next Steps

1. Add the admin user to your Google Sheet
2. Test admin login
3. Generate your first registration code
4. Test student registration with the code
5. Start onboarding students with registration codes!
