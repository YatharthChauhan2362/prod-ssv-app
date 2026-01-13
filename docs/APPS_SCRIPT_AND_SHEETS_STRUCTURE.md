# Google Apps Script & Sheets Structure Documentation

## Overview
This document outlines the complete structure of all Google Apps Script files and Google Sheets required for the SSV Learning App, including the latest updates for course expiry dates, PDF pricing, and the Course → Chapter → Concept hierarchy.

---

## 1. Main Students Spreadsheet (`ssv_students.gs`)

**Spreadsheet ID:** `1bCmdRK8KjrRgG7ZoEU-A9Bvh8B_SCCqi9QOkckGW1Q`

### Sheet 1: Main Students Sheet (`Sheet1`)

**Columns:**
| Column | Field | Description |
|--------|-------|-------------|
| A | Student ID | Unique identifier (email/username) |
| B | Password | Hashed password |
| C | Name | Full name |
| D | Email | Email address |
| E | Phone | Phone number |
| F | Role | `user` or `admin` |
| G | HasFreeAccess | `TRUE`/`FALSE` - If registered with code |
| H | State | Indian state name |
| I | District | District name |
| J | Standard | Grade/class (e.g., "11", "12") |

### Sheet 2: RegistrationCodes

**Columns:**
| Column | Field | Description |
|--------|-------|-------------|
| A | Code | Registration code |
| B | Expiry | ISO timestamp |
| C | Created By | Admin user ID |
| D | Used | `TRUE`/`FALSE` |
| E | Used By | Student ID who used it |
| F | Created At | ISO timestamp |

### Sheet 3: Reviews (Auto-created)

**Columns:**
| Column | Field | Description |
|--------|-------|-------------|
| A | Review ID | Unique ID (format: `REV_{timestamp}_{studentId}`) |
| B | Student ID | Student identifier |
| C | Student Name | Student's name |
| D | Review Type | `course` or `testimonial` |
| E | Course ID | Course identifier (if course review) |
| F | Course Name | Course name (if course review) |
| G | Subject | Subject name (if course review) |
| H | Rating | 1-5 star rating |
| I | Review Text | Review content |
| J | Photo URL | Google Drive URL of student photo |
| K | Created At | ISO timestamp |

### Sheet 4: Payments (External Spreadsheet)

**Spreadsheet ID:** Stored in `PAYMENT_SHEET_ID` constant

**Columns:**
| Column | Field | Description |
|--------|-------|-------------|
| A | Payment ID | Unique payment identifier |
| B | Student ID | Student identifier |
| C | Course ID | Course identifier |
| D | Amount | Payment amount |
| E | Status | `success`, `completed`, `paid`, `pending`, `failed` |
| F | Created At | ISO timestamp |
| G | Updated At | ISO timestamp |
| H | Payment Method | Payment gateway used |
| I | Razorpay Order ID | Razorpay order identifier |
| J | Razorpay Payment ID | Razorpay payment identifier |

**Note:** Only payments with status `success`, `completed`, or `paid` are included in revenue calculations. Revenue is calculated as `amount * 0.98` (2% transaction fee deduction). Failed and pending payments are excluded from revenue calculations and admin purchase displays.

### Sheet 5: Downloads (Auto-created)

**Columns:**
| Column | Field | Description |
|--------|-------|-------------|
| A | Student ID | Student identifier |
| B | File Type | `video` or `pdf` |
| C | File Name | Name of downloaded file |
| D | File URL | Google Drive URL |
| E | Downloaded At | ISO timestamp |

### Sheet 6: Video Progress (Auto-created)

**Columns:**
| Column | Field | Description |
|--------|-------|-------------|
| A | Student ID | Student identifier |
| B | Video ID | Video identifier |
| C | Progress | Watch time in seconds |
| D | Total Duration | Total video duration in seconds |
| E | Last Watched | ISO timestamp |
| F | Completed | `TRUE`/`FALSE` |

---

## 2. Subject-Specific Course Spreadsheets

### Physics Courses (`physics_courses.gs`)

**Spreadsheet ID:** `1p1Vy-SXKVu8d10Bw6v_Tn1o6_NQivyNiuCLrnypiXus`  
**Drive Folder ID:** `1fX2z9HF297DgtnHedFMz6MzJ6cnjVB4g`

