# Google Drive Setup for Public Video Access

## Problem
Videos uploaded to Google Drive are private by default, so students cannot access them.

## Solution
Make the Drive folders and files publicly accessible (view-only).

## Manual Setup Steps

### 1. Make Drive Folders Public

For each subject folder, follow these steps:

#### Physics Folder
1. Go to: https://drive.google.com/drive/folders/1fX2z9HF297DgtnHedFMz6MzJ6cnjVB4g
2. Right-click on the folder
3. Click "Share"
4. Click "Change" next to "Restricted"
5. Select "Anyone with the link"
6. Set permission to "Viewer"
7. Click "Done"

#### Mathematics Folder
1. Go to: https://drive.google.com/drive/folders/1MrS7axEPV3NY5N3dqAzAPFxsFCRtTGKc
2. Follow the same steps as above

#### Chemistry Folder
1. Go to: https://drive.google.com/drive/folders/1-6BfBZOQKzGLKWzcbyqJyhyROXsU2hc6
2. Follow the same steps as above

### 2. Verify Folder Access

After making folders public:
- The folder should show a "Link" icon indicating it's shared
- Anyone with the link can view files in the folder
- Files uploaded via the script will automatically be made public

## Automatic Sharing

The Google Apps Script (`courses.gs` and `pdfs.gs`) will automatically:
- Set each uploaded file to "Anyone with the link" → "Viewer"
- Attempt to set parent folders to public (if permissions allow)

However, it's recommended to manually set the folders to public first to ensure all files are accessible.

## Video URL Format

Videos uploaded will have URLs in this format:
```
https://drive.google.com/file/d/FILE_ID/view
```

This URL allows anyone with the link to view the video without authentication.

## PDF URL Format

PDFs uploaded will have direct download URLs:
```
https://drive.google.com/uc?export=download&id=FILE_ID
```

This allows students to download PDFs directly.

## Troubleshooting

### Students can't access videos
1. Check if the folder is set to "Anyone with the link"
2. Check if individual files are set to "Anyone with the link"
3. Verify the file URL format is correct
4. Try accessing the URL in an incognito/private browser window

### Script can't set folder sharing
- The script may not have permission to change folder sharing
- Manually set the folder to public (see steps above)
- The script will still make individual files public

### Videos not playing in app
- Ensure you're using the correct URL format
- For React Native video players, you may need to use the preview URL:
  `https://drive.google.com/file/d/FILE_ID/preview`
- Or convert to a direct download link for better compatibility
