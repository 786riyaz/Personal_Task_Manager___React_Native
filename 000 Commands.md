npm i 
npx expo start
npx eas-cli build -p android --profile preview


For later updates, you only need to publish a new APK, with these steps:
    Raise version in app.config.js (for example 1.3.2). Renaming the APK file doesn't count.
    Commit and build with EAS.
    Create a release with the matching tag (v1.3.2), attach the APK and mark it Latest.