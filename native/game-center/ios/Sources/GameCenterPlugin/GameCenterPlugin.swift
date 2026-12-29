import Capacitor
import GameKit
import StoreKit

/// Leaderboard ids are the bundle id plus ".best" or ".daily", so every game finds its own.
@objc(GameCenterPlugin)
public class GameCenterPlugin: CAPPlugin, CAPBridgedPlugin, GKGameCenterControllerDelegate {
    public let identifier = "GameCenterPlugin"
    public let jsName = "GameCenter"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "signIn", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "submit", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "show", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "askForReview", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "covered", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "playing", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "device", returnType: CAPPluginReturnPromise)
    ]
    private var waiting: CAPPluginCall?

    /// The notification centre, the control centre, a call: the game is still on the screen, but nobody can play it. A web page isn't told about that.
    override public func load() {
        for name in [UIScene.willDeactivateNotification, UIApplication.willResignActiveNotification] { // the second one for apps without scenes
            NotificationCenter.default.addObserver(self, selector: #selector(away), name: name, object: nil)
        }
    }

    @objc private func away() {
        CAPLog.print("game: something came in between")
        notifyListeners("away", data: [:])
    }

    @objc public func signIn(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.waiting = call
            // Apple calls this again whenever the player signs in or out, but a call can only be answered once.
            GKLocalPlayer.local.authenticateHandler = { [weak self] screen, _ in
                if let screen = screen {
                    self?.bridge?.viewController?.present(screen, animated: true)
                    return
                }
                self?.waiting?.resolve(["signedIn": GKLocalPlayer.local.isAuthenticated])
                self?.waiting = nil
            }
        }
    }

    @objc public func submit(_ call: CAPPluginCall) {
        guard let board = call.getString("board"), let score = call.getInt("score"), let app = Bundle.main.bundleIdentifier else {
            call.reject("board and score are needed")
            return
        }
        GKLeaderboard.submitScore(score, context: 0, player: GKLocalPlayer.local, leaderboardIDs: ["\(app).\(board)"]) { error in
            if let error = error { call.reject(error.localizedDescription) } else { call.resolve() }
        }
    }

    @objc public func show(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let screen = GKGameCenterViewController(state: .leaderboards)
            screen.gameCenterDelegate = self
            self.bridge?.viewController?.present(screen, animated: true)
            call.resolve()
        }
    }

    public func gameCenterViewControllerDidFinish(_ screen: GKGameCenterViewController) {
        screen.dismiss(animated: true)
    }

    /// Whether something lies over the game right now: a sign-in sheet of Apple's, an ad, the question for stars.
    @objc public func covered(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let stars = self.stars.map { !$0.isHidden && $0.windowScene != nil } ?? false
            call.resolve(["covered": self.bridge?.viewController?.presentedViewController != nil || stars])
        }
    }

    /// An iPad runs the game as an iPhone app in a window. Its own buttons lie at the top left, over whatever is there.
    @objc public func device(_ call: CAPPluginCall) {
        DispatchQueue.main.async { call.resolve(["pad": UIDevice.current.model.hasPrefix("iPad")]) }
    }

    /// While a round is running, a first swipe from the edge belongs to the game. App.swift listens (see scripts/ios.mjs).
    @objc public func playing(_ call: CAPPluginCall) {
        let on = call.getBool("on") ?? false
        DispatchQueue.main.async {
            NotificationCenter.default.post(name: Notification.Name("PocketArcadePlaying"), object: on)
            call.resolve()
        }
    }

    /// Apple's question for stars comes a moment after it was asked for, in a window of its own, or not at all. `covered` tells whether it is there.
    /// The window isn't in the scene's list, it only announces itself (seen on iOS 26.3).
    private weak var stars: UIWindow?
    private var watching: NSObjectProtocol?
    @objc public func askForReview(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.watching = self.watching ?? NotificationCenter.default.addObserver(forName: UIWindow.didBecomeVisibleNotification, object: nil, queue: nil) { [weak self] note in
                if let window = note.object as? UIWindow, String(describing: type(of: window)).contains("Review") { self?.stars = window }
            }
            if let scene = self.bridge?.viewController?.view.window?.windowScene { SKStoreReviewController.requestReview(in: scene) }
            call.resolve()
        }
    }
}
