# Google Apps Script Authentication Setup

This folder contains Google Apps Script files for authenticating students using Google Sheets.

## Files

- `ssv_students.gs` - Authentication script for SSV students (includes registration code management)
- `non_ssv_students.gs` - Authentication script for non-SSV students
- `admin.gs` - Authentication script for admin users
- `physics_courses.gs` - Physics course management script (upload videos/thumbnails to Drive, store in Sheets)
- `chemistry_courses.gs` - Chemistry course management script (upload videos/thumbnails to Drive, store in Sheets)
- `mathematics_courses.gs` - Mathematics course management script (upload videos/thumbnails to Drive, store in Sheets)
- `pdfs.gs` - PDF management script (upload PDFs to Drive, store in Sheets)

## Setup Instructions

### For SSV Students Sheet

1. **Open the Google Sheet**
   - Go to: https://docs.google.com/spreadsheets/d/1bCmdRK8KjrRgG7ZoEU-A9Bvh8B_SCCqi9QOqkckGW1Q/edit

2. **Open Apps Script Editor**
   - Click on `Extensions` → `Apps Script`
   - This will open the Apps Script editor in a new tab

3. **Copy the Code**
   - Open `ssv_students.gs` from this folder
   - Copy all the code
   - Paste it into the Apps Script editor (replace any existing code)
   - Save the project (File → Save or Ctrl+S / Cmd+S)

4. **Deploy as Web App**
   - Click on `Deploy` → `New deployment`
   - Click the gear icon (⚙️) next to "Select type"
   - Choose `Web app`
   - Configure:
     - **Description**: "SSV Students Authentication API"
     - **Execute as**: `Me`
     - **Who has access**: `Anyone` (or `Anyone with Google account` for more security)
   - Click `Deploy`
   - **Copy the Web App URL** - you'll need this for your React Native app

5. **Authorize the Script**
   - When prompted, click `Authorize access`
   - Choose your Google account
   - Click `Advanced` → `Go to [Project Name] (unsafe)` if you see a warning
   - Click `Allow` to grant permissions

### For Non-SSV Students Sheet

1. **Open the Google Sheet**
   - Go to: https://docs.google.com/spreadsheets/d/1HOKouYrhptQUjpK36q7DzWc2byNQIBgLcgncH5srtKg/edit

2. **Follow the same steps** as above, but use `non_ssv_students.gs` instead

### For Admin Sheet

1. **Open the Google Sheet**
   - Go to: https://docs.google.com/spreadsheets/d/1d-b14yF8LrPRZKEdv6gLszDCqoYXMAasLmsloV2Iymc/edit

2. **Follow the same steps** as above, but use `admin.gs` instead
   - Use "Admin Authentication API" as the description when deploying

## Expected Sheet Structure

All sheets should have the following columns (with headers in row 1):

| Column A | Column B | Column C | Column D | Column E | Column F |
|----------|----------|----------|----------|----------|----------|
| Student ID / Admin ID | Password | Name | Email | Phone | Role |

**Example for Student Sheets:**
```
Student ID | Password | Name          | Email              | Phone         | Role
-----------|----------|---------------|--------------------|---------------|------
ssv001     | Test1234 | John Doe      | john@example.com   | +919876543210 | user
ssv002     | Test1234 | Jane Smith    | jane@example.com    | +919876543211 | admin
```

**Example for Admin Sheet:**
```
Admin ID   | Password | Name          | Email              | Phone         | Role
-----------|----------|---------------|--------------------|---------------|------
admin001   | Admin123 | Admin User    | admin@example.com  | +919876543210 | admin
admin002   | Admin456 | Super Admin   | super@example.com  | +919876543211 | admin
```

**Note:** For the admin sheet, the role will always be set to "admin" regardless of what's in column F.

## API Usage

### Authentication Endpoint

**POST** to your Web App URL

**Request Body (for students):**
```json
{
  "studentId": "ssv001",
  "password": "Test1234"
}
```

**Request Body (for admin):**
```json
{
  "adminId": "admin001",
  "password": "Admin123"
}
```

**Note:** Admin endpoint also accepts `studentId` or `username` for compatibility.

**Success Response:**
```json
{
  "success": true,
  "user": {
    "id": "ssv-ssv001-1234567890",
    "studentId": "ssv001",
    "name": "John Doe",
    "email": "john@example.com",
    "phone": "+919876543210",
    "role": "user",
    "loggedInAt": "2024-01-01T12:00:00.000Z"
  }
}
```

**Error Response:**
```json
{
  "success": false,
  "error": "Invalid Student ID or Password"
}
```

### Health Check

**GET** to your Web App URL

**Response:**
```json
{
  "success": true,
  "message": "SSV Students Authentication API is running",
  "timestamp": "2024-01-01T12:00:00.000Z"
}
```

## Testing

You can test the authentication function directly in the Apps Script editor:

1. Open the Apps Script editor
2. Select the `testAuthentication` function from the dropdown
3. Click the Run button (▶️)
4. Check the Execution log for results

## Security Notes

