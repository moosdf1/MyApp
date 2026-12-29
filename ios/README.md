# Gilded iOS target

This SwiftUI shell embeds the same HTML, CSS, and JavaScript catalog in a `WKWebView`.

## Generate and build on macOS

1. Install Xcode and XcodeGen (`brew install xcodegen`).
2. From the repository root, run `sh ios/prepare-web-assets.sh`.
3. Run `cd ios && xcodegen generate`.
4. Open `ios/Gilded.xcodeproj`, set a unique bundle identifier and your Apple Development team, then build or archive with Xcode.

The manual GitHub Actions workflow builds the app without code signing and uploads `Gilded-unsigned.ipa`. It is only a build artifact, not an installable app. Device installation needs signing with an Apple certificate and a matching provisioning profile. Distribution outside development devices must use an Apple-supported distribution channel.

The catalog's app data and IPA uploads remain local to each device. A shared, publisher-managed catalog still requires a backend and hosted file storage.