#### Sheet 1: Concept Sheets (Legacy Structure - Still Supported)

**Sheet Names:** `THEORY GM`, `PDF`, `NEET DPP`, `CONCEPT BOOSTER`, `GHSEB PYQ`, `GUJCET PYQ`, `NEET PYQs`

**Columns (NEW FORMAT with Expiry Date):**
| Column | Field | Description |
|--------|-------|-------------|
| A | Chapter Name | Course/chapter title |
| B | Thumbnail URL | Google Drive URL |
| C | Video URL | Google Drive URL |
| D | Price | Course price (0 for free) |
| E | Standard | Grade/class |
| F | Video Name | Video title |
| G | Expiry Date | ISO date string - **NEW** After this date, course requires payment even for code users |
| H | Created At | ISO timestamp |
| I | Updated At | ISO timestamp |

**Note:** The script supports backward compatibility. Old sheets without the "Expiry Date" column will still work.

#### Sheet 2: Chapters

**Columns (UPDATED with Course Name):**
| Column | Field | Description |
|--------|-------|-------------|
| A | Chapter Number | Numeric chapter number |
| B | Chapter Name | Chapter title |
| C | Standard | Grade/class |
| D | Course Name | **NEW** Course name for folder organization (auto-created Drive folders) |
| E | Created At | ISO timestamp |
| F | Updated At | ISO timestamp |

**Note:** The script supports backward compatibility. Old sheets without the "Course Name" column will still work, but folder organization will use the subject folder directly.

#### Sheet 3: Chapter X (Individual sheets for each chapter)

**Format:** `Chapter 1`, `Chapter 2`, `Chapter 3`, etc.

**Columns (NEW FORMAT with PDF Price):**
| Column | Field | Description |
|--------|-------|-------------|
| A | Concept Type | Concept type (THEORY GM, PDF, NEET DPP, etc.) |
| B | Video URL | Google Drive URL |
| C | PDF URL | Google Drive URL |
| D | Video Name | Name of video |
| E | PDF Name | Name of PDF |
| F | PDF Price | **NEW** Price for PDF (0 = free, >0 = paid) |
| G | Created At | ISO timestamp |
| H | Updated At | ISO timestamp |

**Concept Types:**
- THEORY GM
- PDF
- NEET DPP
- CONCEPT BOOSTER
- GHSEB PYQ
- GUJCET PYQ
- NEET PYQs

**Note:** The script supports backward compatibility. Old chapter sheets without the "PDF Price" column will default to 0 (free).

### Chemistry Courses (`chemistry_courses.gs`)

**Structure:** Same as Physics Courses  
**Spreadsheet ID:** `1mOHh6Q3hUj-uNg8fhNLwAWG6y18Q1LUpwQd3-1PIwNY`  
**Drive Folder ID:** `1-6BfBZOQKzGLKWzcbyqJyhyROXsU2hc6`

### Mathematics Courses (`mathematics_courses.gs`)

**Structure:** Same as Physics Courses  
**Spreadsheet ID:** `17T5iJljD3lhVsvsUNoubofy64l2p2myhto3CCoNgyWk`  
**Drive Folder ID:** `1MrS7axEPV3NY5N3dqAzAPFxsFCRtTGKc`

---

## 3. PDFs Spreadsheet (`pdfs.gs`)

**Spreadsheet ID:** `1aQHLr9KunwRe2WNGCbMDcDiklhmBLbnpOcQXn4nJft4`  
**Drive Folder ID:** `1y6_1XKBGsmKgKxjNixZ3y-jkwt6J8bVV`

### Structure: One sheet per subject (Physics, Chemistry, Mathematics)

**Columns:**
| Column | Field | Description |
|--------|-------|-------------|
| A | PDF Name | PDF title |
| B | PDF URL | Google Drive URL |
| C | File Name | Original file name |
| D | Standard | Grade/class |
| E | Is Free | `TRUE`/`FALSE` |
| F | Created At | ISO timestamp |
| G | Updated At | ISO timestamp |

**Note:** PDFs can now also be associated with courses/chapters/concepts through the course API. PDFs uploaded through the course API are stored in individual "Chapter X" sheets with pricing information.

---

## 4. Google Apps Script Actions Reference

### `ssv_students.gs` Actions

| Action | Function | Description |
|--------|----------|-------------|
| `login` | `handleLogin` | Authenticate user |
| `register` | `handleRegister` | Register new user |
| `validateCode` | `handleValidateCode` | Validate registration code |
| `generateCode` | `handleGenerateCode` | Generate registration code (admin) |
| `listCodes` | `handleListCodes` | List all registration codes (admin) |
| `deleteCode` | `handleDeleteCode` | Delete registration code (admin) |
| `getAnalytics` | `handleGetAnalytics` | Get admin analytics |
| `updateProfile` | `handleUpdateProfile` | Update user profile |
| `saveVideoProgress` | `handleSaveVideoProgress` | Save video watch progress |
| `saveDownloadRecord` | `handleSaveDownloadRecord` | Record file download |
| `getUserProgress` | `handleGetUserProgress` | Get user's video progress |
| `getUserDownloads` | `handleGetUserDownloads` | Get user's downloads |
| `forgotPassword` | `handleForgotPassword` | Request password reset |
| `resetPassword` | `handleResetPassword` | Reset password with token |
| `getAllUsers` | `handleGetAllUsers` | Get all users (admin) |
| `getAllPurchases` | `handleGetAllPurchases` | Get all purchases (admin) - **Only successful payments** |
| `submitReview` | `handleSubmitReview` | Submit course review or testimonial |
| `getReviews` | `handleGetReviews` | Get all reviews/testimonials |
| `deleteAccount` | `handleDeleteAccount` | Delete user account |

### Subject Course Scripts Actions (Physics, Chemistry, Mathematics)

| Action | Function | Description |
|--------|----------|-------------|
| `createCourse` | `handleCreateCourse` | Create new course (legacy - stores in concept sheets) |
| `updateCourse` | `handleUpdateCourse` | Update course metadata (includes expiry date) |
| `listCourses` | `handleListCourses` | List courses (filtered by standard, includes expiry date) |
| `deleteCourse` | `handleDeleteCourse` | Delete course |
| `listChapters` | `handleListChapters` | List chapters for a subject/standard |
| `createChapter` | `handleCreateChapter` | Create new chapter |
| `updateChapter` | `handleUpdateChapter` | Update chapter |
| `deleteChapter` | `handleDeleteChapter` | Delete chapter |
| `listVideos` | `handleListVideos` | List videos for a chapter/concept |
| `createVideo` | `handleCreateVideo` | Upload and create video |
| `updateVideo` | `handleUpdateVideo` | Update video |
| `deleteVideo` | `handleDeleteVideo` | Delete video |
| `listPDFs` | `handleListPDFs` | List PDFs for a chapter/concept (includes price) |
| `createPDF` | `handleCreatePDF` | Upload and create PDF (includes price: 0 = free, >0 = paid) |
| `updatePDF` | `handleUpdatePDF` | Update PDF (includes price) |
| `deletePDF` | `handleDeletePDF` | Delete PDF |

### PDFs Script Actions (`pdfs.gs`)

| Action | Function | Description |
|--------|----------|-------------|
| `uploadPDF` | `handleUploadPDF` | Upload PDF to subject folder |
| `updatePDF` | `handleUpdatePDF` | Update PDF details |
| `deletePDF` | `handleDeletePDF` | Delete PDF |
| `listPDFs` | `handleListPDFs` | List PDFs (filtered by standard) |

---

## 5. Setup Instructions

### Step 1: Create Main Students Spreadsheet

1. Create a new Google Spreadsheet
2. Name the first sheet `Sheet1`
3. Add headers in Row 1:
   - Student ID | Password | Name | Email | Phone | Role | HasFreeAccess | State | District | Standard
4. Create a new sheet named `RegistrationCodes`
5. Add headers in Row 1:
   - Code | Expiry | Created By | Used | Used By | Created At
6. The `Reviews` sheet will be auto-created when first review is submitted

### Step 2: Create Payments Spreadsheet

1. Create a new Google Spreadsheet
2. Add headers in Row 1:
   - Payment ID | Student ID | Course ID | Amount | Status | Created At | Updated At | Payment Method | Razorpay Order ID | Razorpay Payment ID
3. Note the Spreadsheet ID and update `PAYMENT_SHEET_ID` in `ssv_students.gs`

