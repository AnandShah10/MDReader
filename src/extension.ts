import * as vscode from 'vscode';
import * as marked from 'marked';

let previewPanel: vscode.WebviewPanel | undefined;
let previewedDocUri: vscode.Uri | undefined;
let updateTimeout: NodeJS.Timeout | undefined;

const DEBOUNCE_MS = 150;

export function activate(context: vscode.ExtensionContext) {

    const disposable = vscode.commands.registerCommand('mdreader.preview', () => {
        openPreview(context);
    });
    context.subscriptions.push(disposable);

    // Registered ONCE. Never reveals/steals focus. Only updates if the
    // preview is already open and the change belongs to the previewed doc.
    const changeDisposable = vscode.workspace.onDidChangeTextDocument(event => {
        if (
            previewPanel &&
            previewedDocUri &&
            event.document.uri.toString() === previewedDocUri.toString()
        ) {
            scheduleUpdate(event.document.getText(), context);
        }
    });
    context.subscriptions.push(changeDisposable);

    // Fallback: catch external changes (git pull, other editors) that don't
    // fire onDidChangeTextDocument but do land on disk + get saved.
    const saveDisposable = vscode.workspace.onDidSaveTextDocument(document => {
        if (
            previewPanel &&
            previewedDocUri &&
            document.uri.toString() === previewedDocUri.toString()
        ) {
            scheduleUpdate(document.getText(), context);
        }
    });
    context.subscriptions.push(saveDisposable);

    context.subscriptions.push({
        dispose: () => {
            if (updateTimeout) clearTimeout(updateTimeout);
        }
    });
}

async function openPreview(context: vscode.ExtensionContext) {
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
    const htmlContent = await renderMarkdown(document.getText());

    if (previewPanel) {
        // Explicit user action, so revealing is expected here — but still
        // avoid stealing focus from the editor.
        previewPanel.reveal(vscode.ViewColumn.Beside, true); // preserveFocus = true
    } else {
        previewPanel = vscode.window.createWebviewPanel(
            'mdreader',
            'MD Reader Preview',
            { viewColumn: vscode.ViewColumn.Beside, preserveFocus: true },
            {
                // No scripts needed for a static preview — removes the XSS
                // vector entirely rather than trying to sanitize around it.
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

    previewPanel.webview.html = getWebviewContent(htmlContent, previewPanel.webview, context);
}

function scheduleUpdate(text: string, context: vscode.ExtensionContext) {
    if (updateTimeout) clearTimeout(updateTimeout);
    updateTimeout = setTimeout(() => {
        updatePreviewContent(text, context);
    }, DEBOUNCE_MS);
}

async function updatePreviewContent(text: string, context: vscode.ExtensionContext) {
    if (!previewPanel) return;
    const htmlContent = await renderMarkdown(text);
    // Only swaps HTML — never calls reveal(), so focus stays in the editor.
    previewPanel.webview.html = getWebviewContent(htmlContent, previewPanel.webview, context);
}

/**
 * Wraps marked.parse to guarantee a string is returned, even if a plugin
 * enables async rendering (in which case marked.parse() returns a Promise
 * and calling .toString() on it silently yields "[object Promise]").
 */
async function renderMarkdown(text: string): Promise<string> {
    const result = marked.parse(text, { async: false });
    const html = result instanceof Promise ? await result : result;
    return html as string;
}

function getWebviewContent(htmlContent: string, webview: vscode.Webview, context: vscode.ExtensionContext): string {
    const cssUri = webview.asWebviewUri(
        vscode.Uri.joinPath(context.extensionUri, 'media', 'preview.css')
    );
    // Strict CSP: no scripts allowed, styles only from this extension,
    // images allowed from the extension and https sources.
    const csp = [
        `default-src 'none'`,
        `style-src ${webview.cspSource}`,
        `img-src ${webview.cspSource} https: data:`
    ].join('; ');

    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta http-equiv="Content-Security-Policy" content="${csp}">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>MD Reader Preview</title>
    <link href="${cssUri}" rel="stylesheet">
</head>
<body>
    <div class="markdown-body">
        ${htmlContent}
    </div>
</body>
</html>`;
}

export function deactivate() {
    if (updateTimeout) clearTimeout(updateTimeout);
}