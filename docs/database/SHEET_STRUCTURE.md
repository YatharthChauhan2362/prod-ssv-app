# Google Sheets Structure Documentation

This document describes the complete structure of all Google Sheets used in the SSV Learning application.

---

## 1. SSV Students Sheet
**Sheet ID**: `1bCmdRK8KjrRgG7ZoEU-A9Bvh8B_SCCqi9QOqkckGW1Q`  
**Main Sheet Name**: `Sheet1`

### Column Structure:
| Column | Name | Description | Required | Example |
|--------|------|-------------|----------|---------|
| A | Student ID | Unique identifier (e.g., SSV001) | Yes | `SSV001` |
| B | Password | User password | Yes | `password123` |
| C | Name | Full name of the student | Yes | `John Doe` |
| D | Email | Email address | Yes | `john@example.com` |
| E | Phone | Phone number | Yes | `1234567890` |
| F | Role | User role: `user` or `admin` | Yes | `user` or `admin` |
| G | HasFreeAccess | `TRUE` if user registered with code, `FALSE` otherwise | No (defaults to FALSE) | `TRUE` or `FALSE` |
| H | State | Indian state name | Yes (for new registrations) | `Gujarat` |
| I | District | District name | Yes (for new registrations) | `Ahmedabad` |
| J | FreeAccessExpiry | ISO timestamp of when user's free access expires | No | `2024-12-31T23:59:59.000Z` |
| **K** | **Standard** | **Student's standard/grade (8, 9, 10, 11, 12)** | **Yes (for new registrations)** | **`10`** |

**Note**: 
- Column J (FreeAccessExpiry) is automatically set when a user registers with a registration code.
- Column K (Standard) stores the student's class/grade and is used to filter courses and PDFs.

---

### Registration Codes Sheet
**Sheet Name**: `RegistrationCodes` (within the same spreadsheet)

| Column | Name | Description | Example |
|--------|------|-------------|---------|
| A | Code | 8-character registration code | `ABC12345` |
| B | Expiry | ISO timestamp of when the code itself expires | `2024-12-31T23:59:59.000Z` |
| C | Created By | Admin ID who created the code | `admin001` |
| D | Used | `TRUE`/`FALSE` (codes are reusable until expiry) | `FALSE` |
| E | Used By | Student ID who used the code (optional, for tracking) | `SSV001` |
| F | Created At | ISO timestamp of when the code was created (for sorting) | `2024-01-15T10:30:00.000Z` |
| G | Expiry Type | Type of code expiry: `date` or `duration` | `date` or `duration` |
| H | Code Expiry Hours | Hours for code expiry (if expiry type is duration) | `24` |
| I | Code Expiry Minutes | Minutes for code expiry (if expiry type is duration) | `30` |
| J | Free Access Expiry Date | ISO timestamp of the date until which users get free access | `2024-12-31T23:59:59.000Z` |
| **K** | **Standard** | **Standard/grade for which this code is valid (8, 9, 10, 11, 12)** | **`10`** |

**Important Notes**:
- **Code Expiry (Column B)**: When the code itself expires and can no longer be used for registration
- **Free Access Expiry Date (Column J)**: The date until which ALL users who register with this code will have free access
- **Standard (Column K)**: The standard/grade for which this registration code is intended
- If a user registers with a code, their `FreeAccessExpiry` (Column J in Sheet1) is set to the value from the code's `Free Access Expiry Date`
- After the free access expiry date, users automatically lose free access and need to pay for courses

---

### Standard Sub-Sheets
**Sheet Names**: `Standard 8`, `Standard 9`, `Standard 10`, `Standard 11`, `Standard 12` (auto-created)

These sheets are automatically created when students register. They contain a copy of students filtered by their standard.

**Column Structure**: Same as main Sheet1 (Columns A-K)

---

### VideoProgress Sub-Sheet
**Sheet Name**: `VideoProgress` (within the same spreadsheet)

Tracks user video watching progress.

| Column | Name | Description | Example |
|--------|------|-------------|---------|
| A | Student ID | Student identifier | `SSV001` |
| B | Video ID | Unique video identifier | `Physics-Chapter1-THEORY GM` |
| C | Video Name | Name of the video (shown in player) | `Introduction to Motion` |
| D | Subject | Subject name | `Physics`, `Chemistry`, `Mathematics` |
| E | Watched Duration | Duration watched in seconds | `300` |
| F | Total Duration | Total video duration in seconds | `600` |
| G | Last Watched | ISO timestamp of last watch | `2024-01-15T10:30:00.000Z` |
| H | Completed | `TRUE` if video completed, `FALSE` otherwise | `TRUE` or `FALSE` |
| I | Timestamp | ISO timestamp of record creation/update | `2024-01-15T10:30:00.000Z` |

