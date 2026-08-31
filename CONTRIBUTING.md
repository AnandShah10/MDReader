# Contributing to MD Reader

Thank you for your interest in contributing to **MD Reader**! We welcome contributions of all kinds, including bug reports, feature requests, documentation improvements, and code changes.

## How to Contribute

1. **Fork the Repository**
   - Fork [https://github.com/AnandShah10/MDReader](https://github.com/AnandShah10/MDReader) on GitHub.

2. **Clone Your Fork**
   ```bash
   git clone https://github.com/YOUR_USERNAME/MDReader.git
   cd MDReader
   ```

3. **Create a Feature Branch**
   ```bash
   git checkout -b feature/amazing-feature
   ```
   (Or `bugfix/issue-description` for fixes.)

4. **Make Your Changes**
   - Follow the existing code style.
   - Update documentation (README.md, this file, CHANGELOG.md) as needed.
   - For CSS changes, test in the webview preview.
   - For new features (e.g. more languages in Highlight.js), update `src/extension.ts` and `media/preview.css`.
   - Ensure the preview works with the new toolbar, syntax highlighting, and editor icon.

5. **Test Your Changes**
   - Run `npm install` (if adding deps).
   - Compile: `npm run compile`.
   - Press **F5** to launch the extension development host.
   - Test with various Markdown files (see `SAMPLE.md` for comprehensive test content with code blocks).
   - Verify:
     - Live updates (debounced).
     - Syntax highlighting for multiple languages.
     - Toolbar button opens original file.
     - No console errors, respects CSP.

6. **Commit Your Changes**
   ```bash
   git commit -m 'Add some amazing feature'
   ```
   Use conventional commit messages where possible.

7. **Push and Open a Pull Request**
   ```bash
   git push origin feature/amazing-feature
   ```
   - Open a PR against the `main` branch.
   - Describe your changes, reference any related issues.

## Development Setup

See the [Installation](README.md#manual-installation-development) section in README.md.

Key files:
- `src/extension.ts` – Core logic, webview, marked + Highlight.js setup, message handling.
- `media/preview.css` – All styling (toolbar, markdown-body, hljs).
- `media/highlight.css` – Highlight.js GitHub theme.
- `package.json` – Commands, menus (editor/title, editor/context), dependencies.

## Code of Conduct

- Be respectful and inclusive.
- Focus on improving the Markdown preview experience.
- Keep the extension lightweight and secure (maintain strict CSP).

## Need Help?

- Open an [issue](https://github.com/AnandShah10/MDReader/issues).
- Check the [README](README.md) or [CHANGELOG](CHANGELOG.md).

Contributions like adding support for more languages, dark mode, or new Markdown extensions (via `marked` plugins) are especially welcome!

---

*Built with ❤️ by the VS Code community and Anand Shah.*