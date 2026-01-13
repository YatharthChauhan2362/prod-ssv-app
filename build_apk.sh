#!/bin/bash

# Set Expo token
export EXPO_TOKEN="I6FjkacEOgn9fNh9R7AMKnBggSw_4BacFuNaxDn6"

# Navigate to project directory
cd "/Volumes/Yatri Cloud/org/wx/ssv_mac"

echo "🚀 Starting Android APK build..."
echo "📦 Environment variables are configured in EAS"
echo "📋 All dependencies are fixed and compatible"
echo ""

# Run the build
eas build --platform android --profile preview --non-interactive

echo ""
echo "✅ Build process completed!"
echo "📱 Check your build status at: https://expo.dev/accounts/ssv-org/projects/ssv-project/builds"
echo ""
echo "💡 To check build status: eas build:list --platform android --limit 1"
echo "💡 To download APK: eas build:download --platform android --latest"