---

### Downloads Sub-Sheet
**Sheet Name**: `Downloads` (within the same spreadsheet)

Tracks user download history.

| Column | Name | Description | Example |
|--------|------|-------------|---------|
| A | Student ID | Student identifier | `SSV001` |
| B | File ID | Unique file identifier | `pdf_12345` |
| C | File Name | Name of the downloaded file | `Wave Theory Notes.pdf` |
| D | File Type | Type of file: `pdf` or `video` | `pdf` or `video` |
| E | File URL | Google Drive URL of the file | `https://drive.google.com/...` |
| F | Downloaded At | ISO timestamp of download | `2024-01-15T10:30:00.000Z` |
| G | File Size | File size in bytes | `1048576` |
| H | Timestamp | ISO timestamp of record creation/update | `2024-01-15T10:30:00.000Z` |

---

## 2. Payment Sheet
**Sheet ID**: `1ab6mfK2RpuUB1QpfZb8IRffo4Xt2wyZu5yaygd9bg-E`  
**Sheet Name**: `Sheet1`

### Column Structure:
| Column | Name | Description | Example |
|--------|------|-------------|---------|
| A | Payment ID | Internal payment identifier | `PAY_1234567890_SSV001` |
| B | Student ID | Student who made the payment | `SSV001` |
| C | Course ID | Course identifier | `Physics-Chapter1-THEORY GM` |
| D | Amount | Payment amount in INR | `500.00` |
| E | Status | Payment status | `pending`, `success`, `failed` |
| F | Created At | ISO timestamp | `2024-01-15T10:30:00.000Z` |
| G | Updated At | ISO timestamp | `2024-01-15T10:35:00.000Z` |
| H | Payment Method | Payment gateway | `razorpay` |
| I | Razorpay Order ID | Razorpay order identifier | `order_abc123` |
| J | Razorpay Payment ID | Razorpay payment identifier | `pay_xyz789` |

---

## 3. Physics Courses Sheet
**Sheet ID**: `1p1Vy-SXKVu8d10Bw6v_Tn1o6_NQivyNiuCLrnypiXus`  
**Main Sheet**: Contains multiple concept sheets

### Concept Sheets:
Each concept type has its own sheet with the following structure:

**Sheet Names**: `THEORY GM`, `PDF`, `NEET DPP`, `CONCEPT BOOSTER`, `GHSEB PYQ`, `GUJCET PYQ`, `NEET PYQs`

### Column Structure:
| Column | Name | Description | Example | Required |
|--------|------|-------------|---------|----------|
| A | Chapter Name | Name of the chapter (shown in course list) | `Motion in One Dimension` | Yes |
| B | Thumbnail URL | Google Drive URL for thumbnail | `https://drive.google.com/...` | Yes |
| C | Video URL | Google Drive URL for video | `https://drive.google.com/...` | Yes |
| D | Price | Course price in INR (0 for free courses) | `500.00` | Yes |
| **E** | **Standard** | **Standard/grade (8, 9, 10, 11, 12)** | **`10`** | **Yes** |
| **F** | **Video Name** | **Name shown when playing video** | **`Introduction to Motion`** | **Yes** |
| G | Created At | ISO timestamp | `2024-01-15T10:30:00.000Z` | Auto |
| H | Updated At | ISO timestamp | `2024-01-15T10:35:00.000Z` | Auto |

**Important Notes**:
- **Chapter Name (Column A)**: Displayed in the main course listing screen
- **Video Name (Column F)**: Displayed in the video player when watching
- **Standard (Column E)**: Used to filter courses visible to students based on their standard
- **Price (Column D)**: Set to `0` for free courses, or enter price in INR for paid courses

---

## 4. Chemistry Courses Sheet
**Sheet ID**: `1mOHh6Q3hUj-uNg8fhNLwAWG6y18Q1LUpwQd3-1PIwNY`  
**Same structure as Physics Courses Sheet**

### Concept Sheets:
- `THEORY GM`
- `PDF`
- `NEET DPP`
- `CONCEPT BOOSTER`
- `GHSEB PYQ`
- `GUJCET PYQ`
- `NEET PYQs`

### Column Structure:
Same as Physics Courses (Columns A-H, including **Standard in Column E** and **Video Name in Column F**)

---

## 5. Mathematics Courses Sheet
**Sheet ID**: `17T5iJljD3lhVsvsUNoubofy64l2p2myhto3CCoNgyWk`  
**Same structure as Physics Courses Sheet**

### Concept Sheets:
- `THEORY GM`
- `PDF`
- `NEET DPP`
- `CONCEPT BOOSTER`
- `GHSEB PYQ`
- `GUJCET PYQ`
- `NEET PYQs`

### Column Structure:
Same as Physics Courses (Columns A-H, including **Standard in Column E** and **Video Name in Column F**)

