# SSV Learning App - API Reference

## Overview

All APIs are deployed as Google Apps Script Web Apps. Each API accepts POST requests with JSON body.

---

## Base URLs

- **Students API**: `EXPO_PUBLIC_SSV_STUDENTS_API_URL`
- **Physics Courses**: `EXPO_PUBLIC_PHYSICS_API_URL`
- **Chemistry Courses**: `EXPO_PUBLIC_CHEMISTRY_API_URL`
- **Mathematics Courses**: `EXPO_PUBLIC_MATHEMATICS_API_URL`
- **PDFs API**: `EXPO_PUBLIC_PDFS_API_URL`
- **Payments API**: `EXPO_PUBLIC_PAYMENTS_API_URL`

---

## Authentication API

### Login
**Endpoint**: `POST /` (Students API)  
**Action**: `login`

**Request**:
```json
{
  "action": "login",
  "studentId": "SSV001",
  "email": "user@example.com", // Optional if studentId provided
  "password": "password123"
}
```

**Response**:
```json
{
  "success": true,
  "user": {
    "studentId": "SSV001",
    "name": "John Doe",
    "email": "john@example.com",
    "phone": "1234567890",
    "role": "user",
    "hasFreeAccess": true,
    "standard": "10"
  }
}
```

---

### Register
**Endpoint**: `POST /` (Students API)  
**Action**: `register`

**Request**:
```json
{
  "action": "register",
  "name": "John Doe",
  "email": "john@example.com",
  "phone": "1234567890",
  "password": "password123",
  "state": "Gujarat",
  "district": "Ahmedabad",
  "standard": "10",
  "registrationCode": "ABC12345" // Optional
}
```

**Response**:
```json
{
  "success": true,
  "studentId": "SSV001",
  "message": "Registration successful"
}
```

---

### Forgot Password
**Endpoint**: `POST /` (Students API)  
**Action**: `forgotPassword`

**Request**:
```json
{
  "action": "forgotPassword",
  "studentId": "SSV001", // Optional if email provided
  "email": "user@example.com" // Optional if studentId provided
}
```

**Response**:
```json
{
  "success": true,
  "message": "OTP has been sent to your registered email address"
}
```

---

### Reset Password
**Endpoint**: `POST /` (Students API)  
**Action**: `resetPassword`

**Request**:
```json
{
  "action": "resetPassword",
  "studentId": "SSV001",
  "email": "user@example.com",
  "otp": "123456",
  "newPassword": "newpassword123"
}
```

**Response**:
```json
{
  "success": true,
  "message": "Password has been reset successfully"
}
```

---

### Update Profile
**Endpoint**: `POST /` (Students API)  
**Action**: `updateProfile`

**Request**:
```json
{
  "action": "updateProfile",
  "studentId": "SSV001",
  "name": "John Doe Updated",
  "email": "newemail@example.com",
  "phone": "9876543210",
  "state": "Maharashtra",
  "district": "Mumbai",
  "standard": "11"
}
```

**Response**:
```json
{
  "success": true,
  "message": "Profile updated successfully"
}
```

---

## Course APIs

### List Courses
**Endpoint**: `POST /` (Subject-specific API)  
**Action**: `listCourses`

**Request**:
```json
{
  "action": "listCourses",
  "concept": "THEORY GM", // Optional, empty for all
  "standard": "10" // Optional, filters by standard
}
```

**Response**:
```json
{
  "success": true,
  "courses": [
    {
      "chapterName": "Motion in One Dimension",
      "thumbnailUrl": "https://drive.google.com/...",
      "videoUrl": "https://drive.google.com/...",
      "price": 500.00,
      "standard": "10",
      "videoName": "Introduction to Motion",
      "concept": "THEORY GM",
      "createdAt": "2024-01-15T10:30:00.000Z",
      "updatedAt": "2024-01-15T10:35:00.000Z"
    }
  ]
}
```

---

### Create Course (Admin)
**Endpoint**: `POST /` (Subject-specific API)  
**Action**: `createCourse`

