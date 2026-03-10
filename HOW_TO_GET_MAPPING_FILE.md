# How to Get and Upload Deobfuscation File (mapping.txt)

## For Expo/EAS Builds

When you build with EAS, the mapping file is automatically generated. Here's how to get it:

### Step 1: After Build Completes

1. Check your build status:
   ```bash
   eas build:list --platform android --limit 1
   ```

2. Download the build artifacts:
   ```bash
   eas build:download --platform android --latest
   ```

### Step 2: Extract Mapping File

The mapping file will be in the downloaded build folder:
- Look for `mapping.txt` in the build artifacts
- Or check the build logs for the mapping file location

### Step 3: Upload to Play Console

1. Go to Google Play Console
2. Navigate to your app → Release → Production (or Testing)
3. Find the release with version code 15
4. Click on "Upload deobfuscation file"
5. Upload the `mapping.txt` file

## Alternative: Download from EAS Build Page

1. Go to: https://expo.dev/accounts/ssv-org/projects/ssv-project/builds
2. Find your latest production build
3. Download the build artifacts
4. Extract `mapping.txt` from the downloaded files
5. Upload to Play Console

## Note

- R8/ProGuard is automatically enabled for production builds in Expo
- The mapping file is essential for debugging crashes and ANRs
- Always keep your mapping files for each version code