---

## 6. PDFs Sheet
**Sheet ID**: `1aQHLr9KunwRe2WNGCbMDcDiklhmBLbnpOcQXn4nJft4`  
**Main Sheet**: Contains subject-specific sheets

### Subject Sheets:
Each subject has its own sheet:
- `Physics`
- `Chemistry`
- `Mathematics`

### Column Structure:
| Column | Name | Description | Example |
|--------|------|-------------|---------|
| A | PDF Name | Name of the PDF file | `Wave Theory Notes` |
| B | PDF URL | Google Drive URL for PDF | `https://drive.google.com/...` |
| C | File Name | Original file name | `wave_theory.pdf` |
| **D** | **Standard** | **Standard/grade (8, 9, 10, 11, 12)** | **`10`** |
| E | Created At | ISO timestamp | `2024-01-15T10:30:00.000Z` |
| F | Updated At | ISO timestamp | `2024-01-15T10:35:00.000Z` |

**Note**: PDFs are always free. The Standard column (Column D) is used to filter PDFs visible to students based on their standard.

---

## Important Notes:

### Registration Code System:
1. **Code Expiry vs Free Access Expiry**:
   - **Code Expiry (Column B)**: When the code can no longer be used for registration
   - **Free Access Expiry Date (Column J)**: The date until which users who register with the code get free access
   - These are independent - a code can expire on one date, but give users free access until a different date

2. **Expiry Types**:
   - **Date Expiry**: Code expires on a specific date (stored in Column B)
   - **Duration Expiry**: Code expires after a certain duration from creation (stored in Columns H & I)

3. **Free Access Expiry**:
   - Always set as a **date** (Column J in RegistrationCodes sheet)
   - When a user registers with a code, their `FreeAccessExpiry` (Column J in Sheet1) is set to this date
   - Users automatically lose free access after this date and need to pay for courses

4. **Standard-Based Filtering**:
   - Registration codes can be assigned to specific standards (Column K)
   - Courses and PDFs are filtered by standard (Column E in course sheets, Column D in PDF sheets)
   - Students only see content matching their standard

5. **Registration Code is Optional**: Users can create accounts without entering a registration code. If no code is entered, `HasFreeAccess` will be set to `FALSE`.

### Price Field: 
- **For courses**: Price is stored in **Column D** of each concept sheet (Physics, Chemistry, Mathematics)
  - Set to `0` for free courses
  - Enter price in INR (e.g., `500.00`) for paid courses
  - Admin can set price when uploading courses via Admin Dashboard
- **For PDFs**: No price field (PDFs are always free)

### Free Access Users: 
- Users with `HasFreeAccess = TRUE` AND `FreeAccessExpiry` (Column J) in the future can access all courses without payment
- The system automatically checks if `FreeAccessExpiry` has passed and revokes free access if expired

### Paid Courses: 
- Users without free access (or with expired free access) must pay for courses with price > 0

### Course ID Format: 
- Used for payment tracking - `{Subject}-{ChapterName}-{Concept}` (e.g., `Physics-Chapter1-THEORY GM`)

### Video Progress Tracking:
- Progress is automatically saved to the `VideoProgress` sub-sheet in the Students spreadsheet
- Tracks watched duration, completion status, and last watched timestamp
- Used for progress reports and resume watching functionality

### Download Tracking:
- Downloads are automatically saved to the `Downloads` sub-sheet in the Students spreadsheet
- Tracks file type, size, URL, and download timestamp
- Used for download history and management

---

## Setup Instructions:

### 1. SSV Students Sheet:
- Create main sheet `Sheet1` with headers in Row 1:
  ```
  Student ID | Password | Name | Email | Phone | Role | HasFreeAccess | State | District | FreeAccessExpiry | Standard
  ```
- Create `RegistrationCodes` sheet with headers in Row 1:
  ```
  Code | Expiry | Created By | Used | Used By | Created At | Expiry Type | Code Expiry Hours | Code Expiry Minutes | Free Access Expiry Date | Standard
  ```
- Standard sub-sheets (`Standard 8`, `Standard 9`, etc.) are auto-created when students register
- `VideoProgress` and `Downloads` sub-sheets are auto-created when first data is saved
- Add at least one admin user manually

### 2. Payment Sheet:
- Create sheet with headers in Row 1
- Headers will be auto-created on first payment

### 3. Course Sheets (Physics/Chemistry/Mathematics):
- Create separate sheets for each concept type
- Headers will be auto-created on first course upload:
  ```
  Chapter Name | Thumbnail URL | Video URL | Price | Standard | Video Name | Created At | Updated At
  ```

