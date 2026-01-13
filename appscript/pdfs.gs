/**
 * Google Apps Script for PDF Management
 * 
 * This script handles PDF uploads to Google Drive and storing PDF data in Google Sheets.
 * 
 * SETUP INSTRUCTIONS:
 * 1. Open the PDF Google Sheet:
 *    https://docs.google.com/spreadsheets/d/1aQHLr9KunwRe2WNGCbMDcDiklhmBLbnpOcQXn4nJft4/edit
 * 
 * 2. Create sheets for each subject (Physics, Chemistry, Mathematics) if they don't exist
 * 
 * 3. Set up Google Drive folder:
 *    - Main PDFs folder: https://drive.google.com/drive/folders/1y6_1XKBGsmKgKxjNixZ3y-jkwt6J8bVV
 *      * Right-click folder → Share → Change to "Anyone with the link" → Viewer
 *    - The script will automatically create subject subfolders (Physics, Chemistry, Mathematics) within this folder
 * 
 * 4. Deploy as Web App with "Anyone" access
 * 
 * NOTE: PDFs will be organized as: Main PDFs Folder/Subject/PDF Files
 */

// PDF Sheet ID
const PDF_SHEET_ID = '1aQHLr9KunwRe2WNGCbMDcDiklhmBLbnpOcQXn4nJft4';

// Main PDFs Drive folder ID (where all PDFs will be stored)
const PDFS_MAIN_FOLDER_ID = '1y6_1XKBGsmKgKxjNixZ3y-jkwt6J8bVV';

// Course Spreadsheet IDs (for fetching PDFs from course chapters)
const PHYSICS_SHEET_ID = '1p1Vy-SXKVu8d10Bw6v_Tn1o6_NQivyNiuCLrnypiXus';
const CHEMISTRY_SHEET_ID = '1mOHh6Q3hUj-uNg8fhNLwAWG6y18Q1LUpwQd3-1PIwNY';
const MATHEMATICS_SHEET_ID = '17T5iJljD3lhVsvsUNoubofy64l2p2myhto3CCoNgyWk';

// Subjects
const SUBJECTS = ['Physics', 'Chemistry', 'Mathematics'];

/**
 * Main function to handle POST requests
 */
