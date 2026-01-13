# Complete Google Sheets Structure with Tables

This document provides a comprehensive reference of all Google Sheets, their sub-sheets, and complete column structures in table format.

---

## 1. Main Students Spreadsheet

**Spreadsheet ID:** `1bCmdRK8KjrRgG7ZoEU-A9Bvh8B_SCCqi9QOkckGW1Q`  
**Script:** `ssv_students.gs`

### Sheet 1: Sheet1 (Main Students)

| Column | Field Name | Data Type | Required | Description | Example |
|--------|------------|-----------|----------|-------------|---------|
| A | Student ID | Text | Yes | Unique identifier (email/username) | `student@example.com` |
| B | Password | Text | Yes | Hashed password | `$2b$10$...` |
| C | Name | Text | Yes | Full name | `John Doe` |
| D | Email | Text | Yes | Email address | `john@example.com` |
| E | Phone | Text | No | Phone number | `+919876543210` |
| F | Role | Text | Yes | User role | `user` or `admin` |
| G | HasFreeAccess | Boolean | Yes | Free access status | `TRUE` or `FALSE` |
| H | State | Text | No | Indian state name | `Gujarat` |
| I | District | Text | No | District name | `Ahmedabad` |
| J | Standard | Text | No | Grade/class | `11` or `12` |

### Sheet 2: RegistrationCodes

| Column | Field Name | Data Type | Required | Description | Example |
|--------|------------|-----------|----------|-------------|---------|
| A | Code | Text | Yes | Registration code | `ABC123XYZ` |
| B | Expiry | Text | Yes | ISO timestamp | `2024-12-31T23:59:59.000Z` |
| C | Created By | Text | Yes | Admin user ID | `admin@example.com` |
| D | Used | Boolean | Yes | Usage status | `TRUE` or `FALSE` |
| E | Used By | Text | No | Student ID who used it | `student@example.com` |
| F | Created At | Text | Yes | ISO timestamp | `2024-01-15T10:30:00.000Z` |

### Sheet 3: Reviews (Auto-created)

| Column | Field Name | Data Type | Required | Description | Example |
|--------|------------|-----------|----------|-------------|---------|
| A | Review ID | Text | Yes | Unique ID | `REV_1705312200000_student123` |
| B | Student ID | Text | Yes | Student identifier | `student@example.com` |
| C | Student Name | Text | Yes | Student's name | `John Doe` |
| D | Review Type | Text | Yes | Review type | `course` or `testimonial` |
| E | Course ID | Text | No | Course identifier | `physics-chapter1` |
| F | Course Name | Text | No | Course name | `Physics 11` |
| G | Subject | Text | No | Subject name | `Physics` |
| H | Rating | Number | Yes | Star rating (1-5) | `5` |
| I | Review Text | Text | Yes | Review content | `Great course!` |
| J | Photo URL | Text | No | Google Drive URL | `https://drive.google.com/...` |
| K | Created At | Text | Yes | ISO timestamp | `2024-01-15T10:30:00.000Z` |

**Note:** Photo URL is optional. Reviews can be text-only.

### Sheet 4: Downloads (Auto-created)

| Column | Field Name | Data Type | Required | Description | Example |
|--------|------------|-----------|----------|-------------|---------|
| A | Student ID | Text | Yes | Student identifier | `student@example.com` |
| B | File Type | Text | Yes | File type | `video` or `pdf` |
| C | File Name | Text | Yes | Name of downloaded file | `Chapter1_Video.mp4` |
| D | File URL | Text | Yes | Google Drive URL | `https://drive.google.com/...` |
| E | Downloaded At | Text | Yes | ISO timestamp | `2024-01-15T10:30:00.000Z` |

### Sheet 5: Video Progress (Auto-created)

| Column | Field Name | Data Type | Required | Description | Example |
|--------|------------|-----------|----------|-------------|---------|
| A | Student ID | Text | Yes | Student identifier | `student@example.com` |
| B | Video ID | Text | Yes | Video identifier | `video-123` |
| C | Progress | Number | Yes | Watch time in seconds | `300` |
| D | Total Duration | Number | Yes | Total video duration in seconds | `600` |
| E | Last Watched | Text | Yes | ISO timestamp | `2024-01-15T10:30:00.000Z` |
| F | Completed | Boolean | Yes | Completion status | `TRUE` or `FALSE` |

