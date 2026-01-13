/**
 * Google Apps Script for Chemistry Courses Management
 * 
 * This script handles Chemistry course creation, video uploads to Google Drive, and storing course data in Google Sheets.
 * 
 * IMPORTANT: Videos are made publicly accessible so students can view them without authentication.
 * 
 * SETUP INSTRUCTIONS:
 * 1. Open the Chemistry Google Sheet:
 *    https://docs.google.com/spreadsheets/d/1mOHh6Q3hUj-uNg8fhNLwAWG6y18Q1LUpwQd3-1PIwNY/edit
 * 
 * 2. In the sheet, create sub-sheets for each concept type:
 *    - THEORY GM
 *    - PDF
 *    - NEET DPP
 *    - CONCEPT BOOSTER
 *    - GHSEB PYQ
 *    - GUJCET PYQ
 *    - NEET PYQs
 * 
 * 3. Set up Google Drive folder and make it publicly accessible:
 *    - Chemistry: https://drive.google.com/drive/folders/1-6BfBZOQKzGLKWzcbyqJyhyROXsU2hc6
 *      * Right-click folder → Share → Change to "Anyone with the link" → Viewer
 * 
 * 4. Deploy as Web App with "Anyone" access
 * 
 * NOTE: The script will automatically make uploaded files publicly accessible,
 * but you should manually set the parent folder to "Anyone with the link" for best results.
 */

// Chemistry Sheet ID
const CHEMISTRY_SHEET_ID = '1mOHh6Q3hUj-uNg8fhNLwAWG6y18Q1LUpwQd3-1PIwNY';

// Chemistry Drive folder ID (Main subject folder - will contain course folders)
const CHEMISTRY_FOLDER_ID = '1-6BfBZOQKzGLKWzcbyqJyhyROXsU2hc6';

// Concept types
const CONCEPT_TYPES = [
  'THEORY GM',
  'PDF',
  'NEET DPP',
  'CONCEPT BOOSTER',
  'GHSEB PYQ',
  'GUJCET PYQ',
  'NEET PYQs'
];

/**
 * Main function to handle POST requests
 */
function doPost(e) {
  try {
    const requestData = JSON.parse(e.postData.contents);
    const action = requestData.action || 'createCourse';

    switch (action) {
      case 'createCourse':
        return handleCreateCourse(requestData);
      case 'updateCourse':
        return handleUpdateCourse(requestData);
      case 'listCourses':
        return handleListCourses(requestData);
      case 'deleteCourse':
        return handleDeleteCourse(requestData);
      case 'listChapters':
        return handleListChapters(requestData);
      case 'createChapter':
        return handleCreateChapter(requestData);
      case 'updateChapter':
        return handleUpdateChapter(requestData);
      case 'deleteChapter':
        return handleDeleteChapter(requestData);
      case 'listVideos':
        return handleListVideos(requestData);
      case 'createVideo':
        return handleCreateVideo(requestData);
      case 'updateVideo':
        return handleUpdateVideo(requestData);
      case 'deleteVideo':
        return handleDeleteVideo(requestData);
      case 'listPDFs':
        return handleListPDFs(requestData);
      case 'createPDF':
        return handleCreatePDF(requestData);
      case 'updatePDF':
        return handleUpdatePDF(requestData);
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
      message: 'Chemistry Courses Management API is running',
      timestamp: new Date().toISOString()
    }))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Handle course creation
 * Note: File uploads should be sent as base64 encoded strings
 */
