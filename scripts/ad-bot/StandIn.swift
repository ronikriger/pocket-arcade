import UIKit

// Ads of our own for test builds. Unity's public test ads came from the ironSource Exchange, which was shut down on December 31, 2026.
// scripts/ios.mjs puts this file into a copy of our plugin, only with PA_TESTADS, and there it takes the place of LevelPlay's own classes.
// So everything of ours runs as it does for players: loading, showing, closing, the reward. Only the ad and LevelPlay's part are pretended.
// Like real ones they aren't always well-behaved: every fifth load finds nothing, every second reward comes after the ad is gone,
// and every sixth ad can't be shown.
public final class StandInInfo: NSObject { let adNetwork = "a stand-in" }
public final class StandInReward: NSObject {}

@objc protocol StandInDelegate: AnyObject {
    func didLoadAd(with adInfo: StandInInfo)
    func didFailToLoadAd(withAdUnitId adUnitId: String, error: Error)
    func didDisplayAd(with adInfo: StandInInfo)
    func didFailToDisplayAd(with adInfo: StandInInfo, error: Error)
    func didCloseAd(with adInfo: StandInInfo)
    @objc optional func didRewardAd(with adInfo: StandInInfo, reward: StandInReward)
}

class StandInAd: NSObject {
    private let unit: String
    fileprivate var rewarded: Bool { false }
    private weak var delegate: StandInDelegate?
    private var full = false, loads = 0, shows = 0
    init(adUnitId: String) { unit = adUnitId }
    func setDelegate(_ one: StandInDelegate) { delegate = one }
    func isAdReady() -> Bool { full }

    func loadAd() {
        loads += 1
        let empty = loads % 5 == 0
        DispatchQueue.main.asyncAfter(deadline: .now() + 1) { [self] in
            if empty { return delegate?.didFailToLoadAd(withAdUnitId: unit, error: StandInAd.trouble("No fill, as it happens")) ?? () }
            full = true
            delegate?.didLoadAd(with: StandInInfo())
        }
    }

    func showAd(viewController: UIViewController, placementName: String?) {
        shows += 1
        full = false
        if shows % 6 == 0 { delegate?.didFailToDisplayAd(with: StandInInfo(), error: StandInAd.trouble("Can't be shown, as it happens")); return }
        let late = shows % 2 == 0, page = StandInPage()
        page.words = rewarded ? "Stand-in ad with a reward" : "Stand-in ad"
        page.watched = { [self] in if rewarded && !late { delegate?.didRewardAd?(with: StandInInfo(), reward: StandInReward()) } }
        page.gone = { [self] in
            delegate?.didCloseAd(with: StandInInfo())
            if rewarded && late { DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) { self.delegate?.didRewardAd?(with: StandInInfo(), reward: StandInReward()) } }
        }
        page.modalPresentationStyle = .fullScreen
        viewController.present(page, animated: true) { [self] in delegate?.didDisplayAd(with: StandInInfo()) }
    }

    private static func trouble(_ words: String) -> NSError { NSError(domain: "StandIn", code: 509, userInfo: [NSLocalizedDescriptionKey: words]) }
}
final class StandInRewardedAd: StandInAd { override fileprivate var rewarded: Bool { true } }

/// Covers the whole screen. The way out comes after five seconds.
private final class StandInPage: UIViewController {
    var words = "", watched: () -> Void = {}, gone: () -> Void = {}
    override var prefersStatusBarHidden: Bool { true }
    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(red: 0.15, green: 0.1, blue: 0.35, alpha: 1)
        let label = UILabel(), close = UIButton(type: .close)
        label.text = words
        label.textColor = .white
        label.font = .boldSystemFont(ofSize: 24)
        close.accessibilityLabel = "Close"
        close.backgroundColor = .white
        close.layer.cornerRadius = 22
        close.isHidden = true
        close.addAction(UIAction { [weak self] _ in self?.leave() }, for: .touchUpInside)
        for part in [label, close] { part.translatesAutoresizingMaskIntoConstraints = false; view.addSubview(part) }
        NSLayoutConstraint.activate([
            label.centerXAnchor.constraint(equalTo: view.centerXAnchor), label.centerYAnchor.constraint(equalTo: view.centerYAnchor),
            close.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor, constant: 12), close.trailingAnchor.constraint(equalTo: view.trailingAnchor, constant: -16),
            close.widthAnchor.constraint(equalToConstant: 44), close.heightAnchor.constraint(equalToConstant: 44)
        ])
        DispatchQueue.main.asyncAfter(deadline: .now() + 5) { [weak self] in close.isHidden = false; self?.watched() }
    }
    private func leave() { dismiss(animated: true) { [gone] in gone() } }
}
