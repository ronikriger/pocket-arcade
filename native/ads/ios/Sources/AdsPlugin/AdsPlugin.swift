import Capacitor
import IronSource

/// Ads through Unity LevelPlay. The game asks for one ad of each kind ahead of time and shows it when the moment is right.
@objc(AdsPlugin)
public class AdsPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "AdsPlugin"
    public let jsName = "Ads"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "region", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "start", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "choose", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "load", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "show", returnType: CAPPluginReturnPromise)
    ]
    private var slots: [String: AdSlot] = [:]

    /// Where the phone is at home and which clock it follows. The game uses it to know where people have to be asked first.
    @objc public func region(_ call: CAPPluginCall) {
        call.resolve(["country": Locale.current.region?.identifier ?? "", "zone": TimeZone.current.identifier])
    }

    /// `personal` is the player's answer where the law wants one. Without it nothing is passed on, because nobody was asked.
    @objc public func start(_ call: CAPPluginCall) {
        guard let key = call.getString("key") else { return call.reject("key is needed") }
        DispatchQueue.main.async {
            if let personal = call.getBool("personal") { LPMPrivacySettings.setGDPRConsent(personal) }
            LevelPlay.setMetaDataWithKey("is_child_directed", value: "NO") // the games are not made for children, see PRIVACY.md
            LevelPlay.initWith(LPMInitRequestBuilder(appKey: key).build()) { _, error in
                if let error = error { call.reject(error.localizedDescription, String((error as NSError).code)) } else { call.resolve() }
            }
        }
    }

    /// Somebody changed their mind about ads that are picked for them.
    @objc public func choose(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            LPMPrivacySettings.setGDPRConsent(call.getBool("personal") ?? false)
            call.resolve()
        }
    }

    /// Answers when an ad is ready to be shown, or why there is none.
    @objc public func load(_ call: CAPPluginCall) {
        guard let kind = call.getString("kind"), let unit = call.getString("unit") else { return call.reject("kind and unit are needed") }
        DispatchQueue.main.async {
            let slot = self.slots[kind] ?? AdSlot(unit: unit, rewarded: kind == "rewarded")
            self.slots[kind] = slot
            slot.shown = { [weak self] in self?.notifyListeners("shown", data: ["kind": kind]) }
            slot.load { error in
                if let error = error { call.reject(error.localizedDescription, String((error as NSError).code)) } else { call.resolve() }
            }
        }
    }

    /// Answers when the ad is gone again: `earned` says whether it was watched to the end.
    @objc public func show(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let kind = call.getString("kind"), let slot = self.slots[kind], slot.ready, let screen = self.bridge?.viewController else { return call.reject("no ad is ready") }
            slot.show(on: screen) { earned, error in
                if let error = error { call.reject(error.localizedDescription) } else { call.resolve(["earned": earned]) }
            }
        }
    }
}

/// One place for an ad. It is loaded, shown once, and loaded again.
private class AdSlot: NSObject, LPMInterstitialAdDelegate, LPMRewardedAdDelegate {
    var shown: () -> Void = {}
    private let full: LPMInterstitialAd?, reward: LPMRewardedAd?
    private var loaded: [(Error?) -> Void] = [], closed: ((Bool, Error?) -> Void)?
    private var earned = false

    init(unit: String, rewarded: Bool) {
        full = rewarded ? nil : LPMInterstitialAd(adUnitId: unit)
        reward = rewarded ? LPMRewardedAd(adUnitId: unit) : nil
        super.init()
        full?.setDelegate(self)
        reward?.setDelegate(self)
    }

    var ready: Bool { full?.isAdReady() ?? reward?.isAdReady() ?? false }

    func load(_ done: @escaping (Error?) -> Void) {
        if ready { return done(nil) } // still good: LevelPlay itself knows when an ad is too old
        loaded.append(done)
        if loaded.count > 1 { return } // already on its way
        full?.loadAd()
        reward?.loadAd()
    }

    func show(on screen: UIViewController, _ done: @escaping (Bool, Error?) -> Void) {
        earned = false
        closed = done
        full?.showAd(viewController: screen, placementName: nil)
        reward?.showAd(viewController: screen, placementName: nil)
    }

    private func tell(_ error: Error?) {
        let waiting = loaded
        loaded = []
        waiting.forEach { $0(error) }
    }

    private func finish(_ error: Error?) {
        let done = closed
        closed = nil
        done?(earned, error)
    }

    func didLoadAd(with adInfo: LPMAdInfo) {
        CAPLog.print("ads: \(reward == nil ? "full" : "rewarded") ad from \(adInfo.adNetwork)")
        tell(nil)
    }
    func didFailToLoadAd(withAdUnitId adUnitId: String, error: Error) { tell(error) }
    func didChangeAdInfo(_ adInfo: LPMAdInfo) {}
    func didDisplayAd(with adInfo: LPMAdInfo) { shown() }
    func didFailToDisplayAd(with adInfo: LPMAdInfo, error: Error) { finish(error) }
    func didClickAd(with adInfo: LPMAdInfo) {}
    func didRewardAd(with adInfo: LPMAdInfo, reward: LPMReward) {
        earned = true
        if closing { closing = false; finish(nil) }
    }

    private var closing = false
    /// Some networks tell about the reward only after their ad is gone. Whoever watched it must not lose it.
    func didCloseAd(with adInfo: LPMAdInfo) {
        if reward == nil || earned { return finish(nil) }
        closing = true
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) { [weak self] in
            guard let self = self, self.closing else { return }
            self.closing = false
            self.finish(nil)
        }
    }
}