function handleCreateCourse(requestData) {
  const chapterName = requestData.chapterName || '';
  const concept = requestData.concept || '';
  const standard = requestData.standard || '';
  const thumbnailBase64 = requestData.thumbnailBase64 || '';
  const videoBase64 = requestData.videoBase64 || '';
  const thumbnailFileName = requestData.thumbnailFileName || 'thumbnail.jpg';
  const videoFileName = requestData.videoFileName || 'video.mp4';

  // Validation
  if (!chapterName || !concept || !standard) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Chapter name, concept, and standard are required'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  if (!CONCEPT_TYPES.includes(concept)) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Invalid concept type'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  try {
    // Upload files to Google Drive
    let thumbnailUrl = '';
    let videoUrl = '';

    if (thumbnailBase64) {
      thumbnailUrl = uploadToDrive(CHEMISTRY_FOLDER_ID, thumbnailBase64, thumbnailFileName, 'image/jpeg');
    }

    if (videoBase64) {
      videoUrl = uploadToDrive(CHEMISTRY_FOLDER_ID, videoBase64, videoFileName, 'video/mp4');
    }

    // Get or create the concept sheet
    const spreadsheet = SpreadsheetApp.openById(CHEMISTRY_SHEET_ID);
    let conceptSheet = spreadsheet.getSheetByName(concept);
    
    if (!conceptSheet) {
      // Create new sheet for this concept
      conceptSheet = spreadsheet.insertSheet(concept);
      // Add headers
      conceptSheet.appendRow(['Chapter Name', 'Thumbnail URL', 'Video URL', 'Price', 'Standard', 'Video Name', 'Expiry Date', 'Created At', 'Updated At']);
    }

    // Add course data to sheet
    const price = parseFloat(requestData.price || 0);
    const videoName = requestData.videoName || chapterName;
    const expiryDate = requestData.expiryDate || ''; // ISO date string
    const now = new Date();
    conceptSheet.appendRow([
      chapterName,
      thumbnailUrl,
      videoUrl,
      price,
      standard,
      videoName,
      expiryDate, // Course expiry date
      now.toISOString(),
      now.toISOString()
    ]);

    return ContentService
      .createTextOutput(JSON.stringify({
        success: true,
        message: 'Chemistry course created successfully',
        thumbnailUrl: thumbnailUrl,
        videoUrl: videoUrl
      }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Failed to create course: ' + error.toString()
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Handle course update
 */
function handleUpdateCourse(requestData) {
  const oldChapterName = requestData.oldChapterName || '';
  const chapterName = requestData.chapterName || '';
  const concept = requestData.concept || '';
  const standard = requestData.standard || '';
  const videoName = requestData.videoName || chapterName;
  const price = parseFloat(requestData.price || 0);
  const expiryDate = requestData.expiryDate || ''; // ISO date string
  
  // New files (if provided)
  const thumbnailBase64 = requestData.thumbnailBase64 || '';
  const videoBase64 = requestData.videoBase64 || '';
  const thumbnailFileName = requestData.thumbnailFileName || '';
  const videoFileName = requestData.videoFileName || '';
  
  // Existing URLs (if keeping old files)
  const existingThumbnailUrl = requestData.existingThumbnailUrl || '';
  const existingVideoUrl = requestData.existingVideoUrl || '';

  // Validation
  if (!oldChapterName || !chapterName || !concept || !standard) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Old chapter name, new chapter name, concept, and standard are required'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  if (!CONCEPT_TYPES.includes(concept)) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Invalid concept type'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  try {
    const spreadsheet = SpreadsheetApp.openById(CHEMISTRY_SHEET_ID);
    const conceptSheet = spreadsheet.getSheetByName(concept);
    
    if (!conceptSheet) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          error: 'Concept sheet not found'
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    // Find the course row by old chapter name
    const data = conceptSheet.getDataRange().getValues();
    let rowIndex = -1;
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][0] || '').trim() === oldChapterName) {
        rowIndex = i + 1; // +1 because sheet rows are 1-indexed
        break;
      }
    }

    if (rowIndex === -1) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          error: 'Course not found'
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    // Determine thumbnail URL
    let thumbnailUrl = existingThumbnailUrl;
    if (thumbnailBase64) {
      thumbnailUrl = uploadToDrive(CHEMISTRY_FOLDER_ID, thumbnailBase64, thumbnailFileName, 'image/jpeg');
    }

    // Determine video URL
    let videoUrl = existingVideoUrl;
    if (videoBase64) {
      videoUrl = uploadToDrive(CHEMISTRY_FOLDER_ID, videoBase64, videoFileName, 'video/mp4');
    }

    // Update the row
    const now = new Date();
    // Check if sheet has expiry date column (new format) or not (old format)
    const hasExpiryColumn = data[0] && data[0].length >= 7 && (data[0][6] === 'Expiry Date' || typeof data[0][6] === 'string');
    
    if (hasExpiryColumn && data[0].length >= 9) {
      // New format with expiry date column
      conceptSheet.getRange(rowIndex, 1, 1, 9).setValues([[
        chapterName,           // Column A: Chapter Name
        thumbnailUrl,         // Column B: Thumbnail URL
        videoUrl,             // Column C: Video URL
        price,                // Column D: Price
        standard,             // Column E: Standard
        videoName,            // Column F: Video Name
        expiryDate,           // Column G: Expiry Date
        data[rowIndex - 1][7] || now.toISOString(), // Column H: Created At (keep original)
        now.toISOString()     // Column I: Updated At
      ]]);
    } else {
      // Old format - update to new format
      conceptSheet.getRange(rowIndex, 1, 1, 9).setValues([[
        chapterName,           // Column A: Chapter Name
        thumbnailUrl,         // Column B: Thumbnail URL
        videoUrl,             // Column C: Video URL
        price,                // Column D: Price
        standard,             // Column E: Standard
        videoName,            // Column F: Video Name
        expiryDate,           // Column G: Expiry Date (new column)
        data[rowIndex - 1][6] || now.toISOString(), // Column H: Created At (keep original)
        now.toISOString()     // Column I: Updated At
      ]]);
    }

    return ContentService
      .createTextOutput(JSON.stringify({
        success: true,
        message: 'Course updated successfully',
        thumbnailUrl: thumbnailUrl,
        videoUrl: videoUrl
      }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Failed to update course: ' + error.toString()
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Upload file to Google Drive
 * Makes files publicly accessible for students to view
 */
/**
 * Get or create organized folder structure: Subject > Course > Chapter > Videos/PDFs
 * Returns the target folder for videos or PDFs
 */
function getOrCreateOrganizedFolder(courseName, chapterNumber, fileType) {
  try {
    // Start with main subject folder
    const subjectFolder = DriveApp.getFolderById(CHEMISTRY_FOLDER_ID);
    
    // Make subject folder publicly accessible
    try {
      subjectFolder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    } catch (e) {
      Logger.log('Note: Could not set subject folder sharing: ' + e.toString());
    }
    
    // Get or create Course folder
    let courseFolder;
    if (courseName && courseName.trim() !== '') {
      const courseFolders = subjectFolder.getFoldersByName(courseName);
      if (courseFolders.hasNext()) {
        courseFolder = courseFolders.next();
      } else {
        courseFolder = subjectFolder.createFolder(courseName);
        try {
          courseFolder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
        } catch (e) {
          Logger.log('Note: Could not set course folder sharing: ' + e.toString());
        }
      }
    } else {
      // If no course name, use subject folder directly
      courseFolder = subjectFolder;
    }
    
    // Get or create Chapter folder
    const chapterFolderName = `Chapter ${chapterNumber}`;
    const chapterFolders = courseFolder.getFoldersByName(chapterFolderName);
    let chapterFolder;
    if (chapterFolders.hasNext()) {
      chapterFolder = chapterFolders.next();
    } else {
      chapterFolder = courseFolder.createFolder(chapterFolderName);
      try {
        chapterFolder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      } catch (e) {
        Logger.log('Note: Could not set chapter folder sharing: ' + e.toString());
      }
    }
    
    // Get or create Videos or PDFs folder
    const contentFolderName = fileType === 'video' ? 'Videos' : 'PDFs';
    const contentFolders = chapterFolder.getFoldersByName(contentFolderName);
    let contentFolder;
    if (contentFolders.hasNext()) {
      contentFolder = contentFolders.next();
    } else {
      contentFolder = chapterFolder.createFolder(contentFolderName);
      try {
        contentFolder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      } catch (e) {
        Logger.log('Note: Could not set content folder sharing: ' + e.toString());
      }
    }
    
    return contentFolder;
  } catch (error) {
    Logger.log('Error creating organized folder structure: ' + error.toString());
    // Fallback to main folder if there's an error
    return DriveApp.getFolderById(CHEMISTRY_FOLDER_ID);
  }
}

/**
 * Upload file to Google Drive (organized by course and chapter)
 * @param {string} folderId - Legacy parameter (kept for backward compatibility)
 * @param {string} base64Data - Base64 encoded file data
 * @param {string} fileName - File name
 * @param {string} mimeType - MIME type (e.g., 'video/mp4', 'image/jpeg')
 * @param {string} courseName - Optional course name for folder organization
 * @param {number} chapterNumber - Optional chapter number for folder organization
 */
function uploadToDrive(folderId, base64Data, fileName, mimeType, courseName, chapterNumber) {
  try {
    let folder;
    
    // If courseName and chapterNumber are provided, use organized structure
    if (courseName && courseName.trim() !== '' && chapterNumber) {
      const fileType = mimeType.startsWith('video/') ? 'video' : 'other';
      folder = getOrCreateOrganizedFolder(courseName, chapterNumber, fileType);
    } else {
      // Fallback to legacy behavior (direct upload to subject folder)
      folder = DriveApp.getFolderById(folderId);
      try {
        folder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      } catch (e) {
        Logger.log('Note: Could not set folder sharing: ' + e.toString());
      }
    }
    
    const blob = Utilities.newBlob(Utilities.base64Decode(base64Data), mimeType, fileName);
    const file = folder.createFile(blob);
    
    // Make file publicly accessible (view only)
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    
    // Get the direct download/view URL
    const fileId = file.getId();
    
    // Return a direct view URL that works for videos
    return 'https://drive.google.com/file/d/' + fileId + '/view';
  } catch (error) {
    Logger.log('Error uploading to Drive: ' + error.toString());
    throw error;
  }
}

/**
 * List courses for a concept, filtered by standard
 */
function handleListCourses(requestData) {
  const concept = requestData.concept || '';
  const standard = requestData.standard || ''; // Filter by user's standard

  try {
    const spreadsheet = SpreadsheetApp.openById(CHEMISTRY_SHEET_ID);
    const courses = [];

    if (concept) {
      // Get courses for specific concept
      const conceptSheet = spreadsheet.getSheetByName(concept);
      if (conceptSheet) {
        const data = conceptSheet.getDataRange().getValues();
        // Skip header row
        for (let i = 1; i < data.length; i++) {
          const courseStandard = String(data[i][4] || '').trim(); // Column E: Standard
          // Filter by standard if provided
          if (!standard || courseStandard === standard) {
            // Check if sheet has expiry date column (new format) or not (old format)
            const hasExpiryColumn = data[0] && data[0].length >= 7 && (data[0][6] === 'Expiry Date' || typeof data[0][6] === 'string');
            const expiryDate = hasExpiryColumn ? (data[i][6] || '') : '';
            const createdAt = hasExpiryColumn ? (data[i][7] || '') : (data[i][6] || '');
            const updatedAt = hasExpiryColumn ? (data[i][8] || '') : (data[i][7] || '');
            
            courses.push({
              chapterName: data[i][0] || '',
              thumbnailUrl: data[i][1] || '',
              videoUrl: data[i][2] || '',
              price: parseFloat(data[i][3] || 0),
              standard: courseStandard,
              videoName: data[i][5] || data[i][0] || '', // Column F: Video Name (fallback to chapterName)
              concept: concept,
              expiryDate: expiryDate, // Course expiry date
              createdAt: createdAt,
              updatedAt: updatedAt
            });
          }
        }
      }
    } else {
      // Get courses from all concept sheets
      const sheets = spreadsheet.getSheets();
      for (let sheet of sheets) {
        const sheetName = sheet.getName();
        if (CONCEPT_TYPES.includes(sheetName)) {
          const data = sheet.getDataRange().getValues();
          for (let i = 1; i < data.length; i++) {
            const courseStandard = String(data[i][4] || '').trim(); // Column E: Standard
            // Filter by standard if provided
            if (!standard || courseStandard === standard) {
              // Check if sheet has expiry date column (new format) or not (old format)
              const hasExpiryColumn = data[0] && data[0].length >= 7 && (data[0][6] === 'Expiry Date' || typeof data[0][6] === 'string');
              const expiryDate = hasExpiryColumn ? (data[i][6] || '') : '';
              const createdAt = hasExpiryColumn ? (data[i][7] || '') : (data[i][6] || '');
              const updatedAt = hasExpiryColumn ? (data[i][8] || '') : (data[i][7] || '');
              
              courses.push({
                concept: sheetName,
                chapterName: data[i][0] || '',
                thumbnailUrl: data[i][1] || '',
                videoUrl: data[i][2] || '',
                price: parseFloat(data[i][3] || 0),
                standard: courseStandard,
                videoName: data[i][5] || data[i][0] || '', // Column F: Video Name (fallback to chapterName)
                expiryDate: expiryDate, // Course expiry date
                createdAt: createdAt,
                updatedAt: updatedAt
              });
            }
          }
        }
      }
    }

    return ContentService
      .createTextOutput(JSON.stringify({
        success: true,
        courses: courses
      }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Failed to list courses: ' + error.toString()
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Handle course deletion
 */
function handleDeleteCourse(requestData) {
  const subject = requestData.subject || '';
  const concept = requestData.concept || '';
  const chapterName = requestData.chapterName || '';

  if (!subject || !concept || !chapterName) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Subject, concept, and chapter name are required'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  try {
    const spreadsheet = SpreadsheetApp.openById(CHEMISTRY_SHEET_ID);
    const conceptSheet = spreadsheet.getSheetByName(concept);
    
    if (!conceptSheet) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          error: 'Concept sheet not found'
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    const data = conceptSheet.getDataRange().getValues();
    let deleted = false;
    
    // Find and delete the course
    for (let i = data.length - 1; i >= 1; i--) {
      const rowChapterName = String(data[i][0] || '').trim();
      if (rowChapterName === chapterName) {
        conceptSheet.deleteRow(i + 1);
        deleted = true;
        break;
      }
    }

    if (deleted) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: true,
          message: 'Course deleted successfully'
        }))
        .setMimeType(ContentService.MimeType.JSON);
    } else {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          error: 'Course not found'
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Failed to delete course: ' + error.toString()
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Handle listing chapters for Chemistry
 */
function handleListChapters(requestData) {
  const standard = requestData.standard || '';

  try {
    const spreadsheet = SpreadsheetApp.openById(CHEMISTRY_SHEET_ID);
    const chapters = [];
    
    let chaptersSheet = spreadsheet.getSheetByName('Chapters');
    
    if (!chaptersSheet) {
      chaptersSheet = spreadsheet.insertSheet('Chapters');
      chaptersSheet.appendRow(['Chapter Number', 'Chapter Name', 'Standard', 'Course Name', 'Created At', 'Updated At']);
    }

    const data = chaptersSheet.getDataRange().getValues();
    for (let i = 1; i < data.length; i++) {
      const chapterStandard = String(data[i][2] || '').trim();
      // Check if Course Name column exists (new format) or not (old format)
      const hasCourseNameColumn = data[0] && data[0].length >= 4 && (data[0][3] === 'Course Name' || typeof data[0][3] === 'string');
      const courseName = hasCourseNameColumn ? (data[i][3] || '') : '';
      const createdAt = hasCourseNameColumn ? (data[i][4] || '') : (data[i][3] || '');
      const updatedAt = hasCourseNameColumn ? (data[i][5] || '') : (data[i][4] || '');
      
      if (!standard || chapterStandard === standard) {
        chapters.push({
          id: `chapter-${i}`,
          name: data[i][1] || `Chapter ${data[i][0] || i}`,
          number: parseInt(data[i][0] || i),
          standard: chapterStandard,
          courseName: courseName, // Course name for folder organization
          createdAt: createdAt,
          updatedAt: updatedAt
        });
      }
    }

    chapters.sort((a, b) => a.number - b.number);

    return ContentService
      .createTextOutput(JSON.stringify({
        success: true,
        chapters: chapters
      }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Failed to list chapters: ' + error.toString()
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function handleCreateChapter(requestData) {
  const chapterName = requestData.chapterName || '';
  const chapterNumber = parseInt(requestData.chapterNumber || 1);
  const standard = requestData.standard || '';

  if (!chapterName || !standard) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Chapter name and standard are required'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  try {
    const spreadsheet = SpreadsheetApp.openById(CHEMISTRY_SHEET_ID);
    let chaptersSheet = spreadsheet.getSheetByName('Chapters');
    
    if (!chaptersSheet) {
      chaptersSheet = spreadsheet.insertSheet('Chapters');
      chaptersSheet.appendRow(['Chapter Number', 'Chapter Name', 'Standard', 'Course Name', 'Created At', 'Updated At']);
    }

    // Get courseName from request (if provided)
    const courseName = requestData.courseName || '';

    const now = new Date();
    chaptersSheet.appendRow([
      chapterNumber,
      chapterName,
      standard,
      courseName, // Store course name for folder organization
      now.toISOString(),
      now.toISOString()
    ]);

    const chapterSheetName = `Chapter ${chapterNumber}`;
    let chapterSheet = spreadsheet.getSheetByName(chapterSheetName);
    
    if (!chapterSheet) {
      chapterSheet = spreadsheet.insertSheet(chapterSheetName);
      chapterSheet.appendRow(['Concept Type', 'Video URL', 'PDF URL', 'Video Name', 'PDF Name', 'Created At', 'Updated At']);
    }

    return ContentService
      .createTextOutput(JSON.stringify({
        success: true,
        message: 'Chapter created successfully',
        chapterId: `chapter-${chaptersSheet.getLastRow()}`
      }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Failed to create chapter: ' + error.toString()
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function handleUpdateChapter(requestData) {
  const chapterId = requestData.chapterId || '';
  const chapterName = requestData.chapterName || '';
  const chapterNumber = parseInt(requestData.chapterNumber || 1);
  const standard = requestData.standard || '';

  if (!chapterId || !chapterName || !standard) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Chapter ID, name, and standard are required'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  try {
    const spreadsheet = SpreadsheetApp.openById(CHEMISTRY_SHEET_ID);
    const chaptersSheet = spreadsheet.getSheetByName('Chapters');
    
    if (!chaptersSheet) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          error: 'Chapters sheet not found'
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    const rowIndex = parseInt(chapterId.replace('chapter-', '')) || 1;
    
    if (rowIndex < 2 || rowIndex > chaptersSheet.getLastRow()) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          error: 'Chapter not found'
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    const data = chaptersSheet.getDataRange().getValues();
    const now = new Date();
    
    chaptersSheet.getRange(rowIndex, 1, 1, 5).setValues([[
      chapterNumber,
      chapterName,
      standard,
      data[rowIndex - 1][3] || now.toISOString(),
      now.toISOString()
    ]]);

    return ContentService
      .createTextOutput(JSON.stringify({
        success: true,
        message: 'Chapter updated successfully'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Failed to update chapter: ' + error.toString()
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function handleDeleteChapter(requestData) {
  const chapterId = requestData.chapterId || '';

  if (!chapterId) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Chapter ID is required'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  try {
    const spreadsheet = SpreadsheetApp.openById(CHEMISTRY_SHEET_ID);
    const chaptersSheet = spreadsheet.getSheetByName('Chapters');
    
    if (!chaptersSheet) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          error: 'Chapters sheet not found'
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    const rowIndex = parseInt(chapterId.replace('chapter-', '')) || 1;
    
    if (rowIndex < 2 || rowIndex > chaptersSheet.getLastRow()) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          error: 'Chapter not found'
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    const data = chaptersSheet.getDataRange().getValues();
    const chapterNumber = data[rowIndex - 1][0];

    chaptersSheet.deleteRow(rowIndex);

    const chapterSheetName = `Chapter ${chapterNumber}`;
    const chapterSheet = spreadsheet.getSheetByName(chapterSheetName);
    if (chapterSheet) {
      spreadsheet.deleteSheet(chapterSheet);
    }

    return ContentService
      .createTextOutput(JSON.stringify({
        success: true,
        message: 'Chapter deleted successfully'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Failed to delete chapter: ' + error.toString()
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function handleListVideos(requestData) {
  const chapterNumber = parseInt(requestData.chapterNumber || 1);
  const concept = requestData.concept || '';

  try {
    const spreadsheet = SpreadsheetApp.openById(CHEMISTRY_SHEET_ID);
    const chapterSheetName = `Chapter ${chapterNumber}`;
    const chapterSheet = spreadsheet.getSheetByName(chapterSheetName);
    
    if (!chapterSheet) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: true,
          videos: []
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    const videos = [];
    const data = chapterSheet.getDataRange().getValues();
    
    for (let i = 1; i < data.length; i++) {
      const conceptType = String(data[i][0] || '').trim();
      const videoUrl = data[i][1] || '';
      const videoName = data[i][3] || '';
      
      if (!concept || conceptType === concept) {
        if (videoUrl) {
          videos.push({
            id: `video-${i}`,
            concept: conceptType,
            videoUrl: videoUrl,
            videoName: videoName,
            createdAt: data[i][5] || '',
            updatedAt: data[i][6] || ''
          });
        }
      }
    }

    return ContentService
      .createTextOutput(JSON.stringify({
        success: true,
        videos: videos
      }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Failed to list videos: ' + error.toString()
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function handleCreateVideo(requestData) {
  const chapterNumber = parseInt(requestData.chapterNumber || 1);
  const concept = requestData.concept || '';
  const videoName = requestData.videoName || '';
  const videoBase64 = requestData.videoBase64 || '';
  const videoFileName = requestData.videoFileName || 'video.mp4';
  const videoUrl = requestData.videoUrl || '';

  if (!chapterNumber || !concept || !CONCEPT_TYPES.includes(concept)) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Chapter number and valid concept are required'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  if (!videoUrl && !videoBase64) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Video URL or video file is required'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  try {
    const spreadsheet = SpreadsheetApp.openById(CHEMISTRY_SHEET_ID);
    const chapterSheetName = `Chapter ${chapterNumber}`;
    let chapterSheet = spreadsheet.getSheetByName(chapterSheetName);
    
    if (!chapterSheet) {
      chapterSheet = spreadsheet.insertSheet(chapterSheetName);
      chapterSheet.appendRow(['Concept Type', 'Video URL', 'PDF URL', 'Video Name', 'PDF Name', 'Created At', 'Updated At']);
    }

    // Get courseName from chapter data
    let courseName = '';
    try {
      const chaptersSheet = spreadsheet.getSheetByName('Chapters');
      if (chaptersSheet) {
        const chaptersData = chaptersSheet.getDataRange().getValues();
        for (let i = 1; i < chaptersData.length; i++) {
          if (parseInt(chaptersData[i][0]) === chapterNumber) {
            // Check if Course Name column exists
            const hasCourseNameColumn = chaptersData[0] && chaptersData[0].length >= 4 && (chaptersData[0][3] === 'Course Name' || typeof chaptersData[0][3] === 'string');
            if (hasCourseNameColumn) {
              courseName = chaptersData[i][3] || '';
            }
            break;
          }
        }
      }
    } catch (e) {
      Logger.log('Note: Could not get course name from chapter: ' + e.toString());
    }

    let finalVideoUrl = videoUrl;
    
    if (videoBase64 && !videoUrl) {
      finalVideoUrl = uploadToDrive(CHEMISTRY_FOLDER_ID, videoBase64, videoFileName, 'video/mp4', courseName, chapterNumber);
    }

    const now = new Date();
    chapterSheet.appendRow([
      concept,
      finalVideoUrl,
      '',
      videoName || `Video ${chapterSheet.getLastRow()}`,
      '',
      now.toISOString(),
      now.toISOString()
    ]);

    return ContentService
      .createTextOutput(JSON.stringify({
        success: true,
        message: 'Video created successfully',
        videoUrl: finalVideoUrl
      }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Failed to create video: ' + error.toString()
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function handleUpdateVideo(requestData) {
  const videoId = requestData.videoId || '';
  const chapterNumber = parseInt(requestData.chapterNumber || 1);
  const concept = requestData.concept || '';
  const videoName = requestData.videoName || '';
  const videoBase64 = requestData.videoBase64 || '';
  const videoFileName = requestData.videoFileName || '';
  const videoUrl = requestData.videoUrl || '';
  const existingVideoUrl = requestData.existingVideoUrl || '';

  if (!videoId || !chapterNumber || !concept) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Video ID, chapter number, and concept are required'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  try {
    const spreadsheet = SpreadsheetApp.openById(CHEMISTRY_SHEET_ID);
    const chapterSheetName = `Chapter ${chapterNumber}`;
    const chapterSheet = spreadsheet.getSheetByName(chapterSheetName);
    
    if (!chapterSheet) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          error: 'Chapter sheet not found'
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    const rowIndex = parseInt(videoId.replace('video-', '')) || 1;
    
    if (rowIndex < 2 || rowIndex > chapterSheet.getLastRow()) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          error: 'Video not found'
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    // Get courseName from chapter data
    let courseName = '';
    try {
      const chaptersSheet = spreadsheet.getSheetByName('Chapters');
      if (chaptersSheet) {
        const chaptersData = chaptersSheet.getDataRange().getValues();
        for (let i = 1; i < chaptersData.length; i++) {
          if (parseInt(chaptersData[i][0]) === chapterNumber) {
            // Check if Course Name column exists
            const hasCourseNameColumn = chaptersData[0] && chaptersData[0].length >= 4 && (chaptersData[0][3] === 'Course Name' || typeof chaptersData[0][3] === 'string');
            if (hasCourseNameColumn) {
              courseName = chaptersData[i][3] || '';
            }
            break;
          }
        }
      }
    } catch (e) {
      Logger.log('Note: Could not get course name from chapter: ' + e.toString());
    }

    let finalVideoUrl = existingVideoUrl || videoUrl;
    
    if (videoBase64) {
      finalVideoUrl = uploadToDrive(CHEMISTRY_FOLDER_ID, videoBase64, videoFileName, 'video/mp4', courseName, chapterNumber);
    }

    const data = chapterSheet.getDataRange().getValues();
    const now = new Date();
    
    chapterSheet.getRange(rowIndex, 1, 1, 7).setValues([[
      concept,
      finalVideoUrl,
      data[rowIndex - 1][2] || '',
      videoName || data[rowIndex - 1][3] || '',
      data[rowIndex - 1][4] || '',
      data[rowIndex - 1][5] || now.toISOString(),
      now.toISOString()
    ]]);

    return ContentService
      .createTextOutput(JSON.stringify({
        success: true,
        message: 'Video updated successfully',
        videoUrl: finalVideoUrl
      }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Failed to update video: ' + error.toString()
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function handleDeleteVideo(requestData) {
  const videoId = requestData.videoId || '';
  const chapterNumber = parseInt(requestData.chapterNumber || 1);

  if (!videoId || !chapterNumber) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Video ID and chapter number are required'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  try {
    const spreadsheet = SpreadsheetApp.openById(CHEMISTRY_SHEET_ID);
    const chapterSheetName = `Chapter ${chapterNumber}`;
    const chapterSheet = spreadsheet.getSheetByName(chapterSheetName);
    
    if (!chapterSheet) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          error: 'Chapter sheet not found'
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    const rowIndex = parseInt(videoId.replace('video-', '')) || 1;
    
    if (rowIndex < 2 || rowIndex > chapterSheet.getLastRow()) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          error: 'Video not found'
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    chapterSheet.deleteRow(rowIndex);

    return ContentService
      .createTextOutput(JSON.stringify({
        success: true,
        message: 'Video deleted successfully'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Failed to delete video: ' + error.toString()
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function handleListPDFs(requestData) {
  const chapterNumber = parseInt(requestData.chapterNumber || 1);
  const concept = requestData.concept || '';

  try {
    const spreadsheet = SpreadsheetApp.openById(CHEMISTRY_SHEET_ID);
    const chapterSheetName = `Chapter ${chapterNumber}`;
    const chapterSheet = spreadsheet.getSheetByName(chapterSheetName);
    
    if (!chapterSheet) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: true,
          pdfs: []
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    const pdfs = [];
    const data = chapterSheet.getDataRange().getValues();
    
    for (let i = 1; i < data.length; i++) {
      const conceptType = String(data[i][0] || '').trim();
      const pdfUrl = data[i][2] || '';
      const pdfName = data[i][4] || '';
      // Check if price column exists (new format) or default to 0 (free)
      const pdfPrice = data[i].length > 5 ? parseFloat(data[i][5] || 0) : 0; // Column F: PDF Price
      const createdAt = data[i].length > 6 ? (data[i][6] || '') : (data[i][5] || ''); // Column G or F
      const updatedAt = data[i].length > 7 ? (data[i][7] || '') : (data[i][6] || ''); // Column H or G
      
      if (!concept || conceptType === concept) {
        if (pdfUrl) {
          pdfs.push({
            id: `pdf-${i}`,
            concept: conceptType,
            pdfUrl: pdfUrl,
            pdfName: pdfName,
            price: pdfPrice, // 0 = free, >0 = paid
            createdAt: createdAt,
            updatedAt: updatedAt
          });
        }
      }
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

function handleCreatePDF(requestData) {
  const chapterNumber = parseInt(requestData.chapterNumber || 1);
  const concept = requestData.concept || '';
  const pdfName = requestData.pdfName || '';
  const pdfBase64 = requestData.pdfBase64 || '';
  const pdfFileName = requestData.pdfFileName || 'document.pdf';
  const pdfPrice = parseFloat(requestData.price || 0); // 0 = free, >0 = paid

  if (!chapterNumber || !concept || !CONCEPT_TYPES.includes(concept)) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Chapter number and valid concept are required'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  if (!pdfBase64) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'PDF file is required'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  try {
    const spreadsheet = SpreadsheetApp.openById(CHEMISTRY_SHEET_ID);
    const chapterSheetName = `Chapter ${chapterNumber}`;
    let chapterSheet = spreadsheet.getSheetByName(chapterSheetName);
    
    if (!chapterSheet) {
      chapterSheet = spreadsheet.insertSheet(chapterSheetName);
      // Add headers: Concept Type, Video URL, PDF URL, Video Name, PDF Name, PDF Price, Created At, Updated At
      chapterSheet.appendRow(['Concept Type', 'Video URL', 'PDF URL', 'Video Name', 'PDF Name', 'PDF Price', 'Created At', 'Updated At']);
    }

    // Get courseName from chapter data
    let courseName = '';
    try {
      const chaptersSheet = spreadsheet.getSheetByName('Chapters');
      if (chaptersSheet) {
        const chaptersData = chaptersSheet.getDataRange().getValues();
        for (let i = 1; i < chaptersData.length; i++) {
          if (parseInt(chaptersData[i][0]) === chapterNumber) {
            // Check if Course Name column exists
            const hasCourseNameColumn = chaptersData[0] && chaptersData[0].length >= 4 && (chaptersData[0][3] === 'Course Name' || typeof chaptersData[0][3] === 'string');
            if (hasCourseNameColumn) {
              courseName = chaptersData[i][3] || '';
            }
            break;
          }
        }
      }
    } catch (e) {
      Logger.log('Note: Could not get course name from chapter: ' + e.toString());
    }

    // Upload PDF to Drive with organized structure
    const pdfUrl = uploadPDFToDrive(pdfBase64, pdfFileName, courseName, chapterNumber);

    const now = new Date();
    chapterSheet.appendRow([
      concept,
      '',
      pdfUrl,
      '',
      pdfName || pdfFileName,
      pdfPrice, // PDF Price (0 = free, >0 = paid)
      now.toISOString(),
      now.toISOString()
    ]);

    return ContentService
      .createTextOutput(JSON.stringify({
        success: true,
        message: 'PDF created successfully',
        pdfUrl: pdfUrl
      }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Failed to create PDF: ' + error.toString()
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function handleUpdatePDF(requestData) {
  const pdfId = requestData.pdfId || '';
  const chapterNumber = parseInt(requestData.chapterNumber || 1);
  const concept = requestData.concept || '';
  const pdfName = requestData.pdfName || '';
  const pdfBase64 = requestData.pdfBase64 || '';
  const pdfFileName = requestData.pdfFileName || '';
  const existingPdfUrl = requestData.existingPdfUrl || '';
  const pdfPrice = parseFloat(requestData.price || 0); // 0 = free, >0 = paid

  if (!pdfId || !chapterNumber || !concept) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'PDF ID, chapter number, and concept are required'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  try {
    const spreadsheet = SpreadsheetApp.openById(CHEMISTRY_SHEET_ID);
    const chapterSheetName = `Chapter ${chapterNumber}`;
    const chapterSheet = spreadsheet.getSheetByName(chapterSheetName);
    
    if (!chapterSheet) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          error: 'Chapter sheet not found'
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    const rowIndex = parseInt(pdfId.replace('pdf-', '')) || 1;
    
    if (rowIndex < 2 || rowIndex > chapterSheet.getLastRow()) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          error: 'PDF not found'
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    let finalPdfUrl = existingPdfUrl;
    
    // Get courseName from chapter data
    let courseName = '';
    try {
      const chaptersSheet = spreadsheet.getSheetByName('Chapters');
      if (chaptersSheet) {
        const chaptersData = chaptersSheet.getDataRange().getValues();
        for (let i = 1; i < chaptersData.length; i++) {
          if (parseInt(chaptersData[i][0]) === chapterNumber) {
            // Check if Course Name column exists
            const hasCourseNameColumn = chaptersData[0] && chaptersData[0].length >= 4 && (chaptersData[0][3] === 'Course Name' || typeof chaptersData[0][3] === 'string');
            if (hasCourseNameColumn) {
              courseName = chaptersData[i][3] || '';
            }
            break;
          }
        }
      }
    } catch (e) {
      Logger.log('Note: Could not get course name from chapter: ' + e.toString());
    }

    if (pdfBase64) {
      finalPdfUrl = uploadPDFToDrive(pdfBase64, pdfFileName, courseName, chapterNumber);
    }

    const data = chapterSheet.getDataRange().getValues();
    const now = new Date();
    
    // Check if sheet has price column (new format) or not (old format)
    const hasPriceColumn = data[0] && data[0].length >= 6 && (data[0][5] === 'PDF Price' || typeof data[0][5] === 'number' || data[0][5] === '');
    
    if (hasPriceColumn && data[0].length >= 8) {
      // New format with price column
      chapterSheet.getRange(rowIndex, 1, 1, 8).setValues([[
        concept,
        data[rowIndex - 1][1] || '', // Keep Video URL
        finalPdfUrl,
        data[rowIndex - 1][3] || '', // Keep Video Name
        pdfName || data[rowIndex - 1][4] || '',
        pdfPrice, // PDF Price
        data[rowIndex - 1][6] || now.toISOString(), // Keep Created At
        now.toISOString() // Updated At
      ]]);
    } else {
      // Old format - update to new format
      chapterSheet.getRange(rowIndex, 1, 1, 8).setValues([[
        concept,
        data[rowIndex - 1][1] || '', // Keep Video URL
        finalPdfUrl,
        data[rowIndex - 1][3] || '', // Keep Video Name
        pdfName || data[rowIndex - 1][4] || '',
        pdfPrice, // PDF Price (new column)
        data[rowIndex - 1][5] || now.toISOString(), // Keep Created At
        now.toISOString() // Updated At
      ]]);
    }

    return ContentService
      .createTextOutput(JSON.stringify({
        success: true,
        message: 'PDF updated successfully',
        pdfUrl: finalPdfUrl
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

function handleDeletePDF(requestData) {
  const pdfId = requestData.pdfId || '';
  const chapterNumber = parseInt(requestData.chapterNumber || 1);

  if (!pdfId || !chapterNumber) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'PDF ID and chapter number are required'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  try {
    const spreadsheet = SpreadsheetApp.openById(CHEMISTRY_SHEET_ID);
    const chapterSheetName = `Chapter ${chapterNumber}`;
    const chapterSheet = spreadsheet.getSheetByName(chapterSheetName);
    
    if (!chapterSheet) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          error: 'Chapter sheet not found'
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    const rowIndex = parseInt(pdfId.replace('pdf-', '')) || 1;
    
    if (rowIndex < 2 || rowIndex > chapterSheet.getLastRow()) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          error: 'PDF not found'
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    chapterSheet.getRange(rowIndex, 3, 1, 2).setValues([['', '']]);

    return ContentService
      .createTextOutput(JSON.stringify({
        success: true,
        message: 'PDF deleted successfully'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Failed to delete PDF: ' + error.toString()
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Upload PDF to Google Drive (organized by course and chapter)
 */
function uploadPDFToDrive(base64Data, fileName, courseName, chapterNumber) {
  try {
    // Get organized folder structure
    const folder = getOrCreateOrganizedFolder(courseName || '', chapterNumber || 1, 'pdf');
    
    const blob = Utilities.newBlob(Utilities.base64Decode(base64Data), 'application/pdf', fileName);
    const file = folder.createFile(blob);
    
    // Make file publicly accessible
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    
    const fileId = file.getId();
    return 'https://drive.google.com/uc?export=download&id=' + fileId;
  } catch (error) {
    Logger.log('Error uploading PDF to Drive: ' + error.toString());
    throw error;
  }
}
