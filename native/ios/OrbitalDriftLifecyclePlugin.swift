import Foundation
import UIKit
import Capacitor

/// iOS may suspend a WKWebView without delivering pagehide. Forward native
/// UIApplication state changes so the game can synchronously preserve progress.
@objc(OrbitalDriftLifecyclePlugin)
public class OrbitalDriftLifecyclePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "OrbitalDriftLifecyclePlugin"
    public let jsName = "OrbitalDriftLifecycle"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "impact", returnType: CAPPluginReturnPromise)
    ]

    private var lastImpact: TimeInterval = 0

    @objc public func impact(_ call: CAPPluginCall) {
        let kind = call.getString("kind") ?? "action"
        DispatchQueue.main.async {
            defer { call.resolve() }
            let now = ProcessInfo.processInfo.systemUptime
            guard UIApplication.shared.applicationState == .active,
                  now - self.lastImpact >= 0.12 else { return }
            self.lastImpact = now
            let stronger = ["capture", "upgrade", "slingshot"].contains(kind)
            let feedback = UIImpactFeedbackGenerator(style: stronger ? .medium : .light)
            feedback.impactOccurred(intensity: stronger ? 0.65 : 0.4)
        }
    }

    public override func load() {
        NotificationCenter.default.addObserver(
            self, selector: #selector(willResignActive),
            name: UIApplication.willResignActiveNotification, object: nil
        )
        NotificationCenter.default.addObserver(
            self, selector: #selector(didEnterBackground),
            name: UIApplication.didEnterBackgroundNotification, object: nil
        )
        NotificationCenter.default.addObserver(
            self, selector: #selector(didBecomeActive),
            name: UIApplication.didBecomeActiveNotification, object: nil
        )
    }

    @objc private func willResignActive() {
        notifyListeners("stateChanged", data: ["active": false])
    }

    @objc private func didEnterBackground() {
        notifyListeners("stateChanged", data: ["active": false])
    }

    @objc private func didBecomeActive() {
        notifyListeners("stateChanged", data: ["active": true])
    }

    deinit {
        NotificationCenter.default.removeObserver(self)
    }
}
