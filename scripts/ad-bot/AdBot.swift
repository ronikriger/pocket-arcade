import XCTest

/// The finger outside the game: while the bot in the page plays, this one closes the test ads. scripts/ad-bot.sh starts it.
/// It only ever touches Unity's demo app, which gets nothing but test ads.
final class AdBot: XCTestCase {
    func testClosesAds() {
        let given = ProcessInfo.processInfo.environment
        let app = XCUIApplication(bundleIdentifier: "com.unity3d.levelPlayDemo")
        let end = Date().addingTimeInterval(Double(given["SECONDS"] ?? "") ?? 600)
        let sign = app.images["bot in front"]
        var since: Date?, ads = 0, told = false
        app.activate()
        while Date() < end {
            if app.state != .runningForeground {
                print("FINGER: the ad led out of the app, back to it")
                app.activate()
            }
            let no = app.buttons["Not Now"] // Apple's question for stars
            if no.exists {
                print(sign.exists ? "FINGER: Apple asks for stars" : "FINGER: WRONG: Apple's question for stars on top of an ad")
                Thread.sleep(forTimeInterval: 2)
                if no.exists { no.tap() }
                Thread.sleep(forTimeInterval: 1)
                continue
            }
            if sign.exists {
                if let from = since { print("FINGER: ad \(ads) is gone after \(Int(Date().timeIntervalSince(from))) s"); since = nil }
                Thread.sleep(forTimeInterval: 1.5)
                continue
            }
            if since == nil { since = Date(); ads += 1; told = false; print("FINGER: ad \(ads) is up") }
            let up = Date().timeIntervalSince(since!)
            if up < 6 { Thread.sleep(forTimeInterval: 1); continue }
            if !told {
                told = true
                if ads < 4 { print("FINGER: what the ad shows:\n\(app.debugDescription.prefix(6000))") }
                if let folder = given["SHOTS"] { try? XCUIScreen.main.screenshot().pngRepresentation.write(to: URL(fileURLWithPath: "\(folder)/ad-\(ads).png")) }
            }
            let close = app.descendants(matching: .any).matching(NSPredicate(format: "label ==[c] 'close' OR label CONTAINS[c] 'close ad' OR identifier CONTAINS[c] 'close'")).firstMatch
            if close.exists, close.isHittable { close.tap() } else {
                let field = app.windows.firstMatch.frame, pad = field.minX > 0 // an iPad shows the game in the middle
                app.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: field.minX - app.frame.minX + field.width * (pad ? 0.931 : 0.936), dy: field.height * (pad ? 0.0685 : 0.100))).tap()
            }
            Thread.sleep(forTimeInterval: 3)
        }
        print("FINGER: done, closed \(ads) ads")
    }
}
