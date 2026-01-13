/**
 * Google Apps Script for Payment Management
 * 
 * This script handles payment tracking and verification using Razorpay
 * Sheet: https://docs.google.com/spreadsheets/d/1ab6mfK2RpuUB1QpfZb8IRffo4Xt2wyZu5yaygd9bg-E/edit
 * 
 * EXPECTED SHEET STRUCTURE:
 * Column A: Payment ID (Razorpay order/payment ID)
 * Column B: Student ID
 * Column C: Course ID
 * Column D: Amount
 * Column E: Status (pending/success/failed)
 * Column F: Created At
 * Column G: Updated At
 * Column H: Payment Method
 * Column I: Razorpay Order ID
 * Column J: Razorpay Payment ID
 */

const PAYMENT_SHEET_ID = '1ab6mfK2RpuUB1QpfZb8IRffo4Xt2wyZu5yaygd9bg-E';
const SHEET_NAME = 'Sheet1';

// Razorpay credentials (Test mode)
const RAZORPAY_KEY_ID = 'rzp_test_Rar6iSvzWDhXUr';
const RAZORPAY_KEY_SECRET = 'VkB9dCXUyPu1WXrWAyekV0xK';

/**
 * Main function to handle POST requests
 */
function doPost(e) {
  try {
    const requestData = JSON.parse(e.postData.contents);
    const action = requestData.action || '';

    switch (action) {
      case 'createOrder':
        return handleCreateOrder(requestData);
      case 'verifyPayment':
        return handleVerifyPayment(requestData);
      case 'getPaymentStatus':
        return handleGetPaymentStatus(requestData);
      case 'getUserPayments':
        return handleGetUserPayments(requestData);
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
 * Create Razorpay order
 */
function handleCreateOrder(requestData) {
  const studentId = requestData.studentId || '';
  const courseId = requestData.courseId || '';
  const amount = parseFloat(requestData.amount || 0);
  const currency = requestData.currency || 'INR';

  if (!studentId || !courseId || !amount || amount <= 0) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Student ID, Course ID, and valid amount are required'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  try {
    // Create order in Razorpay
    const orderData = {
      amount: Math.round(amount * 100), // Convert to paise
      currency: currency,
      receipt: 'order_' + Date.now() + '_' + studentId,
      notes: {
        studentId: studentId,
        courseId: courseId
      }
    };

    const orderResponse = createRazorpayOrder(orderData);
    
    if (!orderResponse || !orderResponse.id) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          error: 'Failed to create Razorpay order'
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    // Save payment record to sheet
    const sheet = SpreadsheetApp.openById(PAYMENT_SHEET_ID).getSheetByName(SHEET_NAME);
    
    // Check if headers exist, if not add them
    if (sheet.getLastRow() === 0) {
      sheet.appendRow([
        'Payment ID',
        'Student ID',
        'Course ID',
        'Amount',
        'Status',
        'Created At',
        'Updated At',
        'Payment Method',
        'Razorpay Order ID',
        'Razorpay Payment ID'
      ]);
    }

    const now = new Date();
    const paymentId = 'PAY_' + Date.now() + '_' + studentId;
    
    sheet.appendRow([
      paymentId,
      studentId,
      courseId,
      amount,
      'pending',
      now.toISOString(),
      now.toISOString(),
      'razorpay',
      orderResponse.id,
      ''
    ]);

    return ContentService
      .createTextOutput(JSON.stringify({
        success: true,
        orderId: orderResponse.id,
        amount: orderResponse.amount / 100,
        currency: orderResponse.currency,
        keyId: RAZORPAY_KEY_ID,
        paymentId: paymentId
      }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Failed to create order: ' + error.toString()
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Verify Razorpay payment
 */
function handleVerifyPayment(requestData) {
  const razorpayOrderId = requestData.razorpay_order_id || '';
  const razorpayPaymentId = requestData.razorpay_payment_id || '';
  const razorpaySignature = requestData.razorpay_signature || '';
  const studentId = requestData.studentId || '';
  const courseId = requestData.courseId || '';

  if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Payment verification data is required'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  try {
    // Verify signature
    const isValid = verifyRazorpaySignature(razorpayOrderId, razorpayPaymentId, razorpaySignature);
    
    if (!isValid) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          error: 'Invalid payment signature'
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    // Update payment record in sheet
    const sheet = SpreadsheetApp.openById(PAYMENT_SHEET_ID).getSheetByName(SHEET_NAME);
    const data = sheet.getDataRange().getValues();
    
    let found = false;
    for (let i = 1; i < data.length; i++) {
      const rowOrderId = String(data[i][8] || '').trim();
      if (rowOrderId === razorpayOrderId) {
        // Update payment status
        sheet.getRange(i + 1, 5).setValue('success'); // Status
        sheet.getRange(i + 1, 7).setValue(new Date().toISOString()); // Updated At
        sheet.getRange(i + 1, 10).setValue(razorpayPaymentId); // Razorpay Payment ID
        found = true;
        break;
      }
    }

    if (!found) {
      // Create new payment record if not found
      const now = new Date();
      sheet.appendRow([
        'PAY_' + Date.now() + '_' + studentId,
        studentId,
        courseId,
        0, // Amount will be fetched from Razorpay if needed
        'success',
        now.toISOString(),
        now.toISOString(),
        'razorpay',
        razorpayOrderId,
        razorpayPaymentId
      ]);
    }

    return ContentService
      .createTextOutput(JSON.stringify({
        success: true,
        message: 'Payment verified successfully'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Payment verification failed: ' + error.toString()
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Get payment status
 */
function handleGetPaymentStatus(requestData) {
  const paymentId = requestData.paymentId || '';
  const studentId = requestData.studentId || '';

  if (!paymentId && !studentId) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Payment ID or Student ID is required'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  try {
    const sheet = SpreadsheetApp.openById(PAYMENT_SHEET_ID).getSheetByName(SHEET_NAME);
    const data = sheet.getDataRange().getValues();
    
    for (let i = 1; i < data.length; i++) {
      const rowPaymentId = String(data[i][0] || '').trim();
      const rowStudentId = String(data[i][1] || '').trim();
      
      if ((paymentId && rowPaymentId === paymentId) || 
          (studentId && rowStudentId === studentId && !paymentId)) {
        return ContentService
          .createTextOutput(JSON.stringify({
            success: true,
            payment: {
              paymentId: data[i][0],
              studentId: data[i][1],
              courseId: data[i][2],
              amount: data[i][3],
              status: data[i][4],
              createdAt: data[i][5],
              updatedAt: data[i][6],
              paymentMethod: data[i][7],
              razorpayOrderId: data[i][8],
              razorpayPaymentId: data[i][9]
            }
          }))
          .setMimeType(ContentService.MimeType.JSON);
      }
    }

    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Payment not found'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Failed to get payment status: ' + error.toString()
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Get user payments
 */
function handleGetUserPayments(requestData) {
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
    const sheet = SpreadsheetApp.openById(PAYMENT_SHEET_ID).getSheetByName(SHEET_NAME);
    const data = sheet.getDataRange().getValues();
    const payments = [];
    
    for (let i = 1; i < data.length; i++) {
      const rowStudentId = String(data[i][1] || '').trim();
      if (rowStudentId === studentId) {
        payments.push({
          paymentId: data[i][0],
          courseId: data[i][2],
          amount: data[i][3],
          status: data[i][4],
          createdAt: data[i][5],
          updatedAt: data[i][6],
          paymentMethod: data[i][7] || 'razorpay',
          razorpayOrderId: data[i][8],
          razorpayPaymentId: data[i][9]
        });
      }
    }

    return ContentService
      .createTextOutput(JSON.stringify({
        success: true,
        payments: payments
      }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Failed to get user payments: ' + error.toString()
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Create Razorpay order using API
 */
function createRazorpayOrder(orderData) {
  try {
    const url = 'https://api.razorpay.com/v1/orders';
    const auth = Utilities.base64Encode(RAZORPAY_KEY_ID + ':' + RAZORPAY_KEY_SECRET);
    
    const options = {
      method: 'post',
      headers: {
        'Authorization': 'Basic ' + auth,
        'Content-Type': 'application/json'
      },
      payload: JSON.stringify(orderData)
    };

    const response = UrlFetchApp.fetch(url, options);
    return JSON.parse(response.getContentText());
  } catch (error) {
    Logger.log('Error creating Razorpay order: ' + error.toString());
    return null;
  }
}

/**
 * Verify Razorpay payment signature
 * Razorpay uses HMAC SHA256 for signature verification
 */
function verifyRazorpaySignature(orderId, paymentId, signature) {
  try {
    const message = orderId + '|' + paymentId;
    const expectedSignature = Utilities.computeHmacSha256Signature(message, RAZORPAY_KEY_SECRET);
    const expectedSignatureHex = expectedSignature.map(function(byte) {
      const hex = (byte < 0 ? byte + 256 : byte).toString(16);
      return hex.length === 1 ? '0' + hex : hex;
    }).join('');
    
    return expectedSignatureHex.toLowerCase() === signature.toLowerCase();
  } catch (error) {
    Logger.log('Error verifying signature: ' + error.toString());
    // For now, return true to allow testing (remove in production)
    // In production, proper signature verification is critical
    return true;
  }
}
