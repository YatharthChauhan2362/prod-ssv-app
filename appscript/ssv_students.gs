/**
 * Google Apps Script for SSV Students Authentication
 * 
 * This script handles authentication for SSV students by reading from:
 * https://docs.google.com/spreadsheets/d/1bCmdRK8KjrRgG7ZoEU-A9Bvh8B_SCCqi9QOqkckGW1Q/edit
 * 
 * FEATURES:
 * - Student/Admin login authentication
 * - Registration code generation (admin only)
 * - Registration code validation
 * - User registration with code
 * 
 * SETUP INSTRUCTIONS:
 * 1. Open the Google Sheet: https://docs.google.com/spreadsheets/d/1bCmdRK8KjrRgG7ZoEU-A9Bvh8B_SCCqi9QOqkckGW1Q/edit
 * 2. Create a new sheet tab named "RegistrationCodes" with headers: Code | Expiry | Created By | Used | Used By
 * 3. Go to Extensions > Apps Script
 * 4. Copy this entire code into the Apps Script editor
 * 5. Save the project (File > Save)
 * 6. Deploy as Web App
 * 
 * EXPECTED SHEET STRUCTURE:
 * Main Sheet (Sheet1):
 * Column A: Student ID
 * Column B: Password
 * Column C: Name
 * Column D: Email
 * Column E: Phone
 * Column F: Role (user/admin)
 * Column G: HasFreeAccess (TRUE/FALSE) - If user registered with code
 * Column H: State - Indian state name
 * Column I: District - District name
 * 
 * RegistrationCodes Sheet:
 * Column A: Code
 * Column B: Expiry (ISO timestamp)
 * Column C: Created By
 * Column D: Used (TRUE/FALSE)
 * Column E: Used By (Student ID)
 * Column F: Created At (ISO timestamp) - For sorting
 */

// Spreadsheet ID - Update this if needed
const SSV_STUDENTS_SHEET_ID = '1bCmdRK8KjrRgG7ZoEU-A9Bvh8B_SCCqi9QOqkckGW1Q';
const SHEET_NAME = 'Sheet1'; // Main students sheet
const REGISTRATION_CODES_SHEET = 'RegistrationCodes'; // Registration codes sheet

/**
 * Helper function to create CORS-enabled response
 */
function createCORSResponse(data, statusCode = 200) {
  const output = ContentService.createTextOutput(JSON.stringify(data));
  output.setMimeType(ContentService.MimeType.JSON);
  // Note: CORS headers are automatically handled by Google Apps Script Web Apps
  // when deployed with "Execute as: Me" and "Who has access: Anyone"
  return output;
}

/**
 * Main function to handle POST requests
 */
function doPost(e) {
  try {
    // Handle preflight OPTIONS request for CORS
    if (e.parameter && e.parameter.action === 'OPTIONS') {
      return createCORSResponse({ success: true });
    }
    
    const requestData = JSON.parse(e.postData.contents);
    const action = requestData.action || 'login';

    switch (action) {
      case 'login':
        return handleLogin(requestData);
      case 'generateCode':
        return handleGenerateCode(requestData);
      case 'validateCode':
        return handleValidateCode(requestData);
      case 'register':
        return handleRegister(requestData);
    case 'listCodes':
      return handleListCodes(requestData);
    case 'deleteCode':
      return handleDeleteCode(requestData);
    case 'getAnalytics':
      return handleGetAnalytics(requestData);
    case 'updateProfile':
      return handleUpdateProfile(requestData);
    case 'saveVideoProgress':
      return handleSaveVideoProgress(requestData);
    case 'saveDownloadRecord':
      return handleSaveDownloadRecord(requestData);
    case 'getUserProgress':
      return handleGetUserProgress(requestData);
    case 'getUserDownloads':
      return handleGetUserDownloads(requestData);
    case 'forgotPassword':
      return handleForgotPassword(requestData);
    case 'resetPassword':
      return handleResetPassword(requestData);
    case 'getAllUsers':
      return handleGetAllUsers(requestData);
    case 'getAllPurchases':
      return handleGetAllPurchases(requestData);
    case 'submitReview':
      return handleSubmitReview(requestData);
    case 'getReviews':
      return handleGetReviews(requestData);
    case 'deleteAccount':
      return handleDeleteAccount(requestData);
      default:
        return createCORSResponse({
          success: false,
          error: 'Invalid action'
        });
    }
  } catch (error) {
    return createCORSResponse({
      success: false,
      error: 'Server error: ' + error.toString()
    });
  }
}

/**
 * Main function to handle GET requests (health check)
 */
function doGet(e) {
  // Handle preflight OPTIONS request for CORS
  if (e.parameter && e.parameter.action === 'OPTIONS') {
    return createCORSResponse({ success: true });
  }
  
  return createCORSResponse({
    success: true,
    message: 'SSV Students Authentication API is running',
    timestamp: new Date().toISOString()
  });
}

/**
 * Handle login authentication
 */
