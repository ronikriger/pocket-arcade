// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "PaGameCenter",
    platforms: [.iOS(.v16)],
    products: [
        .library(name: "PaGameCenter", targets: ["GameCenterPlugin"])
    ],
    dependencies: [
        .package(url: "https://github.com/ionic-team/capacitor-swift-pm.git", from: "9.0.0")
    ],
    targets: [
        .target(
            name: "GameCenterPlugin",
            dependencies: [
                .product(name: "Capacitor", package: "capacitor-swift-pm")
            ],
            path: "ios/Sources/GameCenterPlugin")
    ]
)
