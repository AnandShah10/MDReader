import * as vscode from 'vscode';
import * as path from 'path';
import { marked, Renderer } from 'marked';
import hljs from 'highlight.js/lib/core';

import javascript from 'highlight.js/lib/languages/javascript';
import typescript from 'highlight.js/lib/languages/typescript';
import python from 'highlight.js/lib/languages/python';
import java from 'highlight.js/lib/languages/java';
import csharp from 'highlight.js/lib/languages/csharp';
import cpp from 'highlight.js/lib/languages/cpp';
import go from 'highlight.js/lib/languages/go';
import rust from 'highlight.js/lib/languages/rust';
import sql from 'highlight.js/lib/languages/sql';
import bash from 'highlight.js/lib/languages/bash';
import json from 'highlight.js/lib/languages/json';
import yaml from 'highlight.js/lib/languages/yaml';
import xml from 'highlight.js/lib/languages/xml';
import markdownLang from 'highlight.js/lib/languages/markdown';
import css from 'highlight.js/lib/languages/css';
import scss from 'highlight.js/lib/languages/scss';
import dockerfile from 'highlight.js/lib/languages/dockerfile';
import powershell from 'highlight.js/lib/languages/powershell';
import ruby from 'highlight.js/lib/languages/ruby';
import php from 'highlight.js/lib/languages/php';
import swift from 'highlight.js/lib/languages/swift';
import kotlin from 'highlight.js/lib/languages/kotlin';
import ini from 'highlight.js/lib/languages/ini';

let previewPanel: vscode.WebviewPanel | undefined;
let previewedDocUri: vscode.Uri | undefined;
let fullRenderPanel: vscode.WebviewPanel | undefined;
let fullRenderedDocUri: vscode.Uri | undefined;
let updateTimeout: NodeJS.Timeout | undefined;
let fullUpdateTimeout: NodeJS.Timeout | undefined;

const DEBOUNCE_MS = 150;

function escapeHtml(text: string): string {
    return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function isRemoteOrDataUrl(href: string): boolean {
    return /^(https?:|data:|vscode-webview:|vscode-resource:)/i.test(href);
}

/**
 * Build a marked Renderer that:
 * - Highlights code with Highlight.js
 * - Rewrites relative image srcs to webview-safe URIs
 *
 * Uses classic renderer signatures matching this project's marked types:
 *   code(code, infostring, escaped)
 *   image(href, title, text)
 */
function createRenderer(
    webview: vscode.Webview,
    documentUri: vscode.Uri | undefined
): Renderer {
    const renderer = new Renderer();

    // Classic signature: (code, infostring, escaped)
    renderer.code = (code: string, infostring: string | undefined, _escaped?: boolean): string => {
        const language = (infostring || '').match(/^\S*/)?.[0] || '';
        let highlighted = code;

        if (language && hljs.getLanguage(language)) {
            try {
                highlighted = hljs.highlight(code, {
                    language,
                    ignoreIllegals: true
                }).value;
            } catch (err) {
                console.error('Highlight error for language', language, ':', err);
                highlighted = hljs.highlightAuto(code).value;
            }
        } else if (code.trim()) {
            highlighted = hljs.highlightAuto(code).value;
        }

        const languageClass = language ? `language-${escapeHtml(language)} ` : '';
        return `<pre><code class="${languageClass}hljs">${highlighted}</code></pre>`;
    };

    // Classic signature: (href, title, text)
    renderer.image = (href: string, title: string | null, text: string): string => {
        let src = href || '';

        if (src && !isRemoteOrDataUrl(src) && documentUri) {
            try {
                // Resolve relative to the Markdown file's directory
                const baseDir = vscode.Uri.joinPath(documentUri, '..');
                const resolved = path.isAbsolute(src)
                    ? vscode.Uri.file(src)
                    : vscode.Uri.joinPath(baseDir, src);
                src = webview.asWebviewUri(resolved).toString();
            } catch (err) {
                console.error('Failed to resolve image path:', href, err);
            }
        }

        const titleAttr = title ? ` title="${escapeHtml(title)}"` : '';
        return `<img src="${escapeHtml(src)}" alt="${escapeHtml(text || '')}"${titleAttr}>`;
    };

    return renderer;
}

function getLocalResourceRoots(
    context: vscode.ExtensionContext,
    documentUri: vscode.Uri | undefined
): vscode.Uri[] {
    const roots: vscode.Uri[] = [
        vscode.Uri.joinPath(context.extensionUri, 'media')
    ];

    // Allow images next to the Markdown file
    if (documentUri && documentUri.scheme === 'file') {
        roots.push(vscode.Uri.joinPath(documentUri, '..'));
    }

    // Allow any workspace folder (covers images elsewhere in the project)
    if (vscode.workspace.workspaceFolders) {
        for (const folder of vscode.workspace.workspaceFolders) {
            roots.push(folder.uri);
        }
    }

    return roots;
}

export function activate(context: vscode.ExtensionContext) {
    const disposable = vscode.commands.registerCommand('mdreader.preview', () => {
        openPreview(context);
    });
    context.subscriptions.push(disposable);

    const fullRenderDisposable = vscode.commands.registerCommand('mdreader.fullRender', () => {
        openFullRender(context);
    });
    context.subscriptions.push(fullRenderDisposable);

    // Register Highlight.js languages
    hljs.registerLanguage('javascript', javascript);
    hljs.registerLanguage('typescript', typescript);
    hljs.registerLanguage('python', python);
    hljs.registerLanguage('java', java);
    hljs.registerLanguage('csharp', csharp);
    hljs.registerLanguage('cpp', cpp);
    hljs.registerLanguage('go', go);
    hljs.registerLanguage('rust', rust);
    hljs.registerLanguage('sql', sql);
    hljs.registerLanguage('bash', bash);
    hljs.registerLanguage('json', json);
    hljs.registerLanguage('yaml', yaml);
    hljs.registerLanguage('xml', xml);
    hljs.registerLanguage('markdown', markdownLang);
    hljs.registerLanguage('css', css);
    hljs.registerLanguage('scss', scss);
    hljs.registerLanguage('dockerfile', dockerfile);
    hljs.registerLanguage('powershell', powershell);
    hljs.registerLanguage('ruby', ruby);
    hljs.registerLanguage('php', php);
    hljs.registerLanguage('swift', swift);
    hljs.registerLanguage('kotlin', kotlin);
    hljs.registerLanguage('ini', ini);

    // Aliases
    hljs.registerLanguage('js', javascript);
    hljs.registerLanguage('ts', typescript);
    hljs.registerLanguage('py', python);
    hljs.registerLanguage('cs', csharp);
    hljs.registerLanguage('c++', cpp);
    hljs.registerLanguage('c', cpp);
    hljs.registerLanguage('shell', bash);
    hljs.registerLanguage('sh', bash);
    hljs.registerLanguage('zsh', bash);
    hljs.registerLanguage('md', markdownLang);
    hljs.registerLanguage('html', xml);
    hljs.registerLanguage('htm', xml);
    hljs.registerLanguage('docker', dockerfile);
    hljs.registerLanguage('ps1', powershell);
    hljs.registerLanguage('toml', ini);
    hljs.registerLanguage('conf', ini);

    const changeDisposable = vscode.workspace.onDidChangeTextDocument(event => {
        const uriStr = event.document.uri.toString();
        const text = event.document.getText();
        if (
            previewPanel &&
            previewedDocUri &&
            uriStr === previewedDocUri.toString()
        ) {
            scheduleUpdate(text, context, event.document.uri);
        }
        if (
            fullRenderPanel &&
            fullRenderedDocUri &&
            uriStr === fullRenderedDocUri.toString()
        ) {
            scheduleFullUpdate(text, context, event.document.uri);
        }
    });
    context.subscriptions.push(changeDisposable);

    const saveDisposable = vscode.workspace.onDidSaveTextDocument(document => {
        const uriStr = document.uri.toString();
        const text = document.getText();
        if (
            previewPanel &&
            previewedDocUri &&
            uriStr === previewedDocUri.toString()
        ) {
            scheduleUpdate(text, context, document.uri);
        }
        if (
            fullRenderPanel &&
            fullRenderedDocUri &&
            uriStr === fullRenderedDocUri.toString()
        ) {
            scheduleFullUpdate(text, context, document.uri);
        }
    });
    context.subscriptions.push(saveDisposable);

    context.subscriptions.push({
        dispose: () => {
            if (updateTimeout) clearTimeout(updateTimeout);
            if (fullUpdateTimeout) clearTimeout(fullUpdateTimeout);
        }
    });
}

function openPreview(context: vscode.ExtensionContext) {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
        vscode.window.showInformationMessage('No active editor found.');
        return;
    }
    if (editor.document.languageId !== 'markdown') {
        vscode.window.showInformationMessage('Active file is not a Markdown file.');
        return;
    }

    const document = editor.document;
    previewedDocUri = document.uri;

    if (previewPanel) {
        // Update localResourceRoots in case the user switched to a different file
        previewPanel.webview.options = {
            ...previewPanel.webview.options,
            localResourceRoots: getLocalResourceRoots(context, document.uri)
        };
        previewPanel.reveal(vscode.ViewColumn.Beside, true);
    } else {
        previewPanel = vscode.window.createWebviewPanel(
            'mdreader',
            'MD Reader Preview',
            { viewColumn: vscode.ViewColumn.Beside, preserveFocus: true },
            {
                enableScripts: true, // needed for scroll restoration
                retainContextWhenHidden: true,
                localResourceRoots: getLocalResourceRoots(context, document.uri)
            }
        );

        previewPanel.onDidDispose(() => {
            previewPanel = undefined;
            previewedDocUri = undefined;
            if (updateTimeout) {
                clearTimeout(updateTimeout);
                updateTimeout = undefined;
            }
        });
    }

    const htmlContent = renderMarkdown(
        document.getText(),
        previewPanel.webview,
        document.uri
    );
    previewPanel.webview.html = getWebviewContent(
        htmlContent,
        previewPanel.webview,
        context,
        false
    );
}

function openFullRender(context: vscode.ExtensionContext) {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
        vscode.window.showInformationMessage('No active editor found.');
        return;
    }
    if (editor.document.languageId !== 'markdown') {
        vscode.window.showInformationMessage('Active file is not a Markdown file.');
        return;
    }

    const document = editor.document;
    fullRenderedDocUri = document.uri;
    const panelTitle = `MD Reader - ${document.fileName.split(/[\\/]/).pop() || 'MD'}`;

    if (fullRenderPanel) {
        fullRenderPanel.webview.options = {
            ...fullRenderPanel.webview.options,
            localResourceRoots: getLocalResourceRoots(context, document.uri)
        };
        fullRenderPanel.title = panelTitle;
        fullRenderPanel.reveal(vscode.ViewColumn.Active, false);
    } else {
        fullRenderPanel = vscode.window.createWebviewPanel(
            'mdreader.full',
            panelTitle,
            { viewColumn: vscode.ViewColumn.Active, preserveFocus: false },
            {
                enableScripts: true,
                retainContextWhenHidden: true,
                localResourceRoots: getLocalResourceRoots(context, document.uri)
            }
        );

        fullRenderPanel.onDidDispose(() => {
            fullRenderPanel = undefined;
            fullRenderedDocUri = undefined;
            if (fullUpdateTimeout) {
                clearTimeout(fullUpdateTimeout);
                fullUpdateTimeout = undefined;
            }
        });
    }

    const htmlContent = renderMarkdown(
        document.getText(),
        fullRenderPanel.webview,
        document.uri
    );
    fullRenderPanel.webview.html = getWebviewContent(
        htmlContent,
        fullRenderPanel.webview,
        context,
        true
    );
}

function scheduleUpdate(
    text: string,
    context: vscode.ExtensionContext,
    documentUri: vscode.Uri
) {
    if (updateTimeout) clearTimeout(updateTimeout);
    updateTimeout = setTimeout(() => {
        updatePreviewContent(text, context, documentUri);
    }, DEBOUNCE_MS);
}

function scheduleFullUpdate(
    text: string,
    context: vscode.ExtensionContext,
    documentUri: vscode.Uri
) {
    if (fullUpdateTimeout) clearTimeout(fullUpdateTimeout);
    fullUpdateTimeout = setTimeout(() => {
        updateFullRenderContent(text, context, documentUri);
    }, DEBOUNCE_MS);
}

function updatePreviewContent(
    text: string,
    context: vscode.ExtensionContext,
    documentUri: vscode.Uri
) {
    if (!previewPanel) return;
    const htmlContent = renderMarkdown(text, previewPanel.webview, documentUri);
    previewPanel.webview.html = getWebviewContent(
        htmlContent,
        previewPanel.webview,
        context,
        false
    );
}

function updateFullRenderContent(
    text: string,
    context: vscode.ExtensionContext,
    documentUri: vscode.Uri
) {
    if (!fullRenderPanel) return;
    const htmlContent = renderMarkdown(text, fullRenderPanel.webview, documentUri);
    fullRenderPanel.webview.html = getWebviewContent(
        htmlContent,
        fullRenderPanel.webview,
        context,
        true
    );
}

/**
 * Renders Markdown to HTML with GFM, syntax highlighting, and image path rewriting.
 */
function renderMarkdown(
    text: string,
    webview: vscode.Webview,
    documentUri: vscode.Uri | undefined
): string {
    try {
        const renderer = createRenderer(webview, documentUri);
        return marked.parse(text, {
            renderer,
            gfm: true,
            breaks: false
        }) as string;
    } catch (err) {
        console.error('Markdown parse error:', err);
        return `<pre class="parse-error">Failed to render Markdown:\n${escapeHtml(String(err))}</pre>`;
    }
}

function getNonce(): string {
    let text = '';
    const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    for (let i = 0; i < 32; i++) {
        text += possible.charAt(Math.floor(Math.random() * possible.length));
    }
    return text;
}

function getThemeBodyClass(): string {
    const kind = vscode.window.activeColorTheme.kind;
    if (kind === vscode.ColorThemeKind.Dark) {
        return 'vscode-dark';
    }
    if (kind === vscode.ColorThemeKind.HighContrast) {
        return 'vscode-high-contrast';
    }
    if (kind === vscode.ColorThemeKind.HighContrastLight) {
        return 'vscode-high-contrast';
    }
    return 'vscode-light';
}

function getWebviewContent(
    htmlContent: string,
    webview: vscode.Webview,
    context: vscode.ExtensionContext,
    isFullRender: boolean = false
): string {
    const cssUri = webview.asWebviewUri(
        vscode.Uri.joinPath(context.extensionUri, 'media', 'preview.css')
    );
    const highlightCssUri = webview.asWebviewUri(
        vscode.Uri.joinPath(context.extensionUri, 'media', 'highlight.css')
    );

    const title = isFullRender ? 'MD Reader Viewer' : 'MD Reader Preview';
    const nonce = getNonce();
    const themeClass = getThemeBodyClass();

    // Scripts only used for scroll restoration (trusted, nonce-protected)
    const csp = [
        `default-src 'none'`,
        `style-src ${webview.cspSource} 'unsafe-inline'`,
        `img-src ${webview.cspSource} https: data:`,
        `script-src 'nonce-${nonce}'`
    ].join('; ');

    // Scroll restoration: save position before unload, restore after load
    const scrollScript = `
<script nonce="${nonce}">
(function() {
  var KEY = 'mdreader-scroll';
  try {
    var saved = sessionStorage.getItem(KEY);
    if (saved) {
      var y = parseInt(saved, 10);
      if (!isNaN(y)) {
        requestAnimationFrame(function() {
          window.scrollTo(0, y);
        });
      }
    }
  } catch (e) {}

  window.addEventListener('scroll', function() {
    try {
      sessionStorage.setItem(KEY, String(window.scrollY || window.pageYOffset || 0));
    } catch (e) {}
  }, { passive: true });
})();
</script>`;

    const bodyContent = `<div class="markdown-body">
        ${htmlContent}
    </div>`;

    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta http-equiv="Content-Security-Policy" content="${csp}">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${title}</title>
    <link href="${cssUri}" rel="stylesheet">
    <link href="${highlightCssUri}" rel="stylesheet">
</head>
<body class="${themeClass}">
    ${bodyContent}
    ${scrollScript}
</body>
</html>`;
}

export function deactivate() {
    if (updateTimeout) clearTimeout(updateTimeout);
    if (fullUpdateTimeout) clearTimeout(fullUpdateTimeout);
}