import UIKit
import XCTest

/// The finger outside the game: while the bot in the page plays, this one closes the test ads. scripts/ad-bot.sh starts it.
/// It only ever touches Unity's demo app, which gets nothing but test ads.
final class AdBot: XCTestCase {
    func testClosesAds() {
        let given = ProcessInfo.processInfo.environment
        let app = XCUIApplication(bundleIdentifier: "com.unity3d.levelPlayDemo")
        let end = Date().addingTimeInterval(Double(given["SECONDS"] ?? "") ?? 600)
        let sign = app.images["bot in front"]
        var since: Date?, ads = 0, told = false, looks = 0, look = Date()
        func picture(_ name: String) { if let folder = given["SHOTS"] { try? XCUIScreen.main.screenshot().image.jpegData(compressionQuality: 0.4)?.write(to: URL(fileURLWithPath: "\(folder)/\(name).jpg")) } }
        print("FINGER: ready") // on a rented Mac this takes minutes, so the game waits for the finger
        while let folder = given["SHOTS"], !FileManager.default.fileExists(atPath: "\(folder)/started"), Date() < end { Thread.sleep(forTimeInterval: 0.5) }
        app.activate()
        _ = sign.waitForExistence(timeout: 90) // until then it is the game that loads, not an ad
        while Date() < end {
            if Date() >= look { looks += 1; look = Date().addingTimeInterval(20); picture("look-\(looks)") }
            if app.state != .runningForeground {
                print("FINGER: the ad led out of the app, back to it")
                app.activate()
            }
            let no = app.buttons["Not Now"] // Apple's question for stars
            if no.exists {
                print(sign.exists ? "FINGER: Apple asks for stars" : "FINGER: WRONG: Apple's question for stars on top of an ad")
                Thread.sleep(forTimeInterval: 2)
                picture("stars-1")
                if no.exists { no.tap() }
                Thread.sleep(forTimeInterval: 8) // by then the bot has pressed Continue, and the round goes on
                picture("stars-2")
                if app.buttons["Continue"].exists { print("FINGER: WRONG: the round is still paused 8 seconds after Apple's question") }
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
                picture("ad-\(ads)")
            }
            let close = app.descendants(matching: .any).matching(NSPredicate(format: "label ==[c] 'close' OR label CONTAINS[c] 'close ad' OR identifier CONTAINS[c] 'close'")).firstMatch
            if close.exists, close.isHittable { close.tap() } else {
                let field = app.windows.firstMatch.frame // iPadOS 26 shows the game enlarged in the middle, iPadOS 27 in a window of its own
                let (x, y) = field.width > 500 ? (0.931, 0.0685) : field.minX > 0 ? (0.935, 0.0203) : (0.936, 0.100)
                app.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: field.minX - app.frame.minX + field.width * x, dy: field.height * y)).tap()
            }
            Thread.sleep(forTimeInterval: 3)
        }
        print("FINGER: done, closed \(ads) ads")
    }
}
