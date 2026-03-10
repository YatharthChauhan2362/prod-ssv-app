module.exports = {
  expo: {
    name: "Shree Siddhivinayak Classes",
    slug: "ssv-project",
    scheme: "ssvapp",
    version: "1.0.0",
    orientation: "portrait",
    projectId: "2e71ff14-d287-4065-a7d5-82e4e7225d11",
    icon: "./assets/icon.png",
    userInterfaceStyle: "light",
    splash: {
      image: "./assets/ssv.jpg",
      resizeMode: "contain",
      backgroundColor: "#ffffff"
    },
    ios: {
      supportsTablet: true
    },
    android: {
      package: "com.ssv.classes",
      versionCode: 15,
      adaptiveIcon: {
        foregroundImage: "./assets/icon.png",
        backgroundColor: "#4E87FF"
      },
      gradleProperties: {
        "android.useAndroidX": "true",
        "android.enableJetifier": "true"
      }
    },
    web: {
      favicon: "./assets/favicon.png"
    },
    extra: {
      youtubeApiKey: "AIzaSyDZ9Gd5mvqUix9TK3G9h5pc6XaPCem2w_I",
      openRouterApiKey: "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",
      supabaseUrl: "https://eyadwtbgirerseuyiyjh.supabase.co",
      supabaseAnonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImV5YWR3dGJnaXJlcnNldXlpeWpoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE5OTkzMjQsImV4cCI6MjA3NzU3NTMyNH0.oITO3oaoadHFU191yROPvvTbU1I-Dz5BDWCzl_Cw8pY",
      supabaseServiceRoleKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImV5YWR3dGJnaXJlcnNldXlpeWpoIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MTk5OTMyNCwiZXhwIjoyMDc3NTc1MzI0fQ.Cfr_G02gVhnCwKZewoQ1lycUKduy4DfSQWClyXC4RVE",
      eas: {
        projectId: "2e71ff14-d287-4065-a7d5-82e4e7225d11"
      }
    },
    plugins: [
      "expo-video",
      "@react-native-community/datetimepicker"
    ]
  }
};