### Step 3: Create Subject Course Spreadsheets

For each subject (Physics, Chemistry, Mathematics):

1. Create a new Google Spreadsheet
2. **Option A: Legacy Structure (Concept Sheets)**
   - Create sheets for each concept type: `THEORY GM`, `PDF`, `NEET DPP`, `CONCEPT BOOSTER`, `GHSEB PYQ`, `GUJCET PYQ`, `NEET PYQs`
   - Add headers in Row 1 for each concept sheet:
     - Chapter Name | Thumbnail URL | Video URL | Price | Standard | Video Name | Expiry Date | Created At | Updated At
   - **Note:** Old sheets without "Expiry Date" column will still work (backward compatible)

3. **Option B: New Structure (Chapters)**
   - Create a sheet named `Chapters` with headers:
     - Chapter Number | Chapter Name | Standard | Course Name | Created At | Updated At
   - **Note:** Course Name is used for organizing files in Google Drive (Subject > Course > Chapter > Videos/PDFs)
   - Individual chapter sheets (`Chapter 1`, `Chapter 2`, etc.) will be created automatically when chapters are added
   - Chapter sheet headers (auto-created):
     - Concept Type | Video URL | PDF URL | Video Name | PDF Name | PDF Price | Created At | Updated At
   - **Note:** Old chapter sheets without "PDF Price" column will default to 0 (free)

### Step 4: Create PDFs Spreadsheet

1. Create a new Google Spreadsheet
2. Create three sheets: `Physics`, `Chemistry`, `Mathematics`
3. Add headers in Row 1 for each sheet:
   - PDF Name | PDF URL | File Name | Standard | Is Free | Created At | Updated At

### Step 5: Set Up Google Drive Folders

1. Create a main folder for each subject (Physics, Chemistry, Mathematics)
2. Make folders publicly accessible: Right-click → Share → "Anyone with the link" → Viewer
3. Note the Folder IDs and update constants in respective scripts
4. Create a `Reviews` folder in the main students spreadsheet's parent folder (auto-created by script)

### Step 6: Deploy Apps Scripts

1. Open each Google Apps Script file in the Apps Script editor
2. Update all constants (Spreadsheet IDs, Folder IDs, etc.)
3. Save the project
4. Deploy as Web App:
   - Click "Deploy" → "New deployment"
   - Type: Web app
   - Execute as: Me
   - Who has access: Anyone
   - Copy the Web App URL
5. Update environment variables in the app:
   - `EXPO_PUBLIC_SSV_STUDENTS_API_URL` - Main students API URL
   - `EXPO_PUBLIC_PHYSICS_COURSES_API_URL` - Physics courses API URL
   - `EXPO_PUBLIC_CHEMISTRY_COURSES_API_URL` - Chemistry courses API URL
   - `EXPO_PUBLIC_MATHEMATICS_COURSES_API_URL` - Mathematics courses API URL
   - `EXPO_PUBLIC_PDFS_API_URL` - PDFs API URL

---

## 6. Important Notes

### Revenue Calculation
- Only payments with status `success`, `completed`, or `paid` are included
- Revenue is calculated as: `netAmount = amount * 0.98` (2% transaction fee deduction)
- Failed and pending payments are excluded from revenue calculations and admin purchase displays

### Review System
- Reviews are stored in the `Reviews` sheet in the main students spreadsheet
- Photos are uploaded to a `Reviews` folder in Google Drive
- Two types: `course` (course-specific) and `testimonial` (general)

### Course Structure
- **Hierarchy:** **Courses** → **Chapters** → **Concepts** → **Videos/PDFs**
- Each subject has its own spreadsheet
- **Legacy Structure:** Courses stored in concept sheets (THEORY GM, PDF, etc.)
- **New Structure:** 
  - Chapters stored in `Chapters` sheet
  - Individual chapter content stored in `Chapter X` sheets
  - Each chapter sheet contains videos and PDFs organized by concept type

### Course Expiry Date
- **NEW FEATURE:** Courses can have an expiry date
- After the expiry date, the course requires payment even for code users (`hasFreeAccess`)
- Expiry date is stored in ISO date string format
- Only future dates can be set during course creation
- Expiry date is stored in Column G of concept sheets (legacy) or can be set per course

### PDF Pricing
- **NEW FEATURE:** PDFs can be free or paid
- Price is stored as a number: `0` = free, `>0` = paid
- Free PDFs are accessible to all users (code and non-code) in Free Resources and PDF/Notes section
- Paid PDFs are free for code users (`hasFreeAccess`), but require payment for non-code users
- PDF price is stored in Column F of chapter sheets (new structure)
- Backward compatibility: Old sheets without price column default to 0 (free)

### File Permissions
- All uploaded files (videos, PDFs, photos) must be publicly accessible
- Scripts automatically set sharing permissions, but manual folder sharing is recommended

### Backward Compatibility
- All scripts support backward compatibility:
  - Old concept sheets without "Expiry Date" column will still work
  - Old chapter sheets without "PDF Price" column will default to 0 (free)
  - The scripts check for column existence and handle both old and new formats

---

## 7. Testing

After setup, test the following:

1. **Authentication:** Login, registration, code validation
2. **Courses:** 
   - Create course with expiry date
   - Verify expiry date validation (only future dates)
   - Test course access after expiry
3. **Chapters:** Create chapter, add videos/PDFs
4. **PDFs:** 
   - Upload free PDF (price = 0)
   - Upload paid PDF (price > 0)
   - Verify access control based on price and user type
5. **Reviews:** Submit course review and testimonial
6. **Payments:** Verify revenue calculation (only successful payments, 2% deduction)
7. **Analytics:** Check admin dashboard for correct revenue display

---

## 8. Troubleshooting

### Common Issues

1. **"Sheet not found" errors:**
   - Ensure sheet names match exactly (case-sensitive)
   - Check that sheets exist in the spreadsheet

2. **"Permission denied" errors:**
   - Ensure Google Drive folders are shared publicly
   - Check Apps Script deployment permissions

3. **Revenue not showing:**
   - Verify payment status is `success`, `completed`, or `paid`
   - Check that `PAYMENT_SHEET_ID` is correct in `ssv_students.gs`
   - Ensure failed/pending payments are excluded

4. **Reviews not appearing:**
   - Check that `Reviews` sheet exists (auto-created on first submission)
   - Verify photo upload folder permissions

5. **Course expiry not working:**
   - Verify expiry date is in ISO format
   - Check that expiry date column exists in concept sheets (Column G)
   - Ensure date comparison logic is correct

6. **PDF pricing not working:**
   - Verify PDF price column exists in chapter sheets (Column F)
   - Check that price is stored as a number (0 for free, >0 for paid)
   - Ensure backward compatibility: old sheets default to 0 (free)

---

## 9. Column Reference Summary

### Concept Sheets (Legacy Structure)
- **Column A:** Chapter Name
- **Column B:** Thumbnail URL
- **Column C:** Video URL
- **Column D:** Price
- **Column E:** Standard
- **Column F:** Video Name
- **Column G:** Expiry Date (NEW)
- **Column H:** Created At
- **Column I:** Updated At

### Chapters Sheet
- **Column A:** Chapter Number
- **Column B:** Chapter Name
- **Column C:** Standard
- **Column D:** Course Name (NEW - for Drive folder organization)
- **Column E:** Created At
- **Column F:** Updated At

### Chapter X Sheets (New Structure)
- **Column A:** Concept Type
- **Column B:** Video URL
- **Column C:** PDF URL
- **Column D:** Video Name
- **Column E:** PDF Name
- **Column F:** PDF Price (NEW: 0 = free, >0 = paid)
- **Column G:** Created At
- **Column H:** Updated At

### PDFs Sheet (Subject Sheets)
- **Column A:** PDF Name
- **Column B:** PDF URL
- **Column C:** File Name
- **Column D:** Standard
- **Column E:** Is Free
- **Column F:** Created At
- **Column G:** Updated At

---

**Last Updated:** Based on latest implementation including:
- Course expiry dates
- PDF pricing (free/paid)
- Course → Chapter → Concept hierarchy
- **Auto-organized Google Drive folder structure** (Subject > Course > Chapter > Videos/PDFs)
- Course Name column in Chapters sheet for folder organization
- Backward compatibility support
- Revenue calculation with 2% deduction
- Review system (text-only, student name auto-filled from profile)
