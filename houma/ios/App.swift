// Grand Auto Maroc on the iPhone: the whole game is inside the app, and signed updates come like on Android.
import UIKit
import WebKit
import CryptoKit
import Security

let HOSTS = ["claude/eloquent-hopper-zx0yni", "main"].map { "https://raw.githubusercontent.com/boussettamohamed489-lgtm/Free-City/\($0)/houma/live/" }
let KEY = "MIIBigKCAYEAmMrEo/w/P+Mq7UVeI7qqSvdci0B/qh4ksFFTYEFXH/ElEJl65MoqI6GyuGyQkZXgBDJUwigXWRrHowcV1bMDLteXIBhW8WrxiDlSvdOb+C1Rb75TCOXyjCsikE5vRv1XuLlcqqBmXH2qbm2FOmpLfQhjy9y/eQjH12fXt7L0AgBtsRh/pUcQvVpzqk2scQm9deJQq2XiLllkRY60UV1TiqLD6pihEvSGhJferpRXoFubGlt7i9jdiQweH+NUgynPQkUMD/GiV4s5fvUdFsHsRDPCWAwTNTBvGquplyEHaWbdaOwgW4o9HMItml/QqHP5EV/+i/v1XvWDL7UYsRbyY0RFvuJt4hZDOwbhMzz7sX4XeiXM4TKtz+SemZxUwRoHkEvb1O5LV3EJb9B61PPkymMnAwgHreCNyF60PqChEsnfdUVjq5LEV4+P7QrJHyqjnCF0YmqeWlhWNctwzCmJuX71ezUrG/gYggOThcJMDGsHNXBPXnzYuz7R/cd0runDAgMBAAE="
let WWW = Bundle.main.bundleURL.appendingPathComponent("www")
let TYPES = ["html": "text/html; charset=utf-8", "js": "text/javascript; charset=utf-8", "css": "text/css; charset=utf-8", "json": "application/json", "webp": "image/webp", "png": "image/png", "ogg": "audio/ogg", "mp3": "audio/mpeg", "woff2": "font/woff2"]
func sha(_ d: Data) -> String { SHA256.hash(data: d).map { String(format: "%02x", $0) }.joined() }

/** The signed list of a version: the signature, then "v number name", then "hash size path". */
struct Listing {
  let v: Int, n: String, files: [String: (h: String, s: Int)]
  init?(_ raw: Data) {
    guard let i = raw.firstIndex(of: 10), let sig = Data(base64Encoded: raw[raw.startIndex..<i]), let kd = Data(base64Encoded: KEY) else { return nil }
    let body = Data(raw[raw.index(after: i)...])
    guard let key = SecKeyCreateWithData(kd as CFData, [kSecAttrKeyType: kSecAttrKeyTypeRSA, kSecAttrKeyClass: kSecAttrKeyClassPublic] as CFDictionary, nil), SecKeyVerifySignature(key, .rsaSignatureMessagePKCS1v15SHA256, body as CFData, sig as CFData, nil), let t = String(data: body, encoding: .utf8) else { return nil }
    var L = t.split(separator: "\n").map(String.init); guard !L.isEmpty else { return nil }
    let h = L.removeFirst().split(separator: " ").map(String.init); guard h.count >= 2, h[0] == "v", let v = Int(h[1]) else { return nil }
    var f: [String: (h: String, s: Int)] = [:]
    for l in L { let p = l.split(separator: " ", maxSplits: 2).map(String.init); guard p.count == 3, p[0].count == 64, p[0].allSatisfy({ $0.isHexDigit }), let s = Int(p[1]), good(p[2]) else { return nil }; f[p[2]] = (p[0], s) }
    self.v = v; self.n = h.dropFirst(2).joined(separator: " "); self.files = f
  }
}
func good(_ k: String) -> Bool { !k.isEmpty && !k.hasPrefix("/") && !k.split(separator: "/").contains("..") && !k.contains("\\") }

final class Live {
  let dir: URL, fm = FileManager.default; var map: [String: URL] = [:], v = 0, base = 0, busy = false, next: Listing?
  init() {
    dir = fm.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("live"); try? fm.createDirectory(at: dir, withIntermediateDirectories: true)
    if let d = try? Data(contentsOf: WWW.appendingPathComponent("v.json")), let o = try? JSONSerialization.jsonObject(with: d) as? [String: Any] { base = o["v"] as? Int ?? 0 }
    // a version that did not reach its first screen last time is thrown away
    if fm.fileExists(atPath: f("try").path) { try? fm.removeItem(at: f("list")); try? fm.removeItem(at: f("try")) }
    use()
  }
  func f(_ n: String) -> URL { dir.appendingPathComponent(n) }
  func have(_ e: (h: String, s: Int)) -> Bool { ((try? fm.attributesOfItem(atPath: f(e.h).path)[.size]) as? NSNumber)?.intValue == e.s }
  func packed(_ k: String, _ e: (h: String, s: Int)) -> Bool { guard let d = try? Data(contentsOf: WWW.appendingPathComponent(k)), d.count == e.s else { return false }; return sha(d) == e.h }
  func use() { map = [:]; v = base; guard let d = try? Data(contentsOf: f("list")), let l = Listing(d), l.v > base else { return }; var m: [String: URL] = [:]; for (k, e) in l.files { if have(e) { m[k] = f(e.h) } else if !packed(k, e) { return } }; map = m; v = l.v; try? Data().write(to: f("try")) }
  func ok() { try? fm.removeItem(at: f("try")) }
  func get(_ u: String) -> Data? { guard let url = URL(string: u) else { return nil }; let g = DispatchSemaphore(value: 0); var r: Data?; URLSession.shared.dataTask(with: URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 40)) { d, a, _ in if (a as? HTTPURLResponse)?.statusCode == 200 { r = d }; g.signal() }.resume(); g.wait(); return r }
  /** Looks for a newer version and fetches what changed. */
  func look(_ tell: @escaping (String, Int, String, Int, Int) -> Void) {
    if busy { return }; busy = true
    DispatchQueue.global(qos: .utility).async { [self] in
      defer { DispatchQueue.main.async { self.busy = false } }
      for h in HOSTS { guard let raw = get(h + "list.txt"), let l = Listing(raw) else { continue }; if l.v <= v { tell("same", l.v, l.n, 0, 0); return }
        let need = l.files.filter { !have($0.value) && !packed($0.key, $0.value) }, all = need.values.reduce(0) { $0 + $1.s }; var got = 0; tell("get", l.v, l.n, 0, all)
        for (_, e) in need { guard let d = get(h + "f/" + e.h), d.count == e.s, sha(d) == e.h, (try? d.write(to: f(e.h), options: .atomic)) != nil else { tell("fail", l.v, l.n, 0, 0); return }; got += e.s; tell("get", l.v, l.n, got, all) }
        guard (try? raw.write(to: f("next"), options: .atomic)) != nil else { return }; tell("ready", l.v, l.n, all, all); return }
      tell("fail", 0, "", 0, 0)
    }
  }
  func apply() -> Bool { guard let d = try? Data(contentsOf: f("next")), let l = Listing(d), l.v > v, (try? d.write(to: f("list"), options: .atomic)) != nil else { return false }; try? fm.removeItem(at: f("next")); use(); return v == l.v }
}

final class Files: NSObject, WKURLSchemeHandler {
  let live: Live; var on = Set<ObjectIdentifier>(); let q = DispatchQueue(label: "files", qos: .userInitiated, attributes: .concurrent)
  init(_ l: Live) { live = l }
  func webView(_ w: WKWebView, start t: WKURLSchemeTask) {
    let id = ObjectIdentifier(t); on.insert(id); let url = t.request.url!; var k = url.path; while k.hasPrefix("/") { k.removeFirst() }; if k.isEmpty { k = "index.html" }
    let file = good(k) ? live.map[k] ?? WWW.appendingPathComponent(k) : nil, ext = (k as NSString).pathExtension
    q.async { let d = file.flatMap { try? Data(contentsOf: $0, options: .mappedIfSafe) }
      DispatchQueue.main.async { guard self.on.remove(id) != nil else { return }
        t.didReceive(HTTPURLResponse(url: url, statusCode: d == nil ? 404 : 200, httpVersion: "HTTP/1.1", headerFields: ["Content-Type": TYPES[ext] ?? "application/octet-stream", "Content-Length": String(d?.count ?? 0), "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store"])!); t.didReceive(d ?? Data()); t.didFinish() } }
  }
  func webView(_ w: WKWebView, stop t: WKURLSchemeTask) { on.remove(ObjectIdentifier(t)) }
}

final class Game: UIViewController, WKScriptMessageHandler, WKUIDelegate, WKNavigationDelegate {
  let live = Live(); var web: WKWebView!
  override var prefersStatusBarHidden: Bool { true }
  override var prefersHomeIndicatorAutoHidden: Bool { false }
  override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { .all }
  override var supportedInterfaceOrientations: UIInterfaceOrientationMask { .landscape }
  override func viewDidLoad() {
    super.viewDidLoad(); view.backgroundColor = UIColor(red: 0.05, green: 0.1, blue: 0.12, alpha: 1)
    let c = WKWebViewConfiguration(); c.allowsInlineMediaPlayback = true; c.mediaTypesRequiringUserActionForPlayback = []; c.setURLSchemeHandler(Files(live), forURLScheme: "maroc")
    let js = "(()=>{const p=(k,o)=>webkit.messageHandlers.app.postMessage({k,...o});window.HoumaApp={ok(){p('ok')},look(){p('look')},apply(){p('apply')},photo(b,n){p('photo',{b});return true},share(t){p('share',{t})}}})()"
    c.userContentController.addUserScript(WKUserScript(source: js, injectionTime: .atDocumentStart, forMainFrameOnly: true)); c.userContentController.add(self, name: "app")
    web = WKWebView(frame: view.bounds, configuration: c); web.autoresizingMask = [.flexibleWidth, .flexibleHeight]; web.isOpaque = false; web.backgroundColor = view.backgroundColor; web.scrollView.isScrollEnabled = false; web.scrollView.bounces = false; web.scrollView.contentInsetAdjustmentBehavior = .never; web.uiDelegate = self; web.navigationDelegate = self; web.allowsLinkPreview = false
    view.addSubview(web); open()
    NotificationCenter.default.addObserver(forName: UIApplication.willResignActiveNotification, object: nil, queue: .main) { [weak self] _ in self?.web.evaluateJavaScript("dispatchEvent(new Event('pagehide'));0") }
    #if TEST
    test()
    #endif
  }
  func open() { web.load(URLRequest(url: URL(string: "maroc://game/index.html")!)) }
  func userContentController(_ u: WKUserContentController, didReceive m: WKScriptMessage) {
    guard m.frameInfo.isMainFrame, let o = m.body as? [String: Any], let k = o["k"] as? String else { return }
    switch k {
    case "ok": live.ok()
    case "look": live.look { st, v, n, d, a in let s = n.filter { $0.isASCII && ($0.isLetter || $0.isNumber || $0 == "." || $0 == " ") }; DispatchQueue.main.async { self.web.evaluateJavaScript("window.houma&&houma.live&&houma.live('\(st)',\(v),'\(s)',\(d),\(a));0") } }
    case "apply": if live.apply() { open() }
    case "photo": if let b = o["b"] as? String, b.count < 40_000_000, let d = Data(base64Encoded: b), let i = UIImage(data: d) { UIImageWriteToSavedPhotosAlbum(i, nil, nil, nil) }
    case "share": if let t = o["t"] as? String { let a = UIActivityViewController(activityItems: [t], applicationActivities: nil); a.popoverPresentationController?.sourceView = view; a.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 1, height: 1); present(a, animated: true) }
    default: break }
  }
  @available(iOS 15.0, *) func webView(_ w: WKWebView, requestMediaCapturePermissionFor o: WKSecurityOrigin, initiatedByFrame f: WKFrameInfo, type: WKMediaCaptureType, decisionHandler d: @escaping (WKPermissionDecision) -> Void) { d(o.protocol == "maroc" && type == .microphone ? .grant : .deny) }
  func webView(_ w: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler d: @escaping (WKNavigationActionPolicy) -> Void) { guard let u = a.request.url else { d(.cancel); return }; if u.scheme == "maroc" || u.scheme == "about" || u.scheme == "blob" { d(.allow); return }; if u.scheme == "https" { UIApplication.shared.open(u) }; d(.cancel) }
  /** The phone ran out of memory: the game opens again where you were. */
  func webViewWebContentProcessDidTerminate(_ w: WKWebView) { NSLog("GAM web process ended"); open() }
  #if TEST
  func test() {
    let say: (String) -> Void = { print("GAM", $0); fflush(stdout) }
    func js(_ s: String, _ f: @escaping (String) -> Void) { web.callAsyncJavaScript("try{return JSON.stringify(await (async()=>{\(s)})())}catch(e){return 'ERR '+e.message}", arguments: [:], in: nil, in: .page) { r in switch r { case .success(let v): f("\(v ?? "nil")"); case .failure(let e): f("FAIL \(e)") } } }
    func wait(_ n: Int, _ then: @escaping () -> Void) { js("return !!document.body?.dataset?.ok") { v in if v == "true" { then() } else if n > 0 { DispatchQueue.main.asyncAfter(deadline: .now() + 1) { wait(n - 1, then) } } else { js("return [document.getElementById('lp')?.textContent,document.body?.innerText.slice(0,300)]") { say("not loaded \(v) \($0)") } } } }
    let t = Date(); js("window.ER=window.ER||[];addEventListener('error',e=>ER.push(e.message));addEventListener('unhandledrejection',e=>ER.push(String(e.reason)));return 1") { _ in }
    web.configuration.userContentController.addUserScript(WKUserScript(source: "window.ER=[];addEventListener('error',e=>ER.push(e.message));addEventListener('unhandledrejection',e=>ER.push(String(e.reason)))", injectionTime: .atDocumentStart, forMainFrameOnly: true))
    wait(90) { say("home \(Int(Date().timeIntervalSince(t)))s"); js("const a=new (window.AudioContext||webkitAudioContext)();let og='no';try{const I=await (await fetch('assets/v/index.json')).json(),f=Object.values(I)[0][0];const b=await a.decodeAudioData(await (await fetch('assets/v/'+f+'.ogg')).arrayBuffer());og=b.duration.toFixed(1)}catch(e){og='ERR '+e}return {secure:isSecureContext,mic:!!navigator.mediaDevices?.getUserMedia,geo:!!navigator.geolocation,rtc:!!window.RTCPeerConnection,subtle:!!crypto.subtle,ogg:og,ls:(localStorage.t=1,localStorage.t),ua:navigator.userAgent,w:innerWidth,h:innerHeight,q:G.S.q}") { say($0)
      js("G.S.story=9;document.getElementById('go').click();return 1") { _ in DispatchQueue.main.asyncAfter(deadline: .now() + 25) { js("return {mode:G.mode,err:window.ER||[],cells:G.W.cells.size,net:G.room.st,ver:document.getElementById('ver').textContent,v:'\(self.live.v)'}") { say($0); js("G.gangs.create('tst');const a=await G.bots.start(1);await new Promise(f=>setTimeout(f,6000));const p=[G.me.pos.x,G.me.pos.z];G.K.KeyW=1;await new Promise(f=>setTimeout(f,3000));G.K.KeyW=0;return {war:a,foes:G.bots.foes.length,moved:Math.hypot(G.me.pos.x-p[0],G.me.pos.z-p[1]).toFixed(1),err:window.ER||[]}") { say($0); self.live.v = 1; self.live.look { st, v, n, d, a in if st != "get" || d == 0 { say("update \(st) \(v) \(n) \(d) \(a)") }; if st == "ready" || st == "fail" || st == "same" { let r = self.live.f("next"); say("signed list kept \(FileManager.default.fileExists(atPath: r.path))"); say("END") } } } } } } } }
  }
  #endif
}

@main final class App: UIResponder, UIApplicationDelegate {
  var window: UIWindow?
  func application(_ a: UIApplication, didFinishLaunchingWithOptions o: [UIApplication.LaunchOptionsKey: Any]?) -> Bool { a.isIdleTimerDisabled = true; try? AVAudio.start(); window = UIWindow(frame: UIScreen.main.bounds); window!.rootViewController = Game(); window!.makeKeyAndVisible(); return true }
  func application(_ a: UIApplication, supportedInterfaceOrientationsFor w: UIWindow?) -> UIInterfaceOrientationMask { .landscape }
}
import AVFoundation
/** The game is heard even when the side switch is on silent, and does not stop other music before it starts. */
enum AVAudio { static func start() throws { try AVAudioSession.sharedInstance().setCategory(.playAndRecord, mode: .default, options: [.defaultToSpeaker, .mixWithOthers, .allowBluetoothA2DP]) } }