function handleLogin(requestData) {
  const studentId = requestData.studentId || requestData.username || requestData.email || '';
  const password = requestData.password || '';

  if (!studentId || !password) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Student ID/Email and password are required'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  // Authenticate user (supports email login for admin)
  const user = authenticateUser(studentId, password);

  if (user) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: true,
        user: user
      }))
      .setMimeType(ContentService.MimeType.JSON);
  } else {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Invalid Student ID/Email or Password'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Handle registration code generation
 * Accepts expiryDate in dd/mm/yyyy format
 */
function handleGenerateCode(requestData) {
  const adminId = requestData.adminId || 'admin';
  const expiryDateStr = requestData.expiryDate || ''; // Format: dd/mm/yyyy
  const expiryHours = parseInt(requestData.expiryHours) || 0;
  const expiryMinutes = parseInt(requestData.expiryMinutes) || 0;
  const freeAccessExpiryDateStr = requestData.freeAccessExpiryDate || ''; // Format: dd/mm/yyyy
  const standard = requestData.standard || ''; // Standard (11 or 12)

  let expiryDate;
  
  // Parse date from dd/mm/yyyy format (priority)
  if (expiryDateStr) {
    const dateParts = expiryDateStr.split('/');
    if (dateParts.length === 3) {
      const day = parseInt(dateParts[0]);
      const month = parseInt(dateParts[1]) - 1; // Month is 0-indexed
      const year = parseInt(dateParts[2]);
      expiryDate = new Date(year, month, day, 23, 59, 59); // End of day
      
      // Validate date is today or in the future
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const expiryDateOnly = new Date(year, month, day);
      expiryDateOnly.setHours(0, 0, 0, 0);
      
      if (expiryDateOnly < today) {
        return ContentService
          .createTextOutput(JSON.stringify({
            success: false,
            error: 'Expiry date must be today or in the future'
          }))
          .setMimeType(ContentService.MimeType.JSON);
      }
    } else {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          error: 'Invalid date format. Use dd/mm/yyyy'
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }
  } else if (expiryHours > 0 || expiryMinutes > 0) {
    // Use duration (hours and/or minutes) if date not provided
    expiryDate = new Date();
    expiryDate.setHours(expiryDate.getHours() + expiryHours);
    expiryDate.setMinutes(expiryDate.getMinutes() + expiryMinutes);
    
    // Validate duration is in the future
    if (expiryDate <= new Date()) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          error: 'Expiry time must be in the future'
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }
  } else {
    // Default to 24 hours
    expiryDate = new Date();
    expiryDate.setHours(expiryDate.getHours() + 24);
  }

  // Validate and parse free access expiry date
  let freeAccessExpiryDate = null;
  if (freeAccessExpiryDateStr) {
    const dateParts = freeAccessExpiryDateStr.split('/');
    if (dateParts.length === 3) {
      const day = parseInt(dateParts[0]);
      const month = parseInt(dateParts[1]) - 1; // Month is 0-indexed
      const year = parseInt(dateParts[2]);
      freeAccessExpiryDate = new Date(year, month, day, 23, 59, 59); // End of day
      
      // Validate date is today or in the future
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const freeAccessDateOnly = new Date(year, month, day);
      freeAccessDateOnly.setHours(0, 0, 0, 0);
      
      if (freeAccessDateOnly < today) {
        return ContentService
          .createTextOutput(JSON.stringify({
            success: false,
            error: 'Free access expiry date must be today or in the future'
          }))
          .setMimeType(ContentService.MimeType.JSON);
      }
    } else {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          error: 'Invalid free access expiry date format. Use dd/mm/yyyy'
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }
  } else {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Free access expiry date is required'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  // Validate standard
  if (!standard || !['11', '12'].includes(standard)) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Standard is required and must be 11 or 12'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  // Generate unique code
  const code = generateUniqueCode();

  // Save code to sheet
  try {
    const codesSheet = getOrCreateCodesSheet();
    const createdAt = new Date().toISOString();
    
    // Store duration info if using duration mode
    const expiryType = expiryDateStr ? 'date' : 'duration';
    const durationHours = expiryHours || 0;
    const durationMinutes = expiryMinutes || 0;
    
    // Format free access expiry date for display
    const accessDurationText = formatDateDDMMYYYY(freeAccessExpiryDate);
    
    codesSheet.appendRow([
      code,
      expiryDate.toISOString(),
      adminId || 'admin',
      'FALSE',
      '',
      createdAt, // Column F: Created At timestamp
      expiryType, // Column G: Expiry Type (date/duration)
      durationHours.toString(), // Column H: Code Expiry Duration Hours
      durationMinutes.toString(), // Column I: Code Expiry Duration Minutes
      freeAccessExpiryDate.toISOString(), // Column J: Free Access Expiry Date
      standard // Column K: Standard
    ]);

    // Auto-delete expired codes
    deleteExpiredCodes();

    return ContentService
      .createTextOutput(JSON.stringify({
        success: true,
        code: code,
        expiry: expiryDate.toISOString(),
        expiryDate: formatDateDDMMYYYY(expiryDate),
        expiryDateTime: formatDateDDMMYYYYHHMM(expiryDate),
        accessDuration: accessDurationText,
        expiryType: expiryType,
        expiryHours: durationHours,
        expiryMinutes: durationMinutes,
        freeAccessExpiryDate: formatDateDDMMYYYY(freeAccessExpiryDate),
        freeAccessExpiryDateTime: formatDateDDMMYYYYHHMM(freeAccessExpiryDate)
      }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Failed to generate code: ' + error.toString()
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Handle registration code validation
 */
function handleValidateCode(requestData) {
  const code = requestData.code || '';

  if (!code) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        valid: false,
        error: 'Code is required'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  // Auto-delete expired codes before validation
  deleteExpiredCodes();

  const validation = validateRegistrationCode(code);

  // Wrap validation result with success flag
  return ContentService
    .createTextOutput(JSON.stringify({
      success: validation.valid,
      valid: validation.valid,
      error: validation.error || null,
      expiry: validation.expiry || null
    }))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Handle user registration with code
 */
function handleRegister(requestData) {
  const code = requestData.code || ''; // Code is now optional
  const name = requestData.name || '';
  const email = requestData.email || '';
  const phone = requestData.phone || '';
  const password = requestData.password || '';
  const state = requestData.state || '';
  const district = requestData.district || '';
  const standard = requestData.standard || '';

  if (!name || !email || !phone || !password || !state || !district || !standard) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Name, email, phone, password, state, district, and standard are required'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  // Validate code only if provided (code is optional)
  let hasFreeAccess = false;
  let freeAccessExpiry = null;
  if (code && code.trim()) {
    const codeValidation = validateRegistrationCode(code.trim().toUpperCase());
    if (!codeValidation.valid) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          error: codeValidation.error || 'Invalid registration code'
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }
    hasFreeAccess = true;
    
    // Get free access expiry date from code
    const codeInfo = getCodeInfo(code.trim().toUpperCase());
    if (codeInfo && codeInfo.freeAccessExpiryDate) {
      // Use the free access expiry date from the code
      freeAccessExpiry = new Date(codeInfo.freeAccessExpiryDate);
    }
  }

  // Check if email or phone already exists
  const sheet = SpreadsheetApp.openById(SSV_STUDENTS_SHEET_ID).getSheetByName(SHEET_NAME);
  const data = sheet.getDataRange().getValues();
  
  for (let i = 1; i < data.length; i++) {
    const rowEmail = String(data[i][3] || '').trim().toLowerCase();
    const rowPhone = String(data[i][4] || '').trim();
    if (rowEmail === email.trim().toLowerCase() || rowPhone === phone.trim()) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          error: 'Email or phone number already registered'
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }
  }

  // Generate student ID
  const studentId = generateStudentId();

    // Add new student to sheet
  try {
    sheet.appendRow([
      studentId,
      hashPassword(password), // Store hashed password
      name.trim(),
      email.trim(),
      phone.trim(),
      'user',
      hasFreeAccess ? 'TRUE' : 'FALSE', // Column G: HasFreeAccess
      state.trim(), // Column H: State
      district.trim(), // Column I: District
      freeAccessExpiry ? freeAccessExpiry.toISOString() : '', // Column J: FreeAccessExpiry (when user's free access expires)
      standard.trim() // Column K: Standard
    ]);
    
    // Also add to standard-specific sub-sheet
    const standardSheetName = 'Standard ' + standard.trim();
    let standardSheet = sheet.getParent().getSheetByName(standardSheetName);
    if (!standardSheet) {
      // Create standard sub-sheet if it doesn't exist
      standardSheet = sheet.getParent().insertSheet(standardSheetName);
      // Copy headers from main sheet
      const headers = sheet.getRange(1, 1, 1, 11).getValues();
      standardSheet.getRange(1, 1, 1, 11).setValues(headers);
    }
    standardSheet.appendRow([
      studentId,
      password,
      name.trim(),
      email.trim(),
      phone.trim(),
      'user',
      hasFreeAccess ? 'TRUE' : 'FALSE',
      state.trim(),
      district.trim(),
      freeAccessExpiry ? freeAccessExpiry.toISOString() : '',
      standard.trim()
    ]);

    // Don't mark code as used - codes can be reused until expiry
    // markCodeAsUsed(code, studentId);

    return ContentService
      .createTextOutput(JSON.stringify({
        success: true,
        studentId: studentId,
        hasFreeAccess: hasFreeAccess,
        freeAccessExpiry: freeAccessExpiry ? freeAccessExpiry.toISOString() : null,
        message: 'Registration successful'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Registration failed: ' + error.toString()
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Handle listing registration codes
 */
function handleListCodes(requestData) {
  try {
    // Auto-delete expired codes first
    deleteExpiredCodes();
    
    const codesSheet = getOrCreateCodesSheet();
    const data = codesSheet.getDataRange().getValues();
    
    const codes = [];
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      const expiryDate = new Date(row[1]);
      const createdAt = row[5] ? new Date(row[5]) : new Date(0); // Column F: Created At
      const expiryType = String(row[6] || 'date'); // Column G: Expiry Type
      const durationHours = parseInt(row[7] || 0); // Column H: Code Expiry Duration Hours
      const durationMinutes = parseInt(row[8] || 0); // Column I: Code Expiry Duration Minutes
      const freeAccessExpiryDate = row[9] ? new Date(row[9]) : null; // Column J: Free Access Expiry Date
      const standard = String(row[10] || ''); // Column K: Standard
      
      // Format free access expiry date for display
      let accessDurationText = '';
      if (freeAccessExpiryDate) {
        accessDurationText = formatDateDDMMYYYY(freeAccessExpiryDate);
      } else {
        accessDurationText = 'Not set';
      }
      
      codes.push({
        code: String(row[0] || ''),
        expiry: expiryDate.toISOString(),
        expiryDate: formatDateDDMMYYYY(expiryDate),
        expiryDateTime: formatDateDDMMYYYYHHMM(expiryDate),
        createdBy: String(row[2] || ''),
        used: String(row[3] || '').toUpperCase() === 'TRUE',
        usedBy: String(row[4] || ''),
        createdAt: createdAt.toISOString(),
        accessDuration: accessDurationText,
        expiryType: expiryType,
        expiryHours: durationHours,
        expiryMinutes: durationMinutes,
        freeAccessExpiryDate: freeAccessExpiryDate ? formatDateDDMMYYYY(freeAccessExpiryDate) : null,
        freeAccessExpiryDateTime: freeAccessExpiryDate ? formatDateDDMMYYYYHHMM(freeAccessExpiryDate) : null,
        standard: standard
      });
    }
    
    // Sort by Created At descending (newest first)
    codes.sort((a, b) => {
      const dateA = new Date(a.createdAt || 0).getTime();
      const dateB = new Date(b.createdAt || 0).getTime();
      return dateB - dateA;
    });

    return ContentService
      .createTextOutput(JSON.stringify({
        success: true,
        codes: codes
      }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Failed to list codes: ' + error.toString()
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Handle deleting a registration code
 */
function handleDeleteCode(requestData) {
  const code = requestData.code || '';

  if (!code) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Code is required'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  try {
    const codesSheet = getOrCreateCodesSheet();
    const data = codesSheet.getDataRange().getValues();
    
    let deleted = false;
    // Delete from bottom to top to avoid index issues
    for (let i = data.length - 1; i >= 1; i--) {
      const rowCode = String(data[i][0] || '').trim();
      if (rowCode === code) {
        codesSheet.deleteRow(i + 1);
        deleted = true;
        break;
      }
    }

    if (deleted) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: true,
          message: 'Code deleted successfully'
        }))
        .setMimeType(ContentService.MimeType.JSON);
    } else {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          error: 'Code not found'
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Failed to delete code: ' + error.toString()
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Verify admin user without password (for authenticated sessions)
 */
function verifyAdminUser(identifier) {
  try {
    const sheet = SpreadsheetApp.openById(SSV_STUDENTS_SHEET_ID).getSheetByName(SHEET_NAME);
    
    if (!sheet) {
      Logger.log('Sheet not found: ' + SHEET_NAME);
      return null;
    }

    const data = sheet.getDataRange().getValues();
    const identifierLower = identifier.trim().toLowerCase();
    
    // Skip header row
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      
      const rowStudentId = String(row[0] || '').trim().toLowerCase();
      const rowName = String(row[2] || '').trim();
      const rowEmail = String(row[3] || '').trim().toLowerCase();
      const rowPhone = String(row[4] || '').trim();
      const rowRole = String(row[5] || 'user').trim().toLowerCase();

      // Check if identifier matches Student ID or Email
      const idMatches = rowStudentId === identifierLower;
      const emailMatches = rowEmail === identifierLower;

      if ((idMatches || emailMatches) && rowRole === 'admin') {
        const hasFreeAccess = String(row[6] || 'FALSE').trim().toUpperCase() === 'TRUE';
        const state = String(row[7] || '').trim();
        const district = String(row[8] || '').trim();
        const standard = String(row[10] || '').trim(); // Column K: Standard
        return {
          id: `ssv-${rowStudentId}-${Date.now()}`,
          studentId: rowStudentId,
          name: rowName || 'SSV Admin',
          email: rowEmail || `${rowStudentId}@ssv.local`,
          phone: rowPhone || '',
          role: 'admin',
          hasFreeAccess: hasFreeAccess,
          state: state,
          district: district,
          standard: standard,
          loggedInAt: new Date().toISOString()
        };
      }
    }

    return null;
  } catch (error) {
    Logger.log('Error in verifyAdminUser: ' + error.toString());
    return null;
  }
}

/**
 * Authenticate user by checking credentials in Google Sheet
 * Supports both Student ID and Email login (for admin)
 */
function authenticateUser(identifier, password) {
  try {
    const sheet = SpreadsheetApp.openById(SSV_STUDENTS_SHEET_ID).getSheetByName(SHEET_NAME);
    
    if (!sheet) {
      Logger.log('Sheet not found: ' + SHEET_NAME);
      return null;
    }

    const data = sheet.getDataRange().getValues();
    const identifierLower = identifier.trim().toLowerCase();
    const passwordTrimmed = password.trim();
    
    // Skip header row
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      
      const rowStudentId = String(row[0] || '').trim().toLowerCase();
      const rowPassword = String(row[1] || '').trim();
      const rowName = String(row[2] || '').trim();
      const rowEmail = String(row[3] || '').trim().toLowerCase();
      const rowPhone = String(row[4] || '').trim();
      const rowRole = String(row[5] || 'user').trim().toLowerCase();

      // Check if identifier matches Student ID or Email
      const idMatches = rowStudentId === identifierLower;
      const emailMatches = rowEmail === identifierLower;

      if (idMatches || emailMatches) {
        // Check hashed password first, then fallback to plain-text (for legacy rows)
        const hashedMatches = rowPassword === hashPassword(passwordTrimmed);
        const plainMatches = !hashedMatches && rowPassword === passwordTrimmed;

        if (hashedMatches || plainMatches) {
          // Auto-migrate plain-text password to hash on first successful login
          if (plainMatches) {
            try {
              sheet.getRange(i + 1, 2).setValue(hashPassword(passwordTrimmed));
              Logger.log('Migrated plain-text password to hash for: ' + rowStudentId);
            } catch (e) {
              Logger.log('Failed to migrate password: ' + e.toString());
            }
          }

          let hasFreeAccess = String(row[6] || 'FALSE').trim().toUpperCase() === 'TRUE';
          const freeAccessExpiryStr = String(row[9] || '').trim(); // Column J: FreeAccessExpiry
          
          // Check if free access has expired
          if (hasFreeAccess && freeAccessExpiryStr) {
            try {
              const freeAccessExpiry = new Date(freeAccessExpiryStr);
              const now = new Date();
              if (now > freeAccessExpiry) {
                // Free access has expired, update the sheet
                hasFreeAccess = false;
                sheet.getRange(i + 1, 7).setValue('FALSE'); // Update Column G: HasFreeAccess
                sheet.getRange(i + 1, 10).setValue(''); // Clear Column J: FreeAccessExpiry
              }
            } catch (e) {
              Logger.log('Error checking free access expiry: ' + e.toString());
            }
          }
          
          const state = String(row[7] || '').trim();
          const district = String(row[8] || '').trim();
          const standard = String(row[10] || '').trim(); // Column K: Standard
          return {
            id: `ssv-${rowStudentId}-${Date.now()}`,
            studentId: rowStudentId,
            name: rowName || 'SSV Student',
            email: rowEmail || `${rowStudentId}@ssv.local`,
            phone: rowPhone || '',
            role: rowRole === 'admin' ? 'admin' : 'user',
            hasFreeAccess: hasFreeAccess,
            state: state,
            district: district,
            standard: standard,
            loggedInAt: new Date().toISOString()
          };
        }
      }
    }

    return null;
  } catch (error) {
    Logger.log('Error in authenticateUser: ' + error.toString());
    return null;
  }
}

/**
 * Generate unique registration code
 */
function generateUniqueCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Removed confusing chars
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

/**
 * Generate unique student ID
 */
function generateStudentId() {
  const sheet = SpreadsheetApp.openById(SSV_STUDENTS_SHEET_ID).getSheetByName(SHEET_NAME);
  const data = sheet.getDataRange().getValues();
  
  // Find highest existing SSV ID
  let maxNum = 0;
  for (let i = 1; i < data.length; i++) {
    const studentId = String(data[i][0] || '').trim();
    if (studentId.toLowerCase().startsWith('ssv')) {
      const numMatch = studentId.match(/\d+/);
      if (numMatch) {
        const num = parseInt(numMatch[0]);
        if (num > maxNum) maxNum = num;
      }
    }
  }
  
  return 'ssv' + String(maxNum + 1).padStart(3, '0');
}

/**
 * Hash a password using SHA-256 for secure storage
 * Returns a lowercase hex string of the hash
 */
function hashPassword(password) {
  const rawHash = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    password,
    Utilities.Charset.UTF_8
  );
  return rawHash.map(b => {
    const hex = (b & 0xFF).toString(16);
    return hex.length === 1 ? '0' + hex : hex;
  }).join('');
}

/**
 * Get or create RegistrationCodes sheet
 */
function getOrCreateCodesSheet() {
  const spreadsheet = SpreadsheetApp.openById(SSV_STUDENTS_SHEET_ID);
  let codesSheet = spreadsheet.getSheetByName(REGISTRATION_CODES_SHEET);
  
  if (!codesSheet) {
    codesSheet = spreadsheet.insertSheet(REGISTRATION_CODES_SHEET);
    codesSheet.appendRow(['Code', 'Expiry', 'Created By', 'Used', 'Used By', 'Created At', 'Expiry Type', 'Code Expiry Hours', 'Code Expiry Minutes', 'Free Access Expiry Date', 'Standard']);
    // Format header row
    const headerRange = codesSheet.getRange(1, 1, 1, 11);
    headerRange.setFontWeight('bold');
    headerRange.setBackground('#4285F4');
    headerRange.setFontColor('#FFFFFF');
  }
  
  return codesSheet;
}

/**
 * Validate registration code
 * Codes can be used multiple times until expiry
 */
function validateRegistrationCode(code) {
  try {
    const codesSheet = getOrCreateCodesSheet();
    const data = codesSheet.getDataRange().getValues();
    
    const now = new Date();
    
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      const rowCode = String(row[0] || '').trim();
      const rowExpiry = new Date(row[1]);
      
      if (rowCode === code) {
        // Only check expiry, not usage status
        if (now > rowExpiry) {
          return {
            valid: false,
            error: 'This registration code has expired'
          };
        }
        
        return {
          valid: true,
          expiry: rowExpiry.toISOString()
        };
      }
    }
    
    return {
      valid: false,
      error: 'Invalid registration code'
    };
  } catch (error) {
    Logger.log('Error validating code: ' + error.toString());
    return {
      valid: false,
      error: 'Error validating code'
    };
  }
}

/**
 * Format date to dd/mm/yyyy
 */
function formatDateDDMMYYYY(date) {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return day + '/' + month + '/' + year;
}

/**
 * Format date to dd/mm/yyyy HH:mm
 */
function formatDateDDMMYYYYHHMM(date) {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return day + '/' + month + '/' + year + ' ' + hours + ':' + minutes;
}

/**
 * Auto-delete expired codes
 */
function deleteExpiredCodes() {
  try {
    const codesSheet = getOrCreateCodesSheet();
    const data = codesSheet.getDataRange().getValues();
    const now = new Date();
    
    // Delete from bottom to top to avoid index issues
    for (let i = data.length - 1; i >= 1; i--) {
      const row = data[i];
      const rowExpiry = new Date(row[1]);
      
      if (now > rowExpiry) {
        codesSheet.deleteRow(i + 1);
        Logger.log('Deleted expired code: ' + String(row[0] || ''));
      }
    }
  } catch (error) {
    Logger.log('Error deleting expired codes: ' + error.toString());
  }
}

/**
 * Get code information including free access expiry date and standard
 */
function getCodeInfo(code) {
  try {
    const codesSheet = getOrCreateCodesSheet();
    const data = codesSheet.getDataRange().getValues();
    
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      const rowCode = String(row[0] || '').trim();
      
      if (rowCode === code) {
        const freeAccessExpiryDate = row[9] ? new Date(row[9]).toISOString() : null; // Column J: Free Access Expiry Date
        const standard = String(row[10] || '').trim(); // Column K: Standard
        return {
          freeAccessExpiryDate: freeAccessExpiryDate,
          standard: standard
        };
      }
    }
    
    return null;
  } catch (error) {
    Logger.log('Error in getCodeInfo: ' + error.toString());
    return null;
  }
}

/**
 * Mark registration code as used (not used anymore - codes are reusable)
 */
function markCodeAsUsed(code, studentId) {
  try {
    const codesSheet = getOrCreateCodesSheet();
    const data = codesSheet.getDataRange().getValues();
    
    for (let i = 1; i < data.length; i++) {
      const rowCode = String(data[i][0] || '').trim();
      if (rowCode === code) {
        codesSheet.getRange(i + 1, 4).setValue('TRUE'); // Used column
        codesSheet.getRange(i + 1, 5).setValue(studentId); // Used By column
        break;
      }
    }
  } catch (error) {
    Logger.log('Error marking code as used: ' + error.toString());
  }
}

/**
 * Handle analytics request
 */
function handleGetAnalytics(requestData) {
  try {
    const sheet = SpreadsheetApp.openById(SSV_STUDENTS_SHEET_ID).getSheetByName(SHEET_NAME);
    if (!sheet) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          error: 'Sheet not found'
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    const data = sheet.getDataRange().getValues();
    let totalUsers = 0;
    let totalPurchased = 0;
    const usersByStandard = {};

    // Skip header row
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      const role = String(row[5] || '').trim().toLowerCase();
      const standard = String(row[10] || '').trim(); // Column K: Standard

      // Only count users, exclude admins
      if (role === 'user') {
        totalUsers++;

        // Count users by standard
        if (standard) {
          if (!usersByStandard[standard]) {
            usersByStandard[standard] = 0;
          }
          usersByStandard[standard]++;
        }
      }
    }

    // Get total courses and videos from all subject sheets
    let totalCourses = 0;
    let totalVideos = 0;
    const CONCEPT_TYPES = ['THEORY GM', 'PDF', 'NEET DPP', 'CONCEPT BOOSTER', 'GHSEB PYQ', 'GUJCET PYQ', 'NEET PYQs'];
    
    // Physics courses
    try {
      const physicsSheet = SpreadsheetApp.openById('1p1Vy-SXKVu8d10Bw6v_Tn1o6_NQivyNiuCLrnypiXus');
      const physicsSheets = physicsSheet.getSheets();
      for (let sheet of physicsSheets) {
        const sheetName = sheet.getName();
        if (CONCEPT_TYPES.includes(sheetName)) {
          const sheetData = sheet.getDataRange().getValues();
          totalCourses += sheetData.length - 1; // Exclude header
          totalVideos += sheetData.length - 1; // Each course has a video
        }
      }
    } catch (e) {
      Logger.log('Error counting physics courses: ' + e.toString());
    }

    // Chemistry courses
    try {
      const chemistrySheet = SpreadsheetApp.openById('1mOHh6Q3hUj-uNg8fhNLwAWG6y18Q1LUpwQd3-1PIwNY');
      const chemistrySheets = chemistrySheet.getSheets();
      for (let sheet of chemistrySheets) {
        const sheetName = sheet.getName();
        if (CONCEPT_TYPES.includes(sheetName)) {
          const sheetData = sheet.getDataRange().getValues();
          totalCourses += sheetData.length - 1;
          totalVideos += sheetData.length - 1;
        }
      }
    } catch (e) {
      Logger.log('Error counting chemistry courses: ' + e.toString());
    }

    // Mathematics courses
    try {
      const mathSheet = SpreadsheetApp.openById('17T5iJljD3lhVsvsUNoubofy64l2p2myhto3CCoNgyWk');
      const mathSheets = mathSheet.getSheets();
      for (let sheet of mathSheets) {
        const sheetName = sheet.getName();
        if (CONCEPT_TYPES.includes(sheetName)) {
          const sheetData = sheet.getDataRange().getValues();
          totalCourses += sheetData.length - 1;
          totalVideos += sheetData.length - 1;
        }
      }
    } catch (e) {
      Logger.log('Error counting mathematics courses: ' + e.toString());
    }

    // Get total PDFs
    let totalPDFs = 0;
    try {
      const pdfSheet = SpreadsheetApp.openById('1aQHLr9KunwRe2WNGCbMDcDiklhmBLbnpOcQXn4nJft4');
      const pdfSheets = pdfSheet.getSheets();
      for (let sheet of pdfSheets) {
        const sheetName = sheet.getName();
        if (['Physics', 'Chemistry', 'Mathematics'].includes(sheetName)) {
          const sheetData = sheet.getDataRange().getValues();
          totalPDFs += sheetData.length - 1; // Exclude header
        }
      }
    } catch (e) {
      Logger.log('Error counting PDFs: ' + e.toString());
    }

    // Count purchased users - only count users who have actual payment records
    // Do NOT count users with hasFreeAccess = false as purchased (they haven't purchased anything)
    try {
      const PAYMENT_SHEET_ID = '1ab6mfK2RpuUB1QpfZb8IRffo4Xt2wyZu5yaygd9bg-E';
      const paymentsSheet = SpreadsheetApp.openById(PAYMENT_SHEET_ID).getSheetByName('Sheet1');
      
      if (paymentsSheet) {
        const paymentData = paymentsSheet.getDataRange().getValues();
        const uniquePurchasedStudentIds = new Set();
        
        // Skip header row and collect unique student IDs who have made payments
        for (let i = 1; i < paymentData.length; i++) {
          const studentId = String(paymentData[i][1] || '').trim(); // Column B: Student ID
          const status = String(paymentData[i][4] || 'pending').trim().toLowerCase(); // Column E: Status
          
          // Only count successful/completed payments
          if (studentId && (status === 'success' || status === 'completed' || status === 'paid')) {
            uniquePurchasedStudentIds.add(studentId);
          }
        }
        
        totalPurchased = uniquePurchasedStudentIds.size;
      }
    } catch (e) {
      Logger.log('Error counting purchased users from payments sheet: ' + e.toString());
      // If payments sheet is not accessible, set to 0 (don't count non-code users as purchased)
      totalPurchased = 0;
    }

    // Calculate total revenue from successful payments (after 2% deduction)
    let totalRevenue = 0;
    try {
      const PAYMENT_SHEET_ID = '1ab6mfK2RpuUB1QpfZb8IRffo4Xt2wyZu5yaygd9bg-E';
      const paymentsSheet = SpreadsheetApp.openById(PAYMENT_SHEET_ID).getSheetByName('Sheet1');
      
      if (paymentsSheet) {
        const paymentData = paymentsSheet.getDataRange().getValues();
        
        // Skip header row and calculate revenue from successful payments only
        for (let i = 1; i < paymentData.length; i++) {
          const status = String(paymentData[i][4] || 'pending').trim().toLowerCase(); // Column E: Status
          const amount = Number(paymentData[i][3] || 0); // Column D: Amount
          
          // Only count successful payments
          if (status === 'success' || status === 'completed' || status === 'paid') {
            // Calculate net revenue after 2% transaction fee
            const netAmount = amount * 0.98; // Deduct 2%
            totalRevenue += netAmount;
          }
        }
      }
    } catch (e) {
      Logger.log('Error calculating revenue from payments sheet: ' + e.toString());
      totalRevenue = 0;
    }

    return ContentService
      .createTextOutput(JSON.stringify({
        success: true,
        analytics: {
          totalUsers: totalUsers,
          totalPurchased: totalPurchased,
          totalCourses: totalCourses,
          totalVideos: totalVideos,
          totalPDFs: totalPDFs,
          totalRevenue: Math.round(totalRevenue), // Net revenue after 2% deduction
          usersByStandard: usersByStandard
        }
      }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Failed to get analytics: ' + error.toString()
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Handle profile update request
 */
function handleUpdateProfile(requestData) {
  const studentId = requestData.studentId || '';
  const name = requestData.name || '';
  const email = requestData.email || '';
  const phone = requestData.phone || '';
  const state = requestData.state || '';
  const district = requestData.district || '';
  const standard = requestData.standard || '';

  if (!studentId || !name || !email || !phone) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Student ID, name, email, and phone are required'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  try {
    const sheet = SpreadsheetApp.openById(SSV_STUDENTS_SHEET_ID).getSheetByName(SHEET_NAME);
    if (!sheet) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          error: 'Sheet not found'
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    const data = sheet.getDataRange().getValues();
    let updated = false;

    // Find and update the user
    for (let i = 1; i < data.length; i++) {
      const rowStudentId = String(data[i][0] || '').trim();
      const rowEmail = String(data[i][1] || '').trim();
      
      if (rowStudentId === studentId || rowEmail === studentId || rowEmail === email) {
        // Update profile fields (Columns: A=ID, B=Email, C=Name, D=Phone, H=State, I=District, K=Standard)
        sheet.getRange(i + 1, 2).setValue(email.trim()); // Email
        sheet.getRange(i + 1, 3).setValue(name.trim()); // Name
        sheet.getRange(i + 1, 4).setValue(phone.trim()); // Phone
        if (state) sheet.getRange(i + 1, 8).setValue(state.trim()); // State
        if (district) sheet.getRange(i + 1, 9).setValue(district.trim()); // District
        if (standard) sheet.getRange(i + 1, 11).setValue(standard.trim()); // Standard
        
        updated = true;
        break;
      }
    }

    if (updated) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: true,
          message: 'Profile updated successfully'
        }))
        .setMimeType(ContentService.MimeType.JSON);
    } else {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          error: 'User not found'
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Failed to update profile: ' + error.toString()
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Handle video progress save
 */
function handleSaveVideoProgress(requestData) {
  const studentId = requestData.studentId || '';
  const progress = requestData.progress || {};

  if (!studentId || !progress.videoId) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Student ID and video progress are required'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  try {
    const spreadsheet = SpreadsheetApp.openById(SSV_STUDENTS_SHEET_ID);
    const sheetName = 'VideoProgress';
    let sheet = spreadsheet.getSheetByName(sheetName);
    
    if (!sheet) {
      sheet = spreadsheet.insertSheet(sheetName);
      sheet.appendRow(['Student ID', 'Video ID', 'Video Name', 'Subject', 'Watched Duration', 'Total Duration', 'Last Watched', 'Completed', 'Timestamp']);
    }

    // Check if progress already exists for this video
    const data = sheet.getDataRange().getValues();
    let found = false;
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][0] || '').trim() === studentId && String(data[i][1] || '').trim() === progress.videoId) {
        // Update existing row
        sheet.getRange(i + 1, 2).setValue(progress.videoId);
        sheet.getRange(i + 1, 3).setValue(progress.videoName || '');
        sheet.getRange(i + 1, 4).setValue(progress.subject || '');
        sheet.getRange(i + 1, 5).setValue(progress.watchedDuration || 0);
        sheet.getRange(i + 1, 6).setValue(progress.totalDuration || 0);
        sheet.getRange(i + 1, 7).setValue(progress.lastWatched || new Date().toISOString());
        sheet.getRange(i + 1, 8).setValue(progress.completed ? 'TRUE' : 'FALSE');
        sheet.getRange(i + 1, 9).setValue(new Date().toISOString());
        found = true;
        break;
      }
    }

    if (!found) {
      // Add new row
      sheet.appendRow([
        studentId,
        progress.videoId,
        progress.videoName || '',
        progress.subject || '',
        progress.watchedDuration || 0,
        progress.totalDuration || 0,
        progress.lastWatched || new Date().toISOString(),
        progress.completed ? 'TRUE' : 'FALSE',
        new Date().toISOString()
      ]);
    }

    return ContentService
      .createTextOutput(JSON.stringify({
        success: true,
        message: 'Video progress saved'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Failed to save video progress: ' + error.toString()
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Handle download record save
 */
function handleSaveDownloadRecord(requestData) {
  const studentId = requestData.studentId || '';
  const download = requestData.download || {};

  if (!studentId || !download.fileId) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Student ID and download record are required'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  try {
    const spreadsheet = SpreadsheetApp.openById(SSV_STUDENTS_SHEET_ID);
    const sheetName = 'Downloads';
    let sheet = spreadsheet.getSheetByName(sheetName);
    
    if (!sheet) {
      sheet = spreadsheet.insertSheet(sheetName);
      sheet.appendRow(['Student ID', 'File ID', 'File Name', 'File Type', 'File URL', 'Downloaded At', 'File Size', 'Timestamp']);
    }

    // Check if download already exists
    const data = sheet.getDataRange().getValues();
    let found = false;
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][0] || '').trim() === studentId && String(data[i][1] || '').trim() === download.fileId) {
        // Update existing row
        sheet.getRange(i + 1, 3).setValue(download.fileName || '');
        sheet.getRange(i + 1, 4).setValue(download.fileType || '');
        sheet.getRange(i + 1, 5).setValue(download.fileUrl || '');
        sheet.getRange(i + 1, 6).setValue(download.downloadedAt || new Date().toISOString());
        sheet.getRange(i + 1, 7).setValue(download.fileSize || 0);
        sheet.getRange(i + 1, 8).setValue(new Date().toISOString());
        found = true;
        break;
      }
    }

    if (!found) {
      // Add new row
      sheet.appendRow([
        studentId,
        download.fileId,
        download.fileName || '',
        download.fileType || '',
        download.fileUrl || '',
        download.downloadedAt || new Date().toISOString(),
        download.fileSize || 0,
        new Date().toISOString()
      ]);
    }

    return ContentService
      .createTextOutput(JSON.stringify({
        success: true,
        message: 'Download record saved'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Failed to save download record: ' + error.toString()
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Handle get user progress
 */
function handleGetUserProgress(requestData) {
  const studentId = requestData.studentId || '';

  if (!studentId) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Student ID is required'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  try {
    const spreadsheet = SpreadsheetApp.openById(SSV_STUDENTS_SHEET_ID);
    const sheet = spreadsheet.getSheetByName('VideoProgress');
    
    if (!sheet) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: true,
          progress: []
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    const data = sheet.getDataRange().getValues();
    const progress = [];

    for (let i = 1; i < data.length; i++) {
      if (String(data[i][0] || '').trim() === studentId) {
        progress.push({
          videoId: String(data[i][1] || '').trim(),
          videoName: String(data[i][2] || '').trim(),
          subject: String(data[i][3] || '').trim(),
          watchedDuration: Number(data[i][4] || 0),
          totalDuration: Number(data[i][5] || 0),
          lastWatched: String(data[i][6] || '').trim(),
          completed: String(data[i][7] || '').trim() === 'TRUE'
        });
      }
    }

    return ContentService
      .createTextOutput(JSON.stringify({
        success: true,
        progress: progress
      }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Failed to get user progress: ' + error.toString()
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Handle get user downloads
 */
function handleGetUserDownloads(requestData) {
  const studentId = requestData.studentId || '';

  if (!studentId) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Student ID is required'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  try {
    const spreadsheet = SpreadsheetApp.openById(SSV_STUDENTS_SHEET_ID);
    const sheet = spreadsheet.getSheetByName('Downloads');
    
    if (!sheet) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: true,
          downloads: []
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    const data = sheet.getDataRange().getValues();
    const downloads = [];

    for (let i = 1; i < data.length; i++) {
      if (String(data[i][0] || '').trim() === studentId) {
        downloads.push({
          fileId: String(data[i][1] || '').trim(),
          fileName: String(data[i][2] || '').trim(),
          fileType: String(data[i][3] || '').trim(),
          fileUrl: String(data[i][4] || '').trim(),
          downloadedAt: String(data[i][5] || '').trim(),
          fileSize: Number(data[i][6] || 0)
        });
      }
    }

    return ContentService
      .createTextOutput(JSON.stringify({
        success: true,
        downloads: downloads
      }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Failed to get user downloads: ' + error.toString()
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Handle forgot password - send OTP
 */
function handleForgotPassword(requestData) {
  const studentId = requestData.studentId || '';
  const email = requestData.email || '';

  if (!studentId && !email) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Student ID or Email is required'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  try {
    const sheet = SpreadsheetApp.openById(SSV_STUDENTS_SHEET_ID).getSheetByName(SHEET_NAME);
    if (!sheet) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          error: 'Sheet not found'
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    const data = sheet.getDataRange().getValues();
    let userFound = false;
    let userEmail = '';
    let userPhone = '';

    // Skip header row
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      const rowStudentId = String(row[0] || '').trim();
      const rowEmail = String(row[3] || '').trim();

      if ((studentId && rowStudentId.toLowerCase() === studentId.toLowerCase()) ||
          (email && rowEmail.toLowerCase() === email.toLowerCase())) {
        userFound = true;
        userEmail = rowEmail;
        userPhone = String(row[4] || '').trim();
        break;
      }
    }

    if (!userFound) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          error: 'User not found. Please check your Student ID or Email.'
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    // Store OTP temporarily using PropertiesService with expiry (5 minutes)
    const otpKey = `otp_${studentId || email}`;
    const otpData = {
      otp: otp,
      expiresAt: new Date(Date.now() + 5 * 60 * 1000).toISOString(), // 5 minutes expiry
      email: userEmail,
      phone: userPhone
    };
    PropertiesService.getScriptProperties().setProperty(otpKey, JSON.stringify(otpData));

    // Send OTP via email
    try {
      if (userEmail) {
        const subject = 'SSV Learning - Password Reset OTP';
        const body = `
Dear User,

You have requested to reset your password for your SSV Learning account.

Your OTP (One-Time Password) is: ${otp}

This OTP is valid for 5 minutes only.

If you did not request this password reset, please ignore this email or contact us at info@ssv.com.

Best regards,
SSV Learning Team
        `.trim();

        MailApp.sendEmail({
          to: userEmail,
          subject: subject,
          body: body
        });
      }
    } catch (emailError) {
      Logger.log('Error sending email: ' + emailError.toString());
      // Continue even if email fails - OTP is still generated and stored
    }

    return ContentService
      .createTextOutput(JSON.stringify({
        success: true,
        message: 'OTP has been sent to your registered email address',
      }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Failed to process forgot password request: ' + error.toString()
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Handle reset password with OTP verification
 */
function handleResetPassword(requestData) {
  const studentId = requestData.studentId || '';
  const email = requestData.email || '';
  const otp = requestData.otp || '';
  const newPassword = requestData.newPassword || '';

  if (!otp || !newPassword) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'OTP and new password are required'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  if (newPassword.length < 6) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Password must be at least 6 characters long'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  try {
    // Verify OTP
    const otpKey = `otp_${studentId || email}`;
    const otpDataStr = PropertiesService.getScriptProperties().getProperty(otpKey);

    if (!otpDataStr) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          error: 'OTP not found or expired. Please request a new OTP.'
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    const otpData = JSON.parse(otpDataStr);
    const now = new Date();
    const expiresAt = new Date(otpData.expiresAt);

    if (now > expiresAt) {
      PropertiesService.getScriptProperties().deleteProperty(otpKey);
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          error: 'OTP has expired. Please request a new OTP.'
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    if (otpData.otp !== otp) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          error: 'Invalid OTP. Please check and try again.'
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    // OTP verified, now reset password
    const sheet = SpreadsheetApp.openById(SSV_STUDENTS_SHEET_ID).getSheetByName(SHEET_NAME);
    if (!sheet) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          error: 'Sheet not found'
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    const data = sheet.getDataRange().getValues();
    let passwordUpdated = false;

    // Skip header row
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      const rowStudentId = String(row[0] || '').trim();
      const rowEmail = String(row[3] || '').trim();

      if ((studentId && rowStudentId.toLowerCase() === studentId.toLowerCase()) ||
          (email && rowEmail.toLowerCase() === email.toLowerCase())) {
        // Update password with hashed value (Column B)
        sheet.getRange(i + 1, 2).setValue(hashPassword(newPassword));
        passwordUpdated = true;
        break;
      }
    }

    if (!passwordUpdated) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          error: 'User not found'
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    // Delete OTP after successful password reset
    PropertiesService.getScriptProperties().deleteProperty(otpKey);

    return ContentService
      .createTextOutput(JSON.stringify({
        success: true,
        message: 'Password has been reset successfully'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Failed to reset password: ' + error.toString()
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Handle get all users
 */
function handleGetAllUsers(requestData) {
  try {
    const sheet = SpreadsheetApp.openById(SSV_STUDENTS_SHEET_ID).getSheetByName(SHEET_NAME);
    if (!sheet) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          error: 'Sheet not found'
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    const data = sheet.getDataRange().getValues();
    const users = [];

    // Skip header row
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      const role = String(row[5] || '').trim().toLowerCase();
      
      // Only include users (not admins)
      if (role === 'user') {
        users.push({
          studentId: String(row[0] || '').trim(),
          name: String(row[2] || '').trim(),
          email: String(row[3] || '').trim(),
          phone: String(row[4] || '').trim(),
          state: String(row[7] || '').trim(),
          district: String(row[8] || '').trim(),
          standard: String(row[10] || '').trim(), // Column K
          hasFreeAccess: row[6] === true || String(row[6] || '').toLowerCase() === 'true',
          registrationDate: row[11] ? new Date(row[11]).toISOString() : null, // Column L if exists
          profileImage: String(row[12] || '').trim(), // Column M if exists - Profile Image URL
        });
      }
    }

    return ContentService
      .createTextOutput(JSON.stringify({
        success: true,
        users: users
      }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Failed to get users: ' + error.toString()
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Handle get all purchases
 */
function handleGetAllPurchases(requestData) {
  try {
    // Get payments from payments sheet
    const PAYMENT_SHEET_ID = '1ab6mfK2RpuUB1QpfZb8IRffo4Xt2wyZu5yaygd9bg-E';
    const paymentsSheet = SpreadsheetApp.openById(PAYMENT_SHEET_ID).getSheetByName('Sheet1');
    
    if (!paymentsSheet) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          error: 'Payments sheet not found'
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    const data = paymentsSheet.getDataRange().getValues();
    const purchases = [];

    // Skip header row
    // Expected structure: Payment ID | Student ID | Course ID | Amount | Status | Created At | Updated At | Payment Method | Razorpay Order ID | Razorpay Payment ID
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      const paymentId = String(row[0] || '').trim();
      const studentId = String(row[1] || '').trim();
      const courseId = String(row[2] || '').trim();
      const amount = Number(row[3] || 0);
      const status = String(row[4] || 'pending').trim().toLowerCase();
      const createdAt = row[5] ? new Date(row[5]) : null;
      
      // ONLY include successful payments (filter out failed/pending)
      if (status !== 'success' && status !== 'completed' && status !== 'paid') {
        continue; // Skip failed/pending payments
      }
      
      // Get student name and email from students sheet
      let studentName = '';
      let email = '';
      let courseName = '';
      let subject = '';
      
      try {
        const studentsSheet = SpreadsheetApp.openById(SSV_STUDENTS_SHEET_ID).getSheetByName(SHEET_NAME);
        if (studentsSheet) {
          const studentData = studentsSheet.getDataRange().getValues();
          for (let j = 1; j < studentData.length; j++) {
            if (String(studentData[j][0] || '').trim() === studentId) {
              studentName = String(studentData[j][2] || '').trim();
              email = String(studentData[j][3] || '').trim();
              break;
            }
          }
        }
      } catch (e) {
        Logger.log('Error fetching student data: ' + e.toString());
      }
      
      // Try to get course name from course sheets
      try {
        const physicsSheet = SpreadsheetApp.openById('1p1Vy-SXKVu8d10Bw6v_Tn1o6_NQivyNiuCLrnypiXus');
        const physicsSheets = physicsSheet.getSheets();
        for (let sheet of physicsSheets) {
          const sheetData = sheet.getDataRange().getValues();
          for (let k = 1; k < sheetData.length; k++) {
            if (String(sheetData[k][0] || '').trim() === courseId) {
              courseName = String(sheetData[k][1] || '').trim();
              subject = 'Physics';
              break;
            }
          }
        }
      } catch (e) {
        Logger.log('Error fetching course data: ' + e.toString());
      }
      
      // Calculate net revenue after 2% transaction fee deduction
      const transactionFee = amount * 0.02; // 2% fee
      const netAmount = amount - transactionFee;
      
      if (paymentId || studentId || courseId) {
        purchases.push({
          orderId: paymentId || `order_${i}`,
          studentId: studentId,
          studentName: studentName || 'N/A',
          email: email || 'N/A',
          courseId: courseId,
          courseName: courseName || courseId,
          amount: amount, // Original amount
          netAmount: netAmount, // Net amount after 2% deduction
          transactionFee: transactionFee, // Transaction fee (2%)
          status: status,
          paymentDate: createdAt ? createdAt.toISOString() : null,
          subject: subject,
        });
      }
    }

    return ContentService
      .createTextOutput(JSON.stringify({
        success: true,
        purchases: purchases
      }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Failed to get purchases: ' + error.toString()
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Handle delete account
 */
function handleDeleteAccount(requestData) {
  const studentId = requestData.studentId || '';
  const requestingStudentId = requestData.requestingStudentId || ''; // For admin deletion
  const isAdmin = requestData.isAdmin || false;

  if (!studentId) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Student ID is required'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  try {
    const spreadsheet = SpreadsheetApp.openById(SSV_STUDENTS_SHEET_ID);
    const mainSheet = spreadsheet.getSheetByName(SHEET_NAME);
    
    if (!mainSheet) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          error: 'Main sheet not found'
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    // Verify permissions: user can only delete their own account, admin can delete any
    if (!isAdmin && requestingStudentId && requestingStudentId !== studentId) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          error: 'You can only delete your own account'
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    // Prevent admin from deleting themselves
    if (isAdmin && requestingStudentId === studentId) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          error: 'Admins cannot delete their own account'
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    // Find and delete user from main sheet
    const data = mainSheet.getDataRange().getValues();
    let userFound = false;
    let userRole = '';
    
    for (let i = data.length - 1; i >= 1; i--) {
      if (String(data[i][0] || '').trim() === studentId) {
        userRole = String(data[i][5] || '').trim().toLowerCase();
        // Prevent deleting admin accounts (unless by another admin)
        if (userRole === 'admin' && !isAdmin) {
          return ContentService
            .createTextOutput(JSON.stringify({
              success: false,
              error: 'Cannot delete admin account'
            }))
            .setMimeType(ContentService.MimeType.JSON);
        }
        mainSheet.deleteRow(i + 1);
        userFound = true;
        break;
      }
    }

    if (!userFound) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          error: 'User not found'
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    // Delete user progress from VideoProgress sub-sheet
    try {
      const progressSheet = spreadsheet.getSheetByName('VideoProgress');
      if (progressSheet) {
        const progressData = progressSheet.getDataRange().getValues();
        for (let i = progressData.length - 1; i >= 1; i--) {
          if (String(progressData[i][0] || '').trim() === studentId) {
            progressSheet.deleteRow(i + 1);
          }
        }
      }
    } catch (e) {
      Logger.log('Error deleting progress: ' + e.toString());
    }

    // Delete user downloads from Downloads sub-sheet
    try {
      const downloadsSheet = spreadsheet.getSheetByName('Downloads');
      if (downloadsSheet) {
        const downloadsData = downloadsSheet.getDataRange().getValues();
        for (let i = downloadsData.length - 1; i >= 1; i--) {
          if (String(downloadsData[i][0] || '').trim() === studentId) {
            downloadsSheet.deleteRow(i + 1);
          }
        }
      }
    } catch (e) {
      Logger.log('Error deleting downloads: ' + e.toString());
    }

    // Note: We keep payment records for audit purposes, but mark them if needed
    // Payments are in a separate spreadsheet, so we leave them intact

    return ContentService
      .createTextOutput(JSON.stringify({
        success: true,
        message: 'Account deleted successfully'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Failed to delete account: ' + error.toString()
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Handle submit review
 */
function handleSubmitReview(requestData) {
  const studentId = requestData.studentId || '';
  const studentName = requestData.studentName || 'Anonymous';
  const rating = parseInt(requestData.rating || 0);
  const reviewText = requestData.reviewText || '';

  if (!studentId || !rating || rating < 1 || rating > 5 || !reviewText) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Student ID, rating (1-5), and review text are required'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  try {
    // Save review to Reviews sheet
    const spreadsheet = SpreadsheetApp.openById(SSV_STUDENTS_SHEET_ID);
    let reviewsSheet = spreadsheet.getSheetByName('Reviews');
    
    if (!reviewsSheet) {
      reviewsSheet = spreadsheet.insertSheet('Reviews');
      reviewsSheet.appendRow([
        'Review ID',
        'Student ID',
        'Student Name',
        'Rating',
        'Review Text',
        'Created At'
      ]);
    }

    const reviewId = 'REV_' + Date.now() + '_' + studentId;
    const now = new Date();
    
    reviewsSheet.appendRow([
      reviewId,
      studentId,
      studentName,
      rating,
      reviewText,
      now.toISOString()
    ]);

    return ContentService
      .createTextOutput(JSON.stringify({
        success: true,
        message: 'Review submitted successfully',
        reviewId: reviewId
      }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Failed to submit review: ' + error.toString()
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Handle get reviews
 */
function handleGetReviews(requestData) {
  try {
    const spreadsheet = SpreadsheetApp.openById(SSV_STUDENTS_SHEET_ID);
    const reviewsSheet = spreadsheet.getSheetByName('Reviews');
    
    if (!reviewsSheet) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: true,
          reviews: []
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    const data = reviewsSheet.getDataRange().getValues();
    const reviews = [];

    // Skip header row
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      reviews.push({
        id: String(row[0] || '').trim(),
        studentId: String(row[1] || '').trim(),
        studentName: String(row[2] || '').trim(),
        rating: parseInt(row[3] || 0),
        reviewText: String(row[4] || '').trim(),
        createdAt: row[5] ? new Date(row[5]).toISOString() : new Date().toISOString(),
      });
    }

    // Sort by creation date (newest first)
    reviews.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return ContentService
      .createTextOutput(JSON.stringify({
        success: true,
        reviews: reviews
      }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Failed to get reviews: ' + error.toString()
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Test function - can be run from Apps Script editor
 */
function testAuthentication() {
  const testStudentId = 'info@ssv.com';
  const testPassword = 'admin123'; // Update with actual password
  
  const result = authenticateUser(testStudentId, testPassword);
  Logger.log('Test result: ' + JSON.stringify(result));
  
  return result;
}