---

## 2. Payments Spreadsheet (Separate)

**Spreadsheet ID:** `1ab6mfK2RpuUB1QpfZb8IRffo4Xt2wyZu5yaygd9bg-E`  
**Script:** `payments.gs`  
**Sheet Name:** `Sheet1`

| Column | Field Name | Data Type | Required | Description | Example |
|--------|------------|-----------|----------|-------------|---------|
| A | Payment ID | Text | Yes | Unique payment identifier | `PAY_1705312200000` |
| B | Student ID | Text | Yes | Student identifier | `student@example.com` |
| C | Course ID | Text | Yes | Course identifier | `physics-course1` |
| D | Amount | Number | Yes | Payment amount in INR | `500.00` |
| E | Status | Text | Yes | Payment status | `success`, `completed`, `paid`, `pending`, `failed` |
| F | Created At | Text | Yes | ISO timestamp | `2024-01-15T10:30:00.000Z` |
| G | Updated At | Text | Yes | ISO timestamp | `2024-01-15T10:35:00.000Z` |
| H | Payment Method | Text | Yes | Payment gateway | `razorpay` |
| I | Razorpay Order ID | Text | No | Razorpay order identifier | `order_abc123` |
| J | Razorpay Payment ID | Text | No | Razorpay payment identifier | `pay_xyz789` |

**Note:** Only payments with status `success`, `completed`, or `paid` are included in revenue calculations. Revenue = `amount * 0.98` (2% transaction fee deduction).

---

## 3. Physics Courses Spreadsheet

**Spreadsheet ID:** `1p1Vy-SXKVu8d10Bw6v_Tn1o6_NQivyNiuCLrnypiXus`  
**Script:** `physics_courses.gs`  
**Drive Folder ID:** `1fX2z9HF297DgtnHedFMz6MzJ6cnjVB4g`

### Sheet 1: Concept Sheets (Legacy Structure)

**Sheet Names:** `THEORY GM`, `PDF`, `NEET DPP`, `CONCEPT BOOSTER`, `GHSEB PYQ`, `GUJCET PYQ`, `NEET PYQs`

| Column | Field Name | Data Type | Required | Description | Example |
|--------|------------|-----------|----------|-------------|---------|
| A | Chapter Name | Text | Yes | Course/chapter title | `Motion in One Dimension` |
| B | Thumbnail URL | Text | Yes | Google Drive URL | `https://drive.google.com/...` |
| C | Video URL | Text | Yes | Google Drive URL | `https://drive.google.com/...` |
| D | Price | Number | Yes | Course price (0 for free) | `500.00` or `0` |
| E | Standard | Text | Yes | Grade/class | `11` or `12` |
| F | Video Name | Text | Yes | Video title | `Introduction to Motion` |
| G | Expiry Date | Text | No | ISO date string | `2024-12-31T23:59:59.000Z` |
| H | Created At | Text | Yes | ISO timestamp | `2024-01-15T10:30:00.000Z` |
| I | Updated At | Text | Yes | ISO timestamp | `2024-01-15T10:35:00.000Z` |

**Note:** Expiry Date (Column G) is optional. If not provided, course never expires.

### Sheet 2: Chapters

| Column | Field Name | Data Type | Required | Description | Example |
|--------|------------|-----------|----------|-------------|---------|
| A | Chapter Number | Number | Yes | Numeric chapter number | `1`, `2`, `3` |
| B | Chapter Name | Text | Yes | Chapter title | `Motion in One Dimension` |
| C | Standard | Text | Yes | Grade/class | `11` or `12` |
| D | Course Name | Text | No | Course name for folder organization | `Physics 11` |
| E | Created At | Text | Yes | ISO timestamp | `2024-01-15T10:30:00.000Z` |
| F | Updated At | Text | Yes | ISO timestamp | `2024-01-15T10:35:00.000Z` |

**Note:** Course Name (Column D) is used to organize files in Google Drive: `Subject > Course > Chapter > Videos/PDFs`

### Sheet 3: Chapter X (Individual sheets per chapter)

**Sheet Names:** `Chapter 1`, `Chapter 2`, `Chapter 3`, etc. (Auto-created)

| Column | Field Name | Data Type | Required | Description | Example |
|--------|------------|-----------|----------|-------------|---------|
| A | Concept Type | Text | Yes | Concept type | `THEORY GM`, `PDF`, `NEET DPP`, etc. |
| B | Video URL | Text | No | Google Drive URL | `https://drive.google.com/...` |
| C | PDF URL | Text | No | Google Drive URL | `https://drive.google.com/...` |
| D | Video Name | Text | No | Name of video | `Introduction Video` |
| E | PDF Name | Text | No | Name of PDF | `Chapter1_Notes.pdf` |
| F | PDF Price | Number | Yes | Price for PDF (0 = free, >0 = paid) | `0` or `50.00` |
| G | Created At | Text | Yes | ISO timestamp | `2024-01-15T10:30:00.000Z` |
| H | Updated At | Text | Yes | ISO timestamp | `2024-01-15T10:35:00.000Z` |

**Concept Types:**
- `THEORY GM`
- `PDF`
- `NEET DPP`
- `CONCEPT BOOSTER`
- `GHSEB PYQ`
- `GUJCET PYQ`
- `NEET PYQs`

**Note:** PDF Price (Column F) defaults to `0` (free) if column doesn't exist (backward compatibility).

---

## 4. Chemistry Courses Spreadsheet

**Spreadsheet ID:** `1mOHh6Q3hUj-uNg8fhNLwAWG6y18Q1LUpwQd3-1PIwNY`  
**Script:** `chemistry_courses.gs`  
**Drive Folder ID:** `1-6BfBZOQKzGLKWzcbyqJyhyROXsU2hc6`

**Structure:** Identical to Physics Courses Spreadsheet

### Sheet 1: Concept Sheets (Legacy)
- Same structure as Physics (Columns A-I)

### Sheet 2: Chapters
- Same structure as Physics (Columns A-F)

### Sheet 3: Chapter X Sheets
- Same structure as Physics (Columns A-H)

---

## 5. Mathematics Courses Spreadsheet

**Spreadsheet ID:** `17T5iJljD3lhVsvsUNoubofy64l2p2myhto3CCoNgyWk`  
**Script:** `mathematics_courses.gs`  
**Drive Folder ID:** `1MrS7axEPV3NY5N3dqAzAPFxsFCRtTGKc`

**Structure:** Identical to Physics Courses Spreadsheet

### Sheet 1: Concept Sheets (Legacy)
- Same structure as Physics (Columns A-I)

### Sheet 2: Chapters
- Same structure as Physics (Columns A-F)

### Sheet 3: Chapter X Sheets
- Same structure as Physics (Columns A-H)

---

## 6. PDFs Spreadsheet

**Spreadsheet ID:** `1aQHLr9KunwRe2WNGCbMDcDiklhmBLbnpOcQXn4nJft4`  
**Script:** `pdfs.gs`  
**Drive Folder ID:** `1y6_1XKBGsmKgKxjNixZ3y-jkwt6J8bVV`

### Sheet 1: Physics

| Column | Field Name | Data Type | Required | Description | Example |
|--------|------------|-----------|----------|-------------|---------|
| A | PDF Name | Text | Yes | PDF title | `Thermodynamics Notes` |
| B | PDF URL | Text | Yes | Google Drive URL | `https://drive.google.com/...` |
| C | File Name | Text | Yes | Original file name | `thermodynamics.pdf` |
| D | Standard | Text | Yes | Grade/class | `11` or `12` |
| E | Is Free | Boolean | Yes | Free status | `TRUE` or `FALSE` |
| F | Created At | Text | Yes | ISO timestamp | `2024-01-15T10:30:00.000Z` |
| G | Updated At | Text | Yes | ISO timestamp | `2024-01-15T10:35:00.000Z` |

### Sheet 2: Chemistry

**Structure:** Identical to Physics sheet (Columns A-G)

### Sheet 3: Mathematics

**Structure:** Identical to Physics sheet (Columns A-G)

**Note:** PDFs can also be associated with courses/chapters/concepts through the course API. PDFs uploaded through the course API are stored in individual "Chapter X" sheets with pricing information (Column F: PDF Price).

---

