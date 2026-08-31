import * as vscode from 'vscode';
import * as marked from 'marked';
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

let previewPanel: vscode.WebviewPanel | undefined;
let previewedDocUri: vscode.Uri | undefined;
let fullRenderPanel: vscode.WebviewPanel | undefined;
let fullRenderedDocUri: vscode.Uri | undefined;
let updateTimeout: NodeJS.Timeout | undefined;
let fullUpdateTimeout: NodeJS.Timeout | undefined;

const DEBOUNCE_MS = 150;

// Create a custom renderer for syntax highlighting with Highlight.js
// (registered languages are added in activate())
const renderer = new marked.Renderer();
renderer.code = (code: string, infostring: string | undefined): string => {
    const lang = infostring?.match(/^\S*/)?.[0] || '';
    let highlighted = code;

    if (lang && hljs.getLanguage(lang)) {
        try {
            const result = hljs.highlight(code, { language: lang, ignoreIllegals: true });
            highlighted = result.value;
        } catch (err) {
            console.error('Highlight error for language', lang, ':', err);
            highlighted = hljs.highlightAuto(code).value;
        }
    } else {
        // Fallback to auto-detection
        const result = hljs.highlightAuto(code);
        highlighted = result.value;
    }

    const languageClass = lang ? `language-${lang} ` : '';
    return `<pre><code class="${languageClass}hljs">${highlighted}</code></pre>`;
};

