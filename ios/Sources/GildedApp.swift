import SwiftUI
import UIKit
import WebKit

@main
struct GildedApp: App {
    var body: some Scene {
        WindowGroup {
            CatalogWebView()
                .preferredColorScheme(.dark)
        }
    }
}

private struct CatalogWebView: UIViewRepresentable {
    func makeCoordinator() -> Coordinator {
        Coordinator()
    }

    func makeUIView(context: Context) -> WKWebView {
        let webView = WKWebView(frame: .zero)
        webView.isOpaque = false
        webView.backgroundColor = UIColor(red: 9.0 / 255.0, green: 15.0 / 255.0, blue: 25.0 / 255.0, alpha: 1)
        webView.navigationDelegate = context.coordinator

        guard
            let htmlURL = Bundle.main.url(forResource: "index", withExtension: "html"),
            let webRoot = Bundle.main.resourceURL
        else {
            webView.loadHTMLString(
                "<main style='font:16px -apple-system;padding:32px;color:#eee;background:#090f19'><h2>Gilded could not load</h2><p>The bundled catalog files are missing. Rebuild the app and try again.</p></main>",
                baseURL: nil
            )
            return webView
        }

        webView.loadFileURL(htmlURL, allowingReadAccessTo: webRoot)
        return webView
    }

    func updateUIView(_ webView: WKWebView, context: Context) {}

    final class Coordinator: NSObject, WKNavigationDelegate {
        func webView(
            _ webView: WKWebView,
            decidePolicyFor navigationAction: WKNavigationAction,
            decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
        ) {
            guard let url = navigationAction.request.url else {
                decisionHandler(.cancel)
                return
            }

            if url.scheme == "itms-services" {
                UIApplication.shared.open(url)
                decisionHandler(.cancel)
            } else if navigationAction.shouldPerformDownload {
                decisionHandler(.download)
            } else {
                decisionHandler(.allow)
            }
        }

        func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) {
            download.delegate = self
        }
    }
}

extension CatalogWebView.Coordinator: WKDownloadDelegate {
    func download(
        _ download: WKDownload,
        decideDestinationUsing response: URLResponse,
        suggestedFilename: String,
        completionHandler: @escaping (URL?) -> Void
    ) {
        let safeName = URL(fileURLWithPath: suggestedFilename).lastPathComponent
        let destination = FileManager.default
            .urls(for: .documentDirectory, in: .userDomainMask)[0]
            .appendingPathComponent("\(UUID().uuidString)-\(safeName)")
        completionHandler(destination)
    }
}
