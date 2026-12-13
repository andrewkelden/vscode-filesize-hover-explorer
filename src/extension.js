const vscode = require('vscode');
const { formatFileSize } = require('./formatFileSize');

class FileSizeDecorationProvider {
	constructor() {
		this._onDidChangeFileDecorations = new vscode.EventEmitter();
		this.onDidChangeFileDecorations = this._onDidChangeFileDecorations.event;
		this._requestedDirectories = new Set();

		// A string pattern subscribes to VS Code's existing workspace file events.
		const watcher = vscode.workspace.createFileSystemWatcher('**/*');
		/** @param {vscode.Uri} uri */
		const refresh = (uri) => {
			if (this._requestedDirectories.has(parentDirectoryKey(uri))) {
				this._onDidChangeFileDecorations.fire(uri);
			}
		};

		this._subscriptions = vscode.Disposable.from(
			watcher,
			watcher.onDidChange(refresh),
			watcher.onDidCreate(refresh),
			watcher.onDidDelete(refresh),
			this._onDidChangeFileDecorations,
		);
	}

	/**
	 * @param {vscode.Uri} uri
	 * @param {vscode.CancellationToken} token
	 */
	async provideFileDecoration(uri, token) {
		if (token.isCancellationRequested) {
			return;
		}

		// Track the parent before reading the stat so an in-flight request can be refreshed.
		this._requestedDirectories.add(parentDirectoryKey(uri));

		let stat;
		try {
			stat = await vscode.workspace.fs.stat(uri);
		} catch (error) {
			// A resource can disappear or its filesystem can become unavailable.
			return;
		}

		if (
			token.isCancellationRequested ||
			(stat.type & vscode.FileType.File) === 0
		) {
			return;
		}

		return new vscode.FileDecoration(
			undefined,
			`Size: ${formatFileSize(stat.size)}`,
		);
	}

	dispose() {
		this._subscriptions.dispose();
		this._requestedDirectories.clear();
	}
}

/** @param {vscode.Uri} uri */
function parentDirectoryKey(uri) {
	const parent = vscode.Uri.joinPath(uri, '..');
	// Workspace events can use the path spelling on disk on case-insensitive filesystems.
	return parent.with({ path: parent.path.toLowerCase() }).toString();
}

/** @param {vscode.ExtensionContext} context */
function activate(context) {
	const provider = new FileSizeDecorationProvider();
	context.subscriptions.push(
		vscode.window.registerFileDecorationProvider(provider),
		provider,
	);
}

module.exports = { activate };
