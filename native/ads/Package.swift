// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "PaAds",
    platforms: [.iOS(.v16)],
    products: [
        .library(name: "PaAds", targets: ["AdsPlugin"])
    ],
    dependencies: [
        .package(url: "https://github.com/ionic-team/capacitor-swift-pm.git", from: "9.0.0"),
        // LevelPlay lets the ad networks bid against each other. One more network is one more adapter here,
        // from https://github.com/ironsource-mobile, and its switch in the LevelPlay dashboard.
        .package(url: "https://github.com/ironsource-mobile/LevelPlay-Swift-Package", exact: "9.8.0"),
        .package(url: "https://github.com/ironsource-mobile/LevelPlay-UnityAds-Adapter-Swift-Package", exact: "5.14.0")
    ],
    targets: [
        .target(
            name: "AdsPlugin",
            dependencies: [
                .product(name: "Capacitor", package: "capacitor-swift-pm"),
                .product(name: "UnityMediationSDK", package: "LevelPlay-Swift-Package"),
                .product(name: "UnityAdsAdapter", package: "LevelPlay-UnityAds-Adapter-Swift-Package")
            ],
            path: "ios/Sources/AdsPlugin")
    ]
)