## 7. Google Drive Folder Structure

### Auto-Organized Structure (New)

Files are automatically organized when uploaded through the course API:

```
Subject Folder (Physics/Chemistry/Mathematics)
  └── Course Folder (by Course Name from Chapters sheet)
      └── Chapter Folder (Chapter 1, Chapter 2, etc.)
          ├── Videos Folder
          │   └── [Video files]
          └── PDFs Folder
              └── [PDF files]
```

**Example:**
```
Physics/
  └── Physics 11/
      └── Chapter 1/
          ├── Videos/
          │   └── introduction.mp4
          └── PDFs/
              └── chapter1_notes.pdf
```

### Manual PDFs Structure

PDFs uploaded through the PDFs API are organized as:

```
Main PDFs Folder/
  ├── Physics/
  │   └── [PDF files]
  ├── Chemistry/
  │   └── [PDF files]
  └── Mathematics/
      └── [PDF files]
```

---

## 8. Summary Table: All Spreadsheets

| Spreadsheet Name | Spreadsheet ID | Main Sheets | Sub-Sheets | Script File |
|------------------|----------------|-------------|------------|-------------|
| Main Students | `1bCmdRK8KjrRgG7ZoEU-A9Bvh8B_SCCqi9QOkckGW1Q` | Sheet1, RegistrationCodes | Reviews, Downloads, Video Progress | `ssv_students.gs` |
| Payments | `1ab6mfK2RpuUB1QpfZb8IRffo4Xt2wyZu5yaygd9bg-E` | Sheet1 | None | `payments.gs` |
| Physics Courses | `1p1Vy-SXKVu8d10Bw6v_Tn1o6_NQivyNiuCLrnypiXus` | Chapters | THEORY GM, PDF, NEET DPP, CONCEPT BOOSTER, GHSEB PYQ, GUJCET PYQ, NEET PYQs, Chapter 1, Chapter 2, ... | `physics_courses.gs` |
| Chemistry Courses | `1mOHh6Q3hUj-uNg8fhNLwAWG6y18Q1LUpwQd3-1PIwNY` | Chapters | THEORY GM, PDF, NEET DPP, CONCEPT BOOSTER, GHSEB PYQ, GUJCET PYQ, NEET PYQs, Chapter 1, Chapter 2, ... | `chemistry_courses.gs` |
| Mathematics Courses | `17T5iJljD3lhVsvsUNoubofy64l2p2myhto3CCoNgyWk` | Chapters | THEORY GM, PDF, NEET DPP, CONCEPT BOOSTER, GHSEB PYQ, GUJCET PYQ, NEET PYQs, Chapter 1, Chapter 2, ... | `mathematics_courses.gs` |
| PDFs | `1aQHLr9KunwRe2WNGCbMDcDiklhmBLbnpOcQXn4nJft4` | Physics, Chemistry, Mathematics | None | `pdfs.gs` |

---

## 9. Key Features Summary

### Course Structure
- **Hierarchy:** Courses → Chapters → Concepts → Videos/PDFs
- **Legacy Support:** Concept sheets (THEORY GM, PDF, etc.) still supported
- **New Structure:** Chapters sheet + individual Chapter X sheets

### Course Expiry
- **Column G** in Concept Sheets (Legacy)
- After expiry date, course requires payment even for code users

### PDF Pricing
- **Column F** in Chapter X Sheets (New Structure)
- `0` = free, `>0` = paid
- Free PDFs accessible to all users
- Paid PDFs: free for code users, paid for non-code users

### Drive Folder Organization
- **Auto-created structure:** Subject > Course > Chapter > Videos/PDFs
- **Course Name** (Column D in Chapters sheet) determines course folder name
- All folders automatically made publicly accessible

### Revenue Calculation
- Only `success`, `completed`, or `paid` payments included
- Revenue = `amount * 0.98` (2% transaction fee deduction)

### Review System
- Text-only reviews (no photo required)
- Student name auto-filled from profile
- Stored in Reviews sheet (auto-created)

---

**Last Updated:** Includes latest features:
- Auto-organized Google Drive folder structure
- Course Name column in Chapters sheet
- Course expiry dates
- PDF pricing (free/paid)
- Text-only reviews with auto-filled student name
