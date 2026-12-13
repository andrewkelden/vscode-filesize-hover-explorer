const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { pathToFileURL } = require('node:url');
const { runInNewContext } = require('node:vm');

const extensionSource = readFileSync(require.resolve('./extension'), 'utf8');
const FileType = { File: 1, Directory: 2, SymbolicLink: 64 };

function fileUri(filePath) {
	return {
		path: filePath,
		with: ({ path }) => fileUri(path),
		toString: () => pathToFileURL(filePath).href,
	};
}

function createEvent() {
	const listeners = new Set();
	return {
		event(listener) {
			listeners.add(listener);
			return { dispose: () => listeners.delete(listener) };
		},
		fire(uri) {
			for (const listener of listeners) {
				listener(uri);
			}
		},
		dispose() {
			listeners.clear();
		},
	};
}

function activateExtension(stat) {
	const change = createEvent();
	const create = createEvent();
	const remove = createEvent();
	const watcherPatterns = [];
	let watcherDisposed = false;
	let provider;
	const vscode = {
		Uri: { joinPath: (uri, part) => fileUri(path.posix.join(uri.path, part)) },
		FileType,
		FileDecoration: class {
			constructor(badge, tooltip) {
				this.badge = badge;
				this.tooltip = tooltip;
			}
		},
		EventEmitter: createEvent,
		Disposable: {
			from: (...disposables) => ({
				dispose: () => disposables.forEach((item) => item.dispose()),
			}),
		},
		workspace: {
			fs: { stat },
			createFileSystemWatcher(pattern) {
				watcherPatterns.push(pattern);
				return {
					onDidChange: change.event,
					onDidCreate: create.event,
					onDidDelete: remove.event,
					dispose: () => {
						watcherDisposed = true;
					},
				};
			},
		},
		window: {
			registerFileDecorationProvider(decorationProvider) {
				provider = decorationProvider;
				return {
					dispose: () => {
						provider = undefined;
					},
				};
			},
		},
	};
	const extensionModule = { exports: {} };
	runInNewContext(extensionSource, {
		module: extensionModule,
		require: (name) => (name === 'vscode' ? vscode : require(name)),
	});
	const context = { subscriptions: [] };
	/** @type {{ activate: (context: { subscriptions: Array<{ dispose: () => void }> }) => void }} */
	const extension = /** @type {any} */ (extensionModule.exports);
	extension.activate(context);

	return {
		get provider() {
			return provider;
		},
		get watcherDisposed() {
			return watcherDisposed;
		},
		watcherPatterns,
		change,
		create,
		remove,
		dispose: () => context.subscriptions.forEach((item) => item.dispose()),
	};
}

test('refreshes only requested directories through one shared watcher and disposes it', async () => {
	const extension = activateExtension(async () => ({
		type: FileType.File,
		size: 8,
	}));
	const changes = [];
	extension.provider.onDidChangeFileDecorations((uri) =>
		changes.push(uri.path),
	);

	extension.change.fire(fileUri('/workspace/src/first.txt'));
	assert.deepEqual(changes, []);
	await extension.provider.provideFileDecoration(
		fileUri('/workspace/src/first.txt'),
		{
			isCancellationRequested: false,
		},
	);
	await extension.provider.provideFileDecoration(
		fileUri('/workspace/docs/first.txt'),
		{
			isCancellationRequested: false,
		},
	);

	extension.change.fire(fileUri('/workspace/other/skipped.txt'));
	extension.change.fire(fileUri('/workspace/src/nested/skipped.txt'));
	extension.change.fire(fileUri('/workspace/Src/first.txt'));
	extension.create.fire(fileUri('/workspace/src/new.txt'));
	extension.remove.fire(fileUri('/workspace/docs/first.txt'));
	assert.deepEqual(changes, [
		'/workspace/Src/first.txt',
		'/workspace/src/new.txt',
		'/workspace/docs/first.txt',
	]);
	assert.deepEqual(extension.watcherPatterns, ['**/*']);

	extension.dispose();
	assert.equal(extension.provider, undefined);
	assert.equal(extension.watcherDisposed, true);
	extension.change.fire(fileUri('/workspace/src/first.txt'));
	assert.equal(changes.length, 3);
});

test('reads a file size once and handles symlink types and missing resources', async () => {
	const reads = [];
	const extension = activateExtension(async (uri) => {
		reads.push(uri.path);
		if (uri.path.endsWith('/missing')) {
			throw new Error('File not found');
		}
		const type = uri.path.endsWith('/file-link')
			? FileType.File
			: FileType.Directory;
		return { type: type | FileType.SymbolicLink, size: 64 };
	});
	const token = { isCancellationRequested: false };
	const getDecoration = (filePath) =>
		extension.provider.provideFileDecoration(fileUri(filePath), token);

	const first = await getDecoration('/workspace/src/file-link');
	assert.equal(first.tooltip, 'Size: 64 B');
	assert.equal(first.badge, undefined);
	assert.equal(await getDecoration('/workspace/src/folder-link'), undefined);
	assert.equal(await getDecoration('/workspace/src/missing'), undefined);
	assert.deepEqual(reads, [
		'/workspace/src/file-link',
		'/workspace/src/folder-link',
		'/workspace/src/missing',
	]);
	extension.dispose();
});

test('skips cancelled requests and drops results cancelled during the stat', async () => {
	const token = { isCancellationRequested: true };
	let reads = 0;
	const extension = activateExtension(async () => {
		reads++;
		token.isCancellationRequested = true;
		return { type: FileType.File, size: 32 };
	});
	const uri = fileUri('/workspace/src/file.txt');
	assert.equal(
		await extension.provider.provideFileDecoration(uri, token),
		undefined,
	);
	assert.equal(reads, 0);
	token.isCancellationRequested = false;
	assert.equal(
		await extension.provider.provideFileDecoration(uri, token),
		undefined,
	);
	assert.equal(reads, 1);
	extension.dispose();
});
