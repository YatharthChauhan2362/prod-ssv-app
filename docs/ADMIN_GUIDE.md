# SSV Learning App - Admin Guide

Welcome to the SSV Classes Admin Panel! This guide will help you manage courses, PDFs, users, and analytics effectively.

## 🔐 Admin Access

### Logging In
1. Open the app and tap **"Admin Login"**
2. Enter your admin credentials
3. You'll be redirected to the Admin Dashboard

### Admin Dashboard
The dashboard provides:
- **Quick Stats**: Total users, courses, videos, PDFs
- **User Analytics**: Breakdown by standard
- **Fast Loading**: Analytics load instantly from cache
- **Navigation**: Access all admin features

---

## 📊 Analytics & Dashboard

### Viewing Analytics
1. From Admin Dashboard, view:
   - **Total Users**: Number of registered students
   - **Total Purchased**: Number of course purchases
   - **Total Courses**: Available courses across all subjects
   - **Total Videos**: Total video content
   - **Total PDFs**: Available PDF notes
   - **Users by Standard**: Breakdown of users by grade (11, 12)

### Features
- **Instant Loading**: Analytics load immediately from cache
- **Background Refresh**: Fresh data updates automatically
- **Standard Filter**: Filter analytics by standard
- **Pull to Refresh**: Swipe down to manually refresh

---

## 📚 Course Management

### Viewing Courses
1. Navigate to **"Courses"** from the admin menu
2. View all courses across Physics, Chemistry, and Mathematics
3. Courses are organized by:
   - Subject
   - Concept (THEORY GM, PDF, NEET DPP, CONCEPT BOOSTER)
   - Standard (11, 12)

### Adding a New Course
1. Tap **"Add Course"** button
2. Fill in the details:
   - **Subject**: Physics, Chemistry, or Mathematics
   - **Standard**: 11 or 12
   - **Chapter Name**: Name of the chapter
   - **Video Name**: Name of the video (optional)
   - **Concept**: Select from available concepts
   - **Price**: Set course price (0 for free)
   - **Thumbnail**: Upload a 16:9 thumbnail image
   - **Video**: Upload or link video URL
3. Tap **"Save"** to create the course
4. A notification will be sent to relevant users

### Editing a Course
1. Find the course in the list
2. Tap the **"Edit"** button
3. Modify any fields:
   - Update text fields (name, price, etc.)
   - Keep existing thumbnail/video or upload new ones
   - Preview existing thumbnail before replacing
4. Tap **"Save"** to update
5. Changes are reflected immediately

### Deleting a Course
1. Find the course in the list
2. Tap the **"Delete"** button
3. Confirm deletion
4. Course is permanently removed

### Course Features
- **Fast Loading**: Courses load instantly from cache
- **Thumbnail Preview**: See thumbnail previews in edit mode
- **Parallel Loading**: All subjects load simultaneously for speed
- **Background Updates**: Fresh course data updates automatically

---

## 📄 PDF Management

### Viewing PDFs
1. Navigate to **"PDFs"** from the admin menu
2. View all PDFs organized by:
   - Subject (Physics, Chemistry, Mathematics)
   - Standard (11, 12)
3. See PDF name, subject, and upload date

### Adding a New PDF
1. Tap **"Add PDF"** button
2. Fill in the details:
   - **Subject**: Physics, Chemistry, or Mathematics
   - **Standard**: 11 or 12
   - **PDF Name**: Name of the PDF
   - **File**: Select PDF file from device
3. Tap **"Upload"** to add the PDF
4. A notification will be sent to relevant users

### Editing a PDF
1. Find the PDF in the list
2. Tap the **"Edit"** button
3. Update PDF name or upload a new file
4. Tap **"Save"** to update
5. Changes are reflected immediately

### Deleting a PDF
1. Find the PDF in the list
2. Tap the **"Delete"** button
3. Confirm deletion
4. PDF is permanently removed

### PDF Features
- **Fast Loading**: PDFs load instantly from cache
- **Parallel Loading**: All subjects load simultaneously
- **Background Updates**: Fresh PDF data updates automatically
- **No Duplicates**: System prevents duplicate entries

---

## 👥 User Management

### Viewing Users
1. Navigate to **"Users"** from the admin menu
2. View all registered users with:
   - Student ID
   - Name
   - Email
   - Phone
   - State & District
   - Standard
   - Registration Date
   - Free Access Status

### User Features
- **Search**: Search users by name, email, or student ID
- **Filter by Standard**: Filter users by standard (11, 12)
- **Fast Loading**: Users load instantly from cache
- **Background Updates**: Fresh user data updates automatically

### User Actions
- **View Details**: Tap a user to view full details
- **Delete User**: Remove user account (with confirmation)
- **Edit Access**: Modify user's free access status

---

## 🔴 Live Sessions Management

### Viewing Live Sessions
1. Navigate to **"Live Sessions"** from the admin menu
2. View all scheduled live streams
3. See session details:
   - Title
   - Subject
   - Scheduled Date & Time
   - Thumbnail
   - YouTube Link

### Adding a Live Session
1. Tap **"Add Session"** button
2. Fill in the details:
   - **Title**: Session title
   - **Subject**: Physics, Chemistry, or Mathematics
   - **Date**: Select date
   - **Start Time**: Select start time
   - **Thumbnail URL**: Link to thumbnail image
   - **YouTube Video ID**: YouTube video ID
3. Tap **"Save"** to schedule

### Managing Sessions
- **Edit**: Modify session details
- **Delete**: Remove scheduled session
- **Sync**: Sync with YouTube for automatic updates

### Live Session Features
- **Fast Loading**: Sessions load instantly from cache
- **Thumbnail Caching**: Thumbnails load instantly after first view
- **Background Updates**: Fresh session data updates automatically

---

## 🎨 Image & Thumbnail Management

### Thumbnail Best Practices
- **Aspect Ratio**: Use 16:9 aspect ratio for course thumbnails
- **Image Caching**: Thumbnails are automatically cached for fast loading
- **Preview**: Always preview thumbnails before saving
- **Quality**: Use high-quality images (recommended: 1920x1080 or higher)

### Image Features
- **Instant Display**: Thumbnails load instantly from cache
- **Automatic Caching**: Images are cached automatically
- **Preview Mode**: See existing thumbnails in edit mode
- **Error Handling**: Failed images show placeholder

---

## ⚡ Performance & Optimization

### Fast Loading Features
All admin pages now feature:
- **Instant Display**: Content loads immediately from cache
- **Background Refresh**: Fresh data updates automatically
- **Parallel Loading**: Multiple API calls run simultaneously
- **Smart Caching**: Data persists across app sessions

### Cached Data
The following data is cached for instant loading:
- **Analytics**: Dashboard statistics
- **Courses**: All course listings
- **PDFs**: All PDF listings
- **Users**: User database
- **Live Sessions**: Scheduled sessions
- **Thumbnails**: Course and session images

### Manual Refresh
- **Pull to Refresh**: Swipe down on any list to refresh
- **Auto Refresh**: Data refreshes automatically in background
- **Cache Invalidation**: Cache updates when data changes

---

## 🔔 Notifications

### Creating Notifications
Notifications are automatically created when:
- **New Course Added**: Users matching the standard receive notification
- **New PDF Uploaded**: Users matching the standard receive notification
- **Course Updated**: Relevant users are notified

### Notification Management
- Notifications are sent automatically
- Users see notifications instantly
- Notifications are cached for fast loading

---

## 🛠️ Best Practices

### Course Management
1. **Organize by Concept**: Use consistent concept names
2. **Set Appropriate Prices**: Free courses should have price = 0
3. **Upload Quality Thumbnails**: Use 16:9 aspect ratio, high resolution
4. **Test Videos**: Verify video URLs before saving
5. **Standard Filtering**: Always set the correct standard

### PDF Management
1. **Clear Naming**: Use descriptive PDF names
2. **Correct Subject**: Ensure PDFs are in the right subject
3. **Standard Assignment**: Always assign correct standard
4. **File Size**: Keep PDFs optimized for mobile viewing

### User Management
1. **Verify Information**: Check user details before approving
2. **Free Access**: Use registration codes for free access
3. **Data Privacy**: Handle user data securely
4. **Regular Cleanup**: Remove inactive accounts periodically

### Performance Tips
1. **Use Caching**: Let the app cache data for faster loading
2. **Batch Operations**: Add multiple items in one session
3. **Refresh When Needed**: Use pull-to-refresh for fresh data
4. **Monitor Analytics**: Check dashboard regularly for insights

---

## 🔐 Security

### Admin Account Security
- **Strong Password**: Use a strong, unique password
- **Logout**: Always logout when done
- **Session Management**: Sessions expire automatically
- **Access Control**: Only authorized admins can access

### Data Protection
- **User Privacy**: Protect user information
- **Secure Uploads**: Files are uploaded securely
- **Backup**: Regular backups are recommended
- **Audit Trail**: Track changes and updates

---

## 📞 Support & Troubleshooting

### Common Issues

**Slow Loading?**
- Data is cached, so first load may take a moment
- Subsequent loads are instant
- Use pull-to-refresh for fresh data

**Images Not Loading?**
- Check image URLs are valid
- Ensure images are publicly accessible
- Images are cached automatically

**Data Not Updating?**
- Use pull-to-refresh to force update
- Check internet connection
- Cache updates automatically in background

### Getting Help
- **Check Logs**: Review console logs for errors
- **Test Connectivity**: Verify API endpoints are accessible
- **Clear Cache**: Restart app to clear cache if needed
- **Contact Support**: Reach out for technical assistance

---

## 🎓 Feature Summary

✅ **Fast Loading**: All pages load instantly from cache  
✅ **Course Management**: Add, edit, delete courses easily  
✅ **PDF Management**: Upload and manage study materials  
✅ **User Management**: View and manage user accounts  
✅ **Analytics Dashboard**: Track app usage and statistics  
✅ **Live Sessions**: Schedule and manage live streams  
✅ **Image Caching**: Thumbnails load instantly  
✅ **Background Updates**: Fresh data updates automatically  
✅ **Parallel Loading**: Multiple operations run simultaneously  
✅ **Smart Caching**: Data persists across sessions  
✅ **Reviews Management**: View and manage student reviews  
✅ **AI Features**: AI chatbot and study plan features available to users  

---

## 🆕 Recent Updates

### User-Facing Features (January 2025)
- **AI Integration**: Added SSV AI Chatbot and AI Study Plan Generator
- **Reviews System**: Students can view and submit reviews
- **PDF Zoom**: Enhanced PDF viewer with zoom in/out controls
- **Navigation Improvements**: New AI tab in bottom navigation
- **UI Consistency**: Unified header design across all screens
- **Quick Access**: Enhanced Quick Access section on Home screen

### Technical Improvements
- **Home Stack Navigator**: Improved navigation structure
- **Better Tab Highlighting**: Enhanced bottom tab navigation
- **Performance**: Continued optimization for faster loading
- **Error Handling**: Improved error handling and user feedback

---

**Last Updated**: January 2025

For the latest admin features and updates, keep the app updated!