**Request**:
```json
{
  "action": "createCourse",
  "chapterName": "Motion in One Dimension",
  "thumbnailUrl": "https://drive.google.com/...",
  "videoUrl": "https://drive.google.com/...",
  "price": 500.00,
  "standard": "10",
  "videoName": "Introduction to Motion",
  "concept": "THEORY GM"
}
```

**Response**:
```json
{
  "success": true,
  "message": "Course created successfully"
}
```

---

## PDF APIs

### List PDFs
**Endpoint**: `POST /` (PDFs API)  
**Action**: `listPDFs`

**Request**:
```json
{
  "action": "listPDFs",
  "subject": "Physics", // Optional
  "standard": "10" // Optional
}
```

**Response**:
```json
{
  "success": true,
  "pdfs": [
    {
      "pdfName": "Wave Theory Notes",
      "pdfUrl": "https://drive.google.com/...",
      "fileName": "wave_theory.pdf",
      "standard": "10",
      "createdAt": "2024-01-15T10:30:00.000Z"
    }
  ]
}
```

---

## Payment APIs

### Create Order
**Endpoint**: `POST /` (Payments API)  
**Action**: `createOrder`

**Request**:
```json
{
  "action": "createOrder",
  "studentId": "SSV001",
  "courseId": "Physics-Chapter1-THEORY GM",
  "amount": 500.00
}
```

**Response**:
```json
{
  "success": true,
  "orderId": "order_abc123",
  "paymentId": "PAY_1234567890_SSV001"
}
```

---

## Registration Code APIs

### Generate Code (Admin)
**Endpoint**: `POST /` (Students API)  
**Action**: `generateCode`

**Request**:
```json
{
  "action": "generateCode",
  "adminId": "admin@ssv.com",
  "expiryDate": "31/12/2024",
  "freeAccessExpiryDate": "31/12/2024",
  "standard": "10"
}
```

**Response**:
```json
{
  "success": true,
  "code": "ABC12345",
  "expiry": "2024-12-31T23:59:59.000Z"
}
```

---

## Analytics API

### Get Analytics (Admin)
**Endpoint**: `POST /` (Students API)  
**Action**: `getAnalytics`

**Request**:
```json
{
  "action": "getAnalytics"
}
```

**Response**:
```json
{
  "success": true,
  "analytics": {
    "totalUsers": 150,
    "totalPurchased": 45,
    "totalCourses": 200,
    "totalVideos": 200,
    "totalPDFs": 50,
    "usersByStandard": {
      "8": 20,
      "9": 30,
      "10": 50,
      "11": 30,
      "12": 20
    }
  }
}
```

---

## User Progress APIs

### Save Video Progress
**Endpoint**: `POST /` (Students API)  
**Action**: `saveVideoProgress`

**Request**:
```json
{
  "action": "saveVideoProgress",
  "studentId": "SSV001",
  "progress": {
    "videoId": "Physics-Chapter1-THEORY GM",
    "videoName": "Introduction to Motion",
    "subject": "Physics",
    "watchedDuration": 300,
    "totalDuration": 1200,
    "completed": false
  }
}
```

**Response**:
```json
{
  "success": true,
  "message": "Progress saved"
}
```

---

### Get User Progress
**Endpoint**: `POST /` (Students API)  
**Action**: `getUserProgress`

**Request**:
```json
{
  "action": "getUserProgress",
  "studentId": "SSV001"
}
```

**Response**:
```json
{
  "success": true,
  "progress": [
    {
      "videoId": "Physics-Chapter1-THEORY GM",
      "videoName": "Introduction to Motion",
      "subject": "Physics",
      "watchedDuration": 300,
      "totalDuration": 1200,
      "lastWatched": "2024-01-15T10:30:00.000Z",
      "completed": false
    }
  ]
}
```

---

## Error Responses

All APIs return errors in this format:

```json
{
  "success": false,
  "error": "Error message here"
}
```

---

## Status Codes

- **200**: Success
- **400**: Bad Request (invalid parameters)
- **401**: Unauthorized (authentication failed)
- **404**: Not Found
- **500**: Server Error

---

**Last Updated**: January 2024
