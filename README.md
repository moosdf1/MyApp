# Gilded — Independent App Catalog

A responsive, dark-first app catalog inspired by the attached reference. The current version is a self-contained browser app: publish app metadata, icons, screenshots, IPA files, and optional iOS install manifest URLs; then search, filter, favorite, edit, inspect, and download catalog entries.

## Run locally

Open `index.html` in a modern browser, or serve this directory over HTTP (for example, `python3 -m http.server 8000`) and visit `http://localhost:8000`.

App records and uploaded files are stored in that browser's IndexedDB. They are not uploaded to a shared server, so this is a working local prototype—not a multi-user hosted store. To publish a catalog for other people, the next step is a backend with authentication, durable file/object storage, and a public HTTPS catalog/API.

## iOS app

The `ios/` target wraps the same catalog UI in a native SwiftUI app. On macOS with Xcode, install XcodeGen, run `sh ios/prepare-web-assets.sh`, then run `cd ios && xcodegen generate` and build the `Gilded` scheme. The **Build Gilded iOS IPA** GitHub Actions workflow can also be started manually; it publishes an unsigned IPA artifact.

An unsigned IPA is not installable on iOS. To install or distribute it, set a unique bundle identifier and sign the app with an Apple-issued certificate and matching provisioning profile using Xcode. This Linux workspace has no Xcode or signing identity, so it cannot produce that signed IPA itself.

## iOS distribution

This app does not bypass Apple's signing or distribution rules. Installing an IPA requires a properly signed app and an Apple-supported distribution method. The optional **Install manifest URL** launches the iOS `itms-services` flow; for it to work, the manifest and IPA must be hosted over HTTPS and satisfy Apple's requirements. Otherwise users can download the IPA file, but iOS will not install it as an ordinary web download.