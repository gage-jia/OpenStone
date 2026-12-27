import UIKit
@preconcurrency import WebKit
import AVFAudio

@main
final class OpenStoneApp: UIResponder, UIApplicationDelegate {
    var window: UIWindow?

    func application(_ application: UIApplication,
                     didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        try? AVAudioSession.sharedInstance().setCategory(.ambient, mode: .default)
        let window = UIWindow(frame: UIScreen.main.bounds)
        window.rootViewController = GameController()
        window.makeKeyAndVisible()
        self.window = window
        return true
    }
}

// A second copy of this game's localStorage survives a change of file origin
// when iOS replaces the signed bundle. Never restore over an existing save.
final class SaveMirror: NSObject, WKScriptMessageHandler {
    // Existing installs can pin their original key in Signing.local.xcconfig.
    private let key = (Bundle.main.object(forInfoDictionaryKey: "OpenStoneSaveMirrorKey") as? String)
        ?? "OpenStone.OfflineMirror"
    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, message.frameInfo.request.url?.isFileURL == true,
              let items = message.body as? [String: String] else { return }
        UserDefaults.standard.set(items, forKey: key)
    }
    var script: WKUserScript {
        let saved = UserDefaults.standard.dictionary(forKey: key) as? [String: String] ?? [:]
        let encoded = (try? JSONEncoder().encode(saved)) ?? Data("{}".utf8)
        let json = String(decoding: encoded, as: UTF8.self)
        let source = """
        (() => {
          const saved = \(json);
          const box = window.localStorage;
          if (!box.length) {
            for (const [k, v] of Object.entries(saved)) box.setItem(k, v);
          }
          // A move may write the board, statistics and a screen pointer
          // synchronously. Mirror their final state in a single bridge call.
          let pending = false;
          function mirror() {
            if (!pending) return;
            pending = false;
            const items = Object.create(null);
            for (let i = 0; i < box.length; i++) {
              const k = box.key(i);
              items[k] = box.getItem(k);
            }
            window.webkit.messageHandlers.saveMirror.postMessage(items);
          }
          for (const name of ['setItem', 'removeItem', 'clear']) {
            const write = Storage.prototype[name];
            Storage.prototype[name] = function (...args) {
              const result = write.apply(this, args);
              if (this === box && !pending) {
                pending = true;
                queueMicrotask(mirror);
              }
              return result;
            };
          }
          document.addEventListener('visibilitychange', () => {
            if (document.hidden) mirror();
          });
        })();
        """
        return WKUserScript(source: source, injectionTime: .atDocumentStart, forMainFrameOnly: true)
    }
}

// The game sends discrete actions only. No stream of touch coordinates
// crosses the WebKit bridge and no generator holds the controller alive.
final class ArenaFeedback: NSObject, WKScriptMessageHandler {
    private let selection = UISelectionFeedbackGenerator()
    private let tap = UIImpactFeedbackGenerator(style: .rigid)
    private let strike = UIImpactFeedbackGenerator(style: .heavy)
    private let impact = UIImpactFeedbackGenerator(style: .medium)
    private var last: TimeInterval = 0

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, message.frameInfo.request.url?.isFileURL == true,
              UIApplication.shared.applicationState == .active,
              let event = message.body as? String else { return }
        let now = ProcessInfo.processInfo.systemUptime
        // Preparation emits no feedback. Reserve the pulse for actual contact.
        if event == "brace" {
            impact.prepare()
            strike.prepare()
            return
        }
        guard now - last > 0.065 else { return }
        switch event {
        case "grab":
            selection.selectionChanged()
            tap.prepare()
            impact.prepare()
        case "land": tap.impactOccurred(intensity: 0.72)
        case "hit": impact.impactOccurred(intensity: 0.84)
        case "heavy": strike.impactOccurred(intensity: 0.96)
        default: return
        }
        last = now
    }
}

final class GameController: UIViewController, WKNavigationDelegate {
    private let saveMirror = SaveMirror()
    private let loading = UIStackView()
    // A small local lifecycle trace distinguishes a new app launch, a
    // suspended content process and a foreground reload. Never log saves,
    // device identifiers, deck contents, paths or inputs.
    private var becameHidden = false
    private let traceQueue = DispatchQueue(label: "OpenStone.lifecycle", qos: .utility)
    private func trace(_ event: String) {
        let state = UIApplication.shared.applicationState
        let foreground = state == .active ? "active" : state == .background ? "background" : "inactive"
        let line = "\(Int(Date().timeIntervalSince1970)) \(event) \(foreground) \(ProcessInfo.processInfo.thermalState.rawValue)"
        traceQueue.async {
            guard let dir = FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask).first else { return }
            let file = dir.appendingPathComponent("OpenStone-lifecycle.log")
            let old = (try? String(contentsOf: file, encoding: .utf8)) ?? ""
            let recent = old.split(separator: "\n").suffix(47).joined(separator: "\n")
            try? ((recent.isEmpty ? "" : recent + "\n") + line + "\n")
                .write(to: file, atomically: true, encoding: .utf8)
        }
    }
    @objc private func backgrounded() {
        becameHidden = true
        trace("suspend")
    }
    private var restartPending = false
    private var recentStops: [TimeInterval] = []
    private let spinner = UIActivityIndicatorView(style: .medium)
    private let retry = UIButton(type: .system)
    private var web: WKWebView!
    private let game = Bundle.main.url(forResource: "index", withExtension: "html")!
    override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { .landscape }
    // Give the first swipe to the game (especially the bottom hand).
    // Auto-hiding the indicator conflicts with bottom-edge deferral.
    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { .bottom }
    override var prefersStatusBarHidden: Bool { true }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(named: "LaunchSea")
        installLoader()
        trace("launch")
        NotificationCenter.default.addObserver(self, selector: #selector(backgrounded),
                                               name: UIApplication.didEnterBackgroundNotification, object: nil)
        UIDevice.current.isBatteryMonitoringEnabled = true
        for event in [UIDevice.batteryLevelDidChangeNotification,
                      UIDevice.batteryStateDidChangeNotification,
                      Notification.Name.NSProcessInfoPowerStateDidChange,
                      ProcessInfo.thermalStateDidChangeNotification,
                      UIApplication.didBecomeActiveNotification] {
            NotificationCenter.default.addObserver(self, selector: #selector(updateStatus),
                                                   name: event, object: nil)
        }
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.userContentController.add(saveMirror, name: "saveMirror")
        config.userContentController.add(ArenaFeedback(), name: "arenaTouch")
        web = WKWebView(frame: view.bounds, configuration: config)
        web.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        web.backgroundColor = view.backgroundColor
        web.isOpaque = true
        web.alpha = 0
        web.navigationDelegate = self
        web.allowsBackForwardNavigationGestures = false
        web.allowsLinkPreview = false
        web.scrollView.backgroundColor = .clear
        web.scrollView.contentInsetAdjustmentBehavior = .never
        // Forward touches on the board without waiting for a scroll gesture.
        web.scrollView.delaysContentTouches = false
        web.scrollView.bounces = false
        web.scrollView.bouncesZoom = false
        web.scrollView.minimumZoomScale = 1
        web.scrollView.maximumZoomScale = 1
        web.scrollView.pinchGestureRecognizer?.isEnabled = false
        web.scrollView.showsVerticalScrollIndicator = false
        web.scrollView.showsHorizontalScrollIndicator = false
        view.insertSubview(web, at: 0)
        let rules = #"[{"trigger":{"url-filter":"^https?://"},"action":{"type":"block"}},{"trigger":{"url-filter":"^wss?://"},"action":{"type":"block"}}]"#
        WKContentRuleListStore.default().compileContentRuleList(
            forIdentifier: "OpenStoneLocal", encodedContentRuleList: rules
        ) { [weak self] list, error in
            guard let self else { return }
            if let list { self.web.configuration.userContentController.add(list) }
            self.openGame()
        }
    }

    private func installLoader() {
        let color = UIColor(red: 1, green: 0.85, blue: 0.55, alpha: 1)
        loading.axis = .vertical
        loading.spacing = 14
        loading.alignment = .center
        loading.translatesAutoresizingMaskIntoConstraints = false
        let mark = UIImageView(image: UIImage(named: "Cards/OpenStone.png"))
        mark.translatesAutoresizingMaskIntoConstraints = false
        mark.widthAnchor.constraint(equalToConstant: 84).isActive = true
        mark.heightAnchor.constraint(equalToConstant: 84).isActive = true
        mark.contentMode = .scaleAspectFit
        mark.layer.cornerRadius = 18
        mark.layer.cornerCurve = .continuous
        mark.clipsToBounds = true
        let title = UILabel()
        title.text = "OpenStone"
        title.textColor = color
        title.font = .systemFont(ofSize: 23, weight: .bold)
        spinner.color = color
        spinner.hidesWhenStopped = true
        spinner.startAnimating()
        retry.setTitle("重新载入", for: .normal)
        retry.tintColor = color
        retry.addTarget(self, action: #selector(openGame), for: .touchUpInside)
        retry.isHidden = true
        [mark, title, spinner, retry].forEach(loading.addArrangedSubview)
        view.addSubview(loading)
        NSLayoutConstraint.activate([
            loading.centerXAnchor.constraint(equalTo: view.centerXAnchor),
            loading.centerYAnchor.constraint(equalTo: view.centerYAnchor)
        ])
    }

    @objc private func openGame() {
        restartPending = false
        loading.alpha = 1
        retry.isHidden = true
        spinner.startAnimating()
        web.alpha = 0
        let controller = web.configuration.userContentController
        controller.removeAllUserScripts()
        controller.addUserScript(saveMirror.script)
        let lockTouch = """
        (() => {
          const meta = document.querySelector('meta[name=viewport]') || document.createElement('meta');
          meta.name = 'viewport';
          meta.content = 'width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover';
          if (!meta.parentNode) document.head.appendChild(meta);
          const style = document.createElement('style');
          style.textContent = '*{-webkit-user-select:none;-webkit-touch-callout:none;touch-action:manipulation}html,body{overscroll-behavior:none}';
          document.head.appendChild(style);
          document.addEventListener('gesturestart', e => e.preventDefault(), {passive:false});
        })();
        """
        controller.addUserScript(WKUserScript(source: lockTouch, injectionTime: .atDocumentEnd, forMainFrameOnly: true))
        web.loadFileURL(game, allowingReadAccessTo: game.deletingLastPathComponent())
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard action.targetFrame?.isMainFrame == true, let url = action.request.url, url.isFileURL,
              url.standardizedFileURL.path == game.standardizedFileURL.path else {
            decisionHandler(.cancel)
            return
        }
        decisionHandler(.allow)
    }
    override func didReceiveMemoryWarning() {
        super.didReceiveMemoryWarning()
        trace("memory-warning")
        if UIApplication.shared.applicationState == .active && !restartPending {
            web?.evaluateJavaScript("window.dispatchEvent(new Event('openstonepressure'))")
        }
    }
    @objc private func updateStatus() {
        guard UIApplication.shared.applicationState == .active else { return }
        if becameHidden { becameHidden = false; trace("resume") }
        if restartPending { openGame(); return }
        guard let web else { return }
        let device = UIDevice.current
        let onPower = device.batteryState == .charging || device.batteryState == .full
        let process = ProcessInfo.processInfo
        let eco = process.isLowPowerModeEnabled || process.thermalState == .serious || process.thermalState == .critical
        web.evaluateJavaScript("window.dispatchEvent(new CustomEvent('openstonePower',{detail:\(eco)}));globalThis.Dashboard?.battery(\(device.batteryLevel),\(onPower)); globalThis.Dashboard?.tick();")
    }
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        trace("page-ready")
        updateStatus()
        UIView.animate(withDuration: 0.20) {
            self.loading.alpha = 0
            self.web.alpha = 1
        }
        spinner.stopAnimating()
    }
    private func failed(_ error: Error) {
        guard (error as NSError).code != NSURLErrorCancelled else { return }
        trace("load-failed-\((error as NSError).code)")
        web.alpha = 0
        loading.alpha = 1
        spinner.stopAnimating()
        retry.isHidden = false
    }
    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        failed(error)
    }
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        failed(error)
    }
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        // A background eviction should not immediately allocate a new web
        // process. Avoid unbounded reloads if the same position fails again.
        trace("web-terminated")
        let now = ProcessInfo.processInfo.systemUptime
        recentStops.removeAll { now - $0 > 45 }
        recentStops.append(now)
        if recentStops.count > 2 {
            restartPending = false
            failed(NSError(domain: WKError.errorDomain, code: WKError.webContentProcessTerminated.rawValue))
            return
        }
        restartPending = true
        if UIApplication.shared.applicationState == .active { openGame() }
    }
}