### 4. PDFs Sheet:
- Create separate sheets for each subject (Physics, Chemistry, Mathematics)
- Headers will be auto-created on first PDF upload:
  ```
  PDF Name | PDF URL | File Name | Standard | Created At | Updated At
  ```

---

## Example Data:

### SSV Students Sheet (Sheet1):
```
Student ID | Password | Name | Email | Phone | Role | HasFreeAccess | State | District | FreeAccessExpiry | Standard
SSV001 | password123 | John Doe | john@example.com | 1234567890 | user | TRUE | Gujarat | Ahmedabad | 2024-12-31T23:59:59.000Z | 10
admin001 | adminpass | Admin User | info@ssv.com | 9876543210 | admin | TRUE | Gujarat | Ahmedabad | | 12
```

### Registration Codes Sheet:
```
Code | Expiry | Created By | Used | Used By | Created At | Expiry Type | Code Expiry Hours | Code Expiry Minutes | Free Access Expiry Date | Standard
ABC12345 | 2024-12-31T23:59:59.000Z | admin001 | FALSE |  | 2024-01-15T10:30:00.000Z | date | 0 | 0 | 2024-12-31T23:59:59.000Z | 10
XYZ67890 | 2024-06-30T23:59:59.000Z | admin001 | TRUE | SSV001 | 2024-01-15T10:30:00.000Z | duration | 24 | 0 | 2024-12-31T23:59:59.000Z | 12
```

### Payment Sheet:
```
Payment ID | Student ID | Course ID | Amount | Status | Created At | Updated At | Payment Method | Razorpay Order ID | Razorpay Payment ID
PAY_1234567890_SSV001 | SSV001 | Physics-Chapter1-THEORY GM | 500.00 | success | 2024-01-15T10:30:00.000Z | 2024-01-15T10:35:00.000Z | razorpay | order_abc123 | pay_xyz789
```

### Physics Courses - THEORY GM Sheet:
```
Chapter Name | Thumbnail URL | Video URL | Price | Standard | Video Name | Created At | Updated At
Motion in One Dimension | https://drive.google.com/... | https://drive.google.com/... | 500.00 | 10 | Introduction to Motion | 2024-01-15T10:30:00.000Z | 2024-01-15T10:30:00.000Z
Kinematics | https://drive.google.com/... | https://drive.google.com/... | 0 | 10 | Kinematics Basics | 2024-01-15T10:30:00.000Z | 2024-01-15T10:30:00.000Z
```

**Price Column Notes**:
- `500.00` = Paid course (₹500)
- `0` = Free course (accessible to all users)
- Price is set by admin when uploading the course

### PDFs - Physics Sheet:
```
PDF Name | PDF URL | File Name | Standard | Created At | Updated At
Wave Theory Notes | https://drive.google.com/... | wave_theory.pdf | 10 | 2024-01-15T10:30:00.000Z | 2024-01-15T10:30:00.000Z
```

### VideoProgress Sheet:
```
Student ID | Video ID | Video Name | Subject | Watched Duration | Total Duration | Last Watched | Completed | Timestamp
SSV001 | Physics-Chapter1-THEORY GM | Introduction to Motion | Physics | 300 | 600 | 2024-01-15T10:30:00.000Z | FALSE | 2024-01-15T10:30:00.000Z
```

### Downloads Sheet:
```
Student ID | File ID | File Name | File Type | File URL | Downloaded At | File Size | Timestamp
SSV001 | pdf_12345 | Wave Theory Notes.pdf | pdf | https://drive.google.com/... | 2024-01-15T10:30:00.000Z | 1048576 | 2024-01-15T10:30:00.000Z
```

---

## Summary of Recent Changes:

### Added Columns:
1. **Sheet1 - Column K: Standard**
   - Stores the student's standard/grade (8, 9, 10, 11, 12)
   - Used to filter courses and PDFs visible to students
   - Required for new registrations

2. **RegistrationCodes - Column K: Standard**
   - Stores the standard for which the registration code is intended
   - Allows creating standard-specific registration codes

3. **Course Sheets - Column E: Standard**
   - Filters courses by student standard
   - Required when creating courses

4. **Course Sheets - Column F: Video Name**
   - Separate name displayed in video player
   - Different from Chapter Name (shown in course list)
   - Required when creating courses

5. **PDF Sheets - Column D: Standard**
   - Filters PDFs by student standard
   - Required when uploading PDFs

6. **VideoProgress Sub-Sheet**
   - New sub-sheet in Students spreadsheet
   - Tracks video watching progress automatically
   - Auto-created on first progress save

7. **Downloads Sub-Sheet**
   - New sub-sheet in Students spreadsheet
   - Tracks download history automatically
   - Auto-created on first download record

These changes allow:
- Standard-based content filtering
- Separate course names and video names
- Automatic progress tracking
- Automatic download tracking
- Better organization and analytics