- The Web App URL should be kept secure
- Consider using `Anyone with Google account` access instead of `Anyone` for better security
- Passwords are stored in plain text in the sheets - consider hashing them if security is a concern
- The `getAllStudents` function is included for admin purposes but should be secured in production

## Troubleshooting

### "Sheet not found" error
- Make sure the sheet name matches (default is "Sheet1")
- Update the `SHEET_NAME` constant in the script if your sheet has a different name

### "Access denied" error
- Make sure you've authorized the script properly
- Check that the script has permission to access the spreadsheet

### "Invalid Student ID or Password"
- Verify the student ID and password exist in the sheet
- Check that there are no extra spaces in the sheet cells
- Ensure the sheet structure matches the expected format

## Integration with React Native

After deploying all scripts, you'll get Web App URLs for each script:
- SSV Students URL
- Non-SSV Students URL
- Admin URL
- Courses API URL
- PDFs API URL

Add these URLs to your `.env` file:
```
EXPO_PUBLIC_SSV_STUDENTS_API_URL=<your-ssv-url>
EXPO_PUBLIC_NON_SSV_STUDENTS_API_URL=<your-non-ssv-url>
EXPO_PUBLIC_ADMIN_API_URL=<your-admin-url>
EXPO_PUBLIC_PHYSICS_COURSES_API_URL=<your-physics-courses-url>
EXPO_PUBLIC_CHEMISTRY_COURSES_API_URL=<your-chemistry-courses-url>
EXPO_PUBLIC_MATHEMATICS_COURSES_API_URL=<your-mathematics-courses-url>
EXPO_PUBLIC_PDFS_API_URL=<your-pdfs-url>
```

Use these URLs in your React Native app to authenticate users and manage courses/PDFs.

## Courses Management Setup

Each subject has its own separate Google Apps Script for better organization and independent deployment.

### Physics Courses

1. **Open the Physics Google Sheet:**
   - https://docs.google.com/spreadsheets/d/1p1Vy-SXKVu8d10Bw6v_Tn1o6_NQivyNiuCLrnypiXus/edit

2. **In the sheet, create sub-sheets for each concept type:**
   - THEORY GM, PDF, NEET DPP, CONCEPT BOOSTER, GHSEB PYQ, GUJCET PYQ, NEET PYQs

3. **Set up Google Drive folder:**
   - Physics: https://drive.google.com/drive/folders/1fX2z9HF297DgtnHedFMz6MzJ6cnjVB4g
   - Make it publicly accessible (Anyone with the link → Viewer)

4. **Deploy `physics_courses.gs` as Web App** (follow same steps as authentication scripts)

### Chemistry Courses

1. **Open the Chemistry Google Sheet:**
   - https://docs.google.com/spreadsheets/d/1mOHh6Q3hUj-uNg8fhNLwAWG6y18Q1LUpwQd3-1PIwNY/edit

2. **In the sheet, create sub-sheets for each concept type:**
   - THEORY GM, PDF, NEET DPP, CONCEPT BOOSTER, GHSEB PYQ, GUJCET PYQ, NEET PYQs

3. **Set up Google Drive folder:**
   - Chemistry: https://drive.google.com/drive/folders/1-6BfBZOQKzGLKWzcbyqJyhyROXsU2hc6
   - Make it publicly accessible (Anyone with the link → Viewer)

4. **Deploy `chemistry_courses.gs` as Web App** (follow same steps as authentication scripts)

### Mathematics Courses

1. **Open the Mathematics Google Sheet:**
   - https://docs.google.com/spreadsheets/d/17T5iJljD3lhVsvsUNoubofy64l2p2myhto3CCoNgyWk/edit

2. **In the sheet, create sub-sheets for each concept type:**
   - THEORY GM, PDF, NEET DPP, CONCEPT BOOSTER, GHSEB PYQ, GUJCET PYQ, NEET PYQs

3. **Set up Google Drive folder:**
   - Mathematics: https://drive.google.com/drive/folders/1MrS7axEPV3NY5N3dqAzAPFxsFCRtTGKc
   - Make it publicly accessible (Anyone with the link → Viewer)

4. **Deploy `mathematics_courses.gs` as Web App** (follow same steps as authentication scripts)

## PDF Management Setup

1. **Open the PDF Google Sheet:**
   - https://docs.google.com/spreadsheets/d/1aQHLr9KunwRe2WNGCbMDcDiklhmBLbnpOcQXn4nJft4/edit

2. **Create sheets for each subject** (Physics, Chemistry, Mathematics) if they don't exist

3. **Set up Google Drive folder:**
   - Main PDFs folder: https://drive.google.com/drive/folders/1y6_1XKBGsmKgKxjNixZ3y-jkwt6J8bVV
   - Right-click folder → Share → Change to "Anyone with the link" → Viewer
   - The script will automatically create subject subfolders (Physics, Chemistry, Mathematics) within this folder

4. **Deploy `pdfs.gs` as Web App** (follow same steps as authentication scripts)

**Note:** PDFs will be organized as: Main PDFs Folder/Subject/PDF Files