function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          error: 'No data received'
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    const requestData = JSON.parse(e.postData.contents);
    const action = requestData.action || 'uploadPDF';

    switch (action) {
      case 'uploadPDF':
        return handleUploadPDF(requestData);
      case 'updatePDF':
        return handleUpdatePDF(requestData);
      case 'listPDFs':
        return handleListPDFs(requestData);
      case 'deletePDF':
        return handleDeletePDF(requestData);
      default:
        return ContentService
          .createTextOutput(JSON.stringify({
            success: false,
            error: 'Invalid action'
          }))
          .setMimeType(ContentService.MimeType.JSON);
    }
  } catch (error) {
    Logger.log('doPost error: ' + error.toString());
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Server error: ' + error.toString()
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Handle GET requests (health check)
 */
function doGet(e) {
  return ContentService
    .createTextOutput(JSON.stringify({
      success: true,
      message: 'PDF Management API is running',
      timestamp: new Date().toISOString()
    }))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Handle PDF upload
 * Note: PDF should be sent as base64 encoded string
 */
function handleUploadPDF(requestData) {
  // Validate requestData exists
  if (!requestData) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Invalid request data'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  const subject = requestData.subject || '';
  const standard = requestData.standard || '';
  const pdfName = requestData.pdfName || '';
  const pdfBase64 = requestData.pdfBase64 || '';
  const pdfFileName = requestData.pdfFileName || 'document.pdf';
  const isFree = requestData.isFree !== undefined ? requestData.isFree : true; // Default to free

  Logger.log('PDF Upload Request - Subject: ' + subject + ', Standard: ' + standard + ', PDF Name: ' + pdfName + ', Has Base64: ' + (pdfBase64 ? 'Yes (' + pdfBase64.length + ' chars)' : 'No'));

  // Validation
  if (!subject || !standard || !pdfName) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Subject, standard, and PDF name are required'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  if (!pdfBase64 || typeof pdfBase64 !== 'string' || pdfBase64.length === 0) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'PDF file data is required. Please ensure the file was selected and read correctly. Received: ' + (pdfBase64 ? 'empty string' : 'undefined/null')
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  if (!SUBJECTS.includes(subject)) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Invalid subject'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  try {
    const spreadsheet = SpreadsheetApp.openById(PDF_SHEET_ID);
    
    // Get or create sheet for subject
    let subjectSheet = spreadsheet.getSheetByName(subject);
    
    if (!subjectSheet) {
      // Create new sheet for this subject
      subjectSheet = spreadsheet.insertSheet(subject);
      // Add headers
      subjectSheet.appendRow(['PDF Name', 'PDF URL', 'File Name', 'Standard', 'Is Free', 'Created At', 'Updated At']);
    }

    // Upload PDF to Google Drive
    const pdfUrl = uploadPDFToDrive(pdfBase64, pdfFileName, subject);

    // Add PDF data to sheet
    const now = new Date();
    subjectSheet.appendRow([
      pdfName,
      pdfUrl,
      pdfFileName,
      standard,
      isFree ? 'TRUE' : 'FALSE',
      now.toISOString(),
      now.toISOString()
    ]);

    return ContentService
      .createTextOutput(JSON.stringify({
        success: true,
        message: 'PDF uploaded successfully',
        pdfUrl: pdfUrl
      }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Failed to upload PDF: ' + error.toString()
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Handle PDF update
 */
function handleUpdatePDF(requestData) {
  const oldPdfName = requestData.oldPdfName || '';
  const pdfName = requestData.pdfName || '';
  const subject = requestData.subject || '';
  const standard = requestData.standard || '';
  const isFree = requestData.isFree !== undefined ? requestData.isFree : true; // Default to free
  
  // New file (if provided)
  const pdfBase64 = requestData.pdfBase64 || '';
  const pdfFileName = requestData.pdfFileName || '';
  
  // Existing URL (if keeping old file)
  const existingPdfUrl = requestData.existingPdfUrl || '';

  // Validation
  if (!oldPdfName || !pdfName || !subject || !standard) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Old PDF name, new PDF name, subject, and standard are required'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  if (!SUBJECTS.includes(subject)) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Invalid subject'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  try {
    const spreadsheet = SpreadsheetApp.openById(PDF_SHEET_ID);
    const subjectSheet = spreadsheet.getSheetByName(subject);
    
    if (!subjectSheet) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          error: 'Subject sheet not found'
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    // Find the PDF row by old PDF name (case-insensitive, trim whitespace)
    const data = subjectSheet.getDataRange().getValues();
    let rowIndex = -1;
    const normalizedOldPdfName = String(oldPdfName || '').trim().toLowerCase();
    
    for (let i = 1; i < data.length; i++) {
      const rowPdfName = String(data[i][0] || '').trim().toLowerCase();
      if (rowPdfName === normalizedOldPdfName) {
        rowIndex = i + 1; // +1 because sheet rows are 1-indexed
        break;
      }
    }

    if (rowIndex === -1) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          error: 'PDF not found with name: ' + oldPdfName
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    // Determine PDF URL
    let pdfUrl = existingPdfUrl;
    if (pdfBase64) {
      pdfUrl = uploadPDFToDrive(pdfBase64, pdfFileName, subject);
    }

    // Update the row
    const now = new Date();
    // Check if sheet has Is Free column (new format) or not (old format)
    const headers = subjectSheet.getRange(1, 1, 1, subjectSheet.getLastColumn()).getValues()[0];
    const hasIsFreeColumn = headers.length >= 5 && (headers[4] === 'Is Free' || headers[4] === 'IsFree');
    
    if (hasIsFreeColumn) {
      // New format with Is Free column
      subjectSheet.getRange(rowIndex, 1, 1, 7).setValues([[
        pdfName,              // Column A: PDF Name
        pdfUrl,               // Column B: PDF URL
        pdfFileName || data[rowIndex - 1][2] || '', // Column C: File Name (keep old if no new file)
        standard,             // Column D: Standard
        isFree ? 'TRUE' : 'FALSE', // Column E: Is Free
        data[rowIndex - 1][5] || now.toISOString(), // Column F: Created At (keep original)
        now.toISOString()     // Column G: Updated At
      ]]);
    } else {
      // Old format - update existing columns and add Is Free
      const currentCols = subjectSheet.getLastColumn();
      if (currentCols < 5) {
        // Add Is Free column header if missing
        subjectSheet.getRange(1, 5).setValue('Is Free');
      }
      subjectSheet.getRange(rowIndex, 1, 1, Math.max(7, currentCols)).setValues([[
        pdfName,              // Column A: PDF Name
        pdfUrl,               // Column B: PDF URL
        pdfFileName || data[rowIndex - 1][2] || '', // Column C: File Name
        standard,             // Column D: Standard
        isFree ? 'TRUE' : 'FALSE', // Column E: Is Free
        data[rowIndex - 1][4] || now.toISOString(), // Column F: Created At
        now.toISOString()     // Column G: Updated At
      ]]);
    }

    return ContentService
      .createTextOutput(JSON.stringify({
        success: true,
        message: 'PDF updated successfully',
        pdfUrl: pdfUrl
      }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Failed to update PDF: ' + error.toString()
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Upload PDF to Google Drive
 * Creates a folder structure: Main PDFs Folder/Subject/
 * Makes files publicly accessible for students to download
 */
function uploadPDFToDrive(base64Data, fileName, subject) {
  try {
    // Get the main PDFs folder
    const pdfsMainFolder = DriveApp.getFolderById(PDFS_MAIN_FOLDER_ID);

    // Make main PDFs folder publicly accessible (if not already)
    try {
      pdfsMainFolder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    } catch (e) {
      Logger.log('Note: Could not set main PDFs folder sharing: ' + e.toString());
    }

    // Get or create subject folder within main PDFs folder
    let subjectFolder;
    const subjectFolders = pdfsMainFolder.getFoldersByName(subject);
    if (subjectFolders.hasNext()) {
      subjectFolder = subjectFolders.next();
    } else {
      // Create new subject folder
      subjectFolder = pdfsMainFolder.createFolder(subject);
      // Make subject folder publicly accessible
      try {
        subjectFolder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      } catch (e) {
        Logger.log('Note: Could not set subject folder sharing: ' + e.toString());
      }
    }

    // Ensure subject folder is publicly accessible
    try {
      subjectFolder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    } catch (e) {
      Logger.log('Note: Could not update subject folder sharing: ' + e.toString());
    }

    // Upload file to subject folder
    const blob = Utilities.newBlob(Utilities.base64Decode(base64Data), 'application/pdf', fileName);
    const file = subjectFolder.createFile(blob);
    
    // Make file publicly accessible (view only)
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    
    // Get the direct download URL for PDFs
    const fileId = file.getId();
    // For PDFs, use the direct download link
    return 'https://drive.google.com/uc?export=download&id=' + fileId;
  } catch (error) {
    Logger.log('Error uploading PDF to Drive: ' + error.toString());
    throw error;
  }
}

/**
 * Normalize Google Drive URL to direct download format
 * Converts various Drive URL formats to: https://drive.google.com/uc?export=download&id=FILE_ID
 */
function normalizeDriveUrl(url) {
  if (!url || typeof url !== 'string' || url.trim() === '') {
    return '';
  }
  
  url = url.trim();
  
  // If already in download format, return as is
  if (url.includes('drive.google.com/uc?export=download&id=')) {
    return url;
  }
  
  // Extract file ID from various formats
  let fileId = '';
  
  // Format: https://drive.google.com/file/d/FILE_ID/view
  if (url.includes('drive.google.com/file/d/')) {
    const match = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (match && match[1]) {
      fileId = match[1];
    }
  }
  // Format: https://drive.google.com/open?id=FILE_ID
  else if (url.includes('drive.google.com/open?id=')) {
    fileId = url.split('id=')[1]?.split('&')[0] || '';
  }
  // Format: https://drive.google.com/uc?id=FILE_ID
  else if (url.includes('drive.google.com/uc?id=')) {
    fileId = url.split('id=')[1]?.split('&')[0] || '';
  }
  // Format: https://docs.google.com/file/d/FILE_ID/edit
  else if (url.includes('docs.google.com/file/d/')) {
    const match = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (match && match[1]) {
      fileId = match[1];
    }
  }
  
  // If we found a file ID, return normalized URL
  if (fileId) {
    return 'https://drive.google.com/uc?export=download&id=' + fileId;
  }
  
  // If no file ID found, return original URL (might be a different format or invalid)
  return url;
}

/**
 * Fetch PDFs from course spreadsheets (Chapter X sheets)
 * These are PDFs uploaded through the course API
 */
function fetchPDFsFromCourseSpreadsheets(subjectFilter, standardFilter) {
  const coursePDFs = [];
  
  // Map subjects to their spreadsheet IDs
  const subjectSheetMap = {
    'Physics': PHYSICS_SHEET_ID,
    'Chemistry': CHEMISTRY_SHEET_ID,
    'Mathematics': MATHEMATICS_SHEET_ID
  };
  
  // Determine which subjects to process
  const subjectsToProcess = subjectFilter 
    ? [subjectFilter] 
    : ['Physics', 'Chemistry', 'Mathematics'];
  
  for (let subj of subjectsToProcess) {
    if (!SUBJECTS.includes(subj)) continue;
    
    try {
      const sheetId = subjectSheetMap[subj];
      if (!sheetId) continue;
      
      const spreadsheet = SpreadsheetApp.openById(sheetId);
      const sheets = spreadsheet.getSheets();
      
      // Look for "Chapter X" sheets
      for (let sheet of sheets) {
        const sheetName = sheet.getName();
        // Check if it's a Chapter sheet (e.g., "Chapter 1", "Chapter 2")
        if (sheetName.match(/^Chapter\s+\d+$/i)) {
          const data = sheet.getDataRange().getValues();
          
          // Skip header row
          for (let i = 1; i < data.length; i++) {
            const pdfUrl = String(data[i][2] || '').trim(); // Column C: PDF URL
            const pdfName = String(data[i][4] || '').trim(); // Column E: PDF Name
            const pdfPrice = data[i].length > 5 ? parseFloat(data[i][5] || 0) : 0; // Column F: PDF Price
            
            // Only include PDFs with valid URLs and names
            if (pdfUrl && pdfUrl.trim() !== '' && pdfName && pdfName.trim() !== '') {
              // Normalize the PDF URL
              const normalizedPdfUrl = normalizeDriveUrl(pdfUrl);
              
              if (normalizedPdfUrl && normalizedPdfUrl.trim() !== '') {
                // Get standard from Chapters sheet if available
                let pdfStandard = '';
                try {
                  const chaptersSheet = spreadsheet.getSheetByName('Chapters');
                  if (chaptersSheet) {
                    const chapterMatch = sheetName.match(/Chapter\s+(\d+)/i);
                    if (chapterMatch) {
                      const chapterNum = parseInt(chapterMatch[1]);
                      const chaptersData = chaptersSheet.getDataRange().getValues();
                      for (let j = 1; j < chaptersData.length; j++) {
                        if (parseInt(chaptersData[j][0]) === chapterNum) {
                          pdfStandard = String(chaptersData[j][2] || '').trim(); // Column C: Standard
                          break;
                        }
                      }
                    }
                  }
                } catch (e) {
                  Logger.log('Note: Could not get standard from Chapters sheet: ' + e.toString());
                }
                
                // Filter by standard if provided
                if (!standardFilter || pdfStandard === standardFilter || !pdfStandard) {
                  const fileName = pdfName.toLowerCase().endsWith('.pdf') ? pdfName : pdfName + '.pdf';
                  
                  coursePDFs.push({
                    subject: subj,
                    pdfName: pdfName,
                    pdfUrl: normalizedPdfUrl,
                    fileName: fileName,
                    standard: pdfStandard,
                    isFree: pdfPrice === 0,
                    price: pdfPrice,
                    createdAt: data[i].length > 6 ? (data[i][6] || '') : (data[i][5] || ''),
                    updatedAt: data[i].length > 7 ? (data[i][7] || '') : (data[i][6] || '')
                  });
                }
              }
            }
          }
        }
      }
    } catch (error) {
      Logger.log('Error fetching PDFs from ' + subj + ' course spreadsheet: ' + error.toString());
    }
  }
  
  return coursePDFs;
}

/**
 * List PDFs for a subject, filtered by standard
 * Now includes PDFs from both:
 * 1. PDFs spreadsheet (old system)
 * 2. Course spreadsheets' Chapter X sheets (new system)
 */
function handleListPDFs(requestData) {
  const subject = requestData.subject || '';
  const standard = requestData.standard || ''; // Filter by user's standard

  try {
    const pdfs = [];

    // 1. Fetch PDFs from PDFs spreadsheet (old system)
    try {
      const spreadsheet = SpreadsheetApp.openById(PDF_SHEET_ID);

      if (subject) {
        // Get PDFs for specific subject
        const subjectSheet = spreadsheet.getSheetByName(subject);
        if (subjectSheet) {
          const data = subjectSheet.getDataRange().getValues();
          // Skip header row
          for (let i = 1; i < data.length; i++) {
            const pdfStandard = String(data[i][3] || '').trim(); // Column D: Standard
            // Filter by standard if provided
            if (!standard || pdfStandard === standard) {
              const rawPdfUrl = String(data[i][1] || '').trim(); // Column B: PDF URL
              // Normalize the PDF URL to ensure it's in the correct format
              const normalizedPdfUrl = normalizeDriveUrl(rawPdfUrl);
              
              // Only include PDFs with valid URLs
              if (normalizedPdfUrl && normalizedPdfUrl.trim() !== '') {
                // Check if Is Free column exists (column E, index 4)
                const isFreeValue = data[i][4];
                const isFree = isFreeValue === 'TRUE' || isFreeValue === true || isFreeValue === '' || isFreeValue === undefined;
                
                // Check if Price column exists (new format)
                const priceValue = data[i].length > 5 ? parseFloat(data[i][5] || 0) : 0;
                
                pdfs.push({
                  subject: subject,
                  pdfName: data[i][0] || '',
                  pdfUrl: normalizedPdfUrl,
                  fileName: data[i][2] || '',
                  standard: pdfStandard,
                  isFree: isFree,
                  price: priceValue,
                  createdAt: data[i].length > 6 ? (data[i][6] || '') : (data[i][5] || data[i][4] || ''),
                  updatedAt: data[i].length > 7 ? (data[i][7] || '') : (data[i][6] || data[i][5] || '')
                });
              }
            }
          }
        }
      } else {
        // Get PDFs from all subject sheets
        const sheets = spreadsheet.getSheets();
        for (let sheet of sheets) {
          const sheetName = sheet.getName();
          if (SUBJECTS.includes(sheetName)) {
            const data = sheet.getDataRange().getValues();
            for (let i = 1; i < data.length; i++) {
              const pdfStandard = String(data[i][3] || '').trim(); // Column D: Standard
              // Filter by standard if provided
              if (!standard || pdfStandard === standard) {
                const rawPdfUrl = String(data[i][1] || '').trim(); // Column B: PDF URL
                // Normalize the PDF URL to ensure it's in the correct format
                const normalizedPdfUrl = normalizeDriveUrl(rawPdfUrl);
                
                // Only include PDFs with valid URLs
                if (normalizedPdfUrl && normalizedPdfUrl.trim() !== '') {
                  // Check if Is Free column exists (column E, index 4)
                  const isFreeValue = data[i][4];
                  const isFree = isFreeValue === 'TRUE' || isFreeValue === true || isFreeValue === '' || isFreeValue === undefined;
                  
                  // Check if Price column exists (new format)
                  const priceValue = data[i].length > 5 ? parseFloat(data[i][5] || 0) : 0;
                  
                  pdfs.push({
                    subject: sheetName,
                    pdfName: data[i][0] || '',
                    pdfUrl: normalizedPdfUrl,
                    fileName: data[i][2] || '',
                    standard: pdfStandard,
                    isFree: isFree,
                    price: priceValue,
                    createdAt: data[i].length > 6 ? (data[i][6] || '') : (data[i][5] || data[i][4] || ''),
                    updatedAt: data[i].length > 7 ? (data[i][7] || '') : (data[i][6] || data[i][5] || '')
                  });
                }
              }
            }
          }
        }
      }
    } catch (error) {
      Logger.log('Error fetching PDFs from PDFs spreadsheet: ' + error.toString());
    }

    // 2. Fetch PDFs from course spreadsheets (new system)
    try {
      const coursePDFs = fetchPDFsFromCourseSpreadsheets(subject, standard);
      pdfs.push.apply(pdfs, coursePDFs);
    } catch (error) {
      Logger.log('Error fetching PDFs from course spreadsheets: ' + error.toString());
    }

    return ContentService
      .createTextOutput(JSON.stringify({
        success: true,
        pdfs: pdfs
      }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Failed to list PDFs: ' + error.toString()
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Handle PDF deletion
 */
function handleDeletePDF(requestData) {
  const subject = requestData.subject || '';
  const pdfName = requestData.pdfName || '';

  if (!subject || !pdfName) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Subject and PDF name are required'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  try {
    const spreadsheet = SpreadsheetApp.openById(PDF_SHEET_ID);
    const subjectSheet = spreadsheet.getSheetByName(subject);
    
    if (!subjectSheet) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          error: 'Subject sheet not found'
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    const data = subjectSheet.getDataRange().getValues();
    let deleted = false;
    
    // Find and delete the PDF
    for (let i = data.length - 1; i >= 1; i--) {
      const rowPdfName = String(data[i][0] || '').trim();
      if (rowPdfName === pdfName) {
        subjectSheet.deleteRow(i + 1);
        deleted = true;
        break;
      }
    }

    if (deleted) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: true,
          message: 'PDF deleted successfully'
        }))
        .setMimeType(ContentService.MimeType.JSON);
    } else {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          error: 'PDF not found'
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Failed to delete PDF: ' + error.toString()
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}