export function activate(context: vscode.ExtensionContext) {

    const disposable = vscode.commands.registerCommand('mdreader.preview', () => {
        openPreview(context);
    });
    context.subscriptions.push(disposable);

    const fullRenderDisposable = vscode.commands.registerCommand('mdreader.fullRender', () => {
        openFullRender(context);
    });
    context.subscriptions.push(fullRenderDisposable);

    // Register Highlight.js languages (core only - keeps bundle lightweight)
    // These match the languages supported in SAMPLE.md and preview.css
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

    // Common aliases for better compatibility
    hljs.registerLanguage('js', javascript);
    hljs.registerLanguage('ts', typescript);
    hljs.registerLanguage('py', python);
    hljs.registerLanguage('cs', csharp);
    hljs.registerLanguage('c++', cpp);
    hljs.registerLanguage('shell', bash);
    hljs.registerLanguage('sh', bash);
    hljs.registerLanguage('md', markdownLang);

    // Registered ONCE. Never reveals/steals focus. Only updates if the
    // corresponding panel is open and the change belongs to the tracked doc.
    const changeDisposable = vscode.workspace.onDidChangeTextDocument(event => {
        const uriStr = event.document.uri.toString();
        const text = event.document.getText();
        if (
            previewPanel &&
            previewedDocUri &&
            uriStr === previewedDocUri.toString()
        ) {
            scheduleUpdate(text, context);
        }
        if (
            fullRenderPanel &&
            fullRenderedDocUri &&
            uriStr === fullRenderedDocUri.toString()
        ) {
            scheduleFullUpdate(text, context);
        }
    });
    context.subscriptions.push(changeDisposable);

    // Fallback: catch external changes (git pull, other editors) that don't
    // fire onDidChangeTextDocument but do land on disk + get saved.
    const saveDisposable = vscode.workspace.onDidSaveTextDocument(document => {
        const uriStr = document.uri.toString();
        const text = document.getText();
        if (
            previewPanel &&
            previewedDocUri &&
            uriStr === previewedDocUri.toString()
        ) {
            scheduleUpdate(text, context);
        }
        if (
            fullRenderPanel &&
            fullRenderedDocUri &&
            uriStr === fullRenderedDocUri.toString()
        ) {
            scheduleFullUpdate(text, context);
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
    const htmlContent = renderMarkdown(document.getText());

    if (previewPanel) {
        // Explicit user action, so revealing is expected here — but still
        // avoid stealing focus from the editor (per summary: simplified preview).
        previewPanel.reveal(vscode.ViewColumn.Beside, true); // preserveFocus = true
    } else {
        previewPanel = vscode.window.createWebviewPanel(
            'mdreader',
            'MD Reader Preview',
            { viewColumn: vscode.ViewColumn.Beside, preserveFocus: true },
            {
                enableScripts: false,
                retainContextWhenHidden: true,
                localResourceRoots: [vscode.Uri.joinPath(context.extensionUri, 'media')]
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

    previewPanel.webview.html = getWebviewContent(htmlContent, previewPanel.webview, context, false);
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
    const htmlContent = renderMarkdown(document.getText());
    const panelTitle = `MD Reader - ${document.fileName.split(/[\\/]/).pop() || 'MD'}`;

    if (fullRenderPanel) {
        // Update title in case user switched to a different Markdown file.
        // Opens in Active column (replaces MD editor for true "render" view).
        fullRenderPanel.title = panelTitle;
        fullRenderPanel.reveal(vscode.ViewColumn.Active, false);
    } else {
        fullRenderPanel = vscode.window.createWebviewPanel(
            'mdreader.full',
            panelTitle,
            { viewColumn: vscode.ViewColumn.Active, preserveFocus: false },
            {
                enableScripts: false,
                retainContextWhenHidden: true,
                localResourceRoots: [vscode.Uri.joinPath(context.extensionUri, 'media')]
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

    fullRenderPanel.webview.html = getWebviewContent(htmlContent, fullRenderPanel.webview, context, true);
}

function scheduleUpdate(text: string, context: vscode.ExtensionContext) {
    if (updateTimeout) clearTimeout(updateTimeout);
    updateTimeout = setTimeout(() => {
        updatePreviewContent(text, context);
    }, DEBOUNCE_MS);
}

function scheduleFullUpdate(text: string, context: vscode.ExtensionContext) {
    if (fullUpdateTimeout) clearTimeout(fullUpdateTimeout);
    fullUpdateTimeout = setTimeout(() => {
        updateFullRenderContent(text, context);
    }, DEBOUNCE_MS);
}

function updatePreviewContent(text: string, context: vscode.ExtensionContext) {
    if (!previewPanel) return;
    const htmlContent = renderMarkdown(text);
    // Only swaps HTML — never calls reveal(), so focus stays in the editor.
    previewPanel.webview.html = getWebviewContent(htmlContent, previewPanel.webview, context, false);
}

function updateFullRenderContent(text: string, context: vscode.ExtensionContext) {
    if (!fullRenderPanel) return;
    const htmlContent = renderMarkdown(text);
    fullRenderPanel.webview.html = getWebviewContent(htmlContent, fullRenderPanel.webview, context, true);
}

/**
 * Renders Markdown to HTML using a custom renderer for syntax highlighting.
 * Uses Highlight.js (with pre-registered languages) via marked.Renderer.code().
 * Always returns a string (synchronous).
 */
function renderMarkdown(text: string): string {
    return marked.parse(text, { renderer }) as string;
}

function getWebviewContent(htmlContent: string, webview: vscode.Webview, context: vscode.ExtensionContext, isFullRender: boolean = false): string {
    const cssUri = webview.asWebviewUri(
        vscode.Uri.joinPath(context.extensionUri, 'media', 'preview.css')
    );
    const highlightCssUri = webview.asWebviewUri(
        vscode.Uri.joinPath(context.extensionUri, 'media', 'highlight.css')
    );

    const title = isFullRender ? 'MD Reader Viewer' : 'MD Reader Preview';

    // Both preview (side-by-side) and full-render (in-place Active column) now use identical
    // clean content with no header or button — exactly as requested to match the previewer.
    const csp = `default-src 'none'; style-src ${webview.cspSource} 'unsafe-inline'; img-src ${webview.cspSource} https: data:;`;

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
<body>
    ${bodyContent}
</body>
</html>`;
}

export function deactivate() {
    if (updateTimeout) clearTimeout(updateTimeout);
    if (fullUpdateTimeout) clearTimeout(fullUpdateTimeout);
}