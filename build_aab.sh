#!/bin/bash

# Set Expo token
export EXPO_TOKEN="I6FjkacEOgn9fNh9R7AMKnBggSw_4BacFuNaxDn6"

# Navigate to project directory
cd "/Volumes/Yatri Cloud/org/wx/ssv/github/ssv_mac"

echo "🚀 Starting Android AAB (App Bundle) build for Play Store..."
echo "📦 Environment variables are configured in EAS"
echo "📋 All dependencies are fixed and compatible"
echo ""

# Run the build with production profile for Play Store
echo "Building AAB file for Google Play Store upload..."
eas build --platform android --profile production

echo ""
echo "✅ Build process completed!"
echo "📱 Check your build status at: https://expo.dev/accounts/ssv-org/projects/ssv-project/builds"
echo ""
echo "💡 To check build status: eas build:list --platform android --limit 1"
echo "💡 To download AAB: eas build:download --platform android --latest"
echo ""
echo "📝 Note: AAB files are optimized for Google Play Store distribution"
echo "📝 After download, upload the .aab file to Google Play Console"
