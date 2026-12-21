import * as assert from 'assert';
import { TextDocument, TextDocumentShowOptions, TextEditor, Uri, ViewColumn } from 'vscode';
import '../../extension';
import { openChangedFile, OpenChangedFileDeps } from '../../commands/visitAtPointCommands';

suite('visit-at-point commands', () => {
  test('openChangedFile - opens text files via openTextDocument and showTextDocument', async () => {
    const uri = Uri.parse('file:///repo/README.md');
    const fakeDoc = { uri } as TextDocument;
    const fakeEditor = { document: fakeDoc } as TextEditor;
    const calls: { show?: { doc: TextDocument; options?: TextDocumentShowOptions }; exec?: unknown[] } = {};

    const deps: OpenChangedFileDeps = {
      openTextDocument: async () => fakeDoc,
      showTextDocument: async (doc, options) => {
        calls.show = { doc, options };
        return fakeEditor;
      },
      executeCommand: async (...args) => {
        calls.exec = args;
        return undefined;
      },
      showDocumentColumn: () => ViewColumn.Beside
    };

    const result = await openChangedFile(uri, deps);

    assert.strictEqual(result, fakeEditor);
    assert.strictEqual(calls.show?.doc, fakeDoc);
    assert.deepStrictEqual(calls.show?.options, { viewColumn: ViewColumn.Beside, preview: false });
    assert.strictEqual(calls.exec, undefined);
  });

  test('openChangedFile - falls back to vscode.open when openTextDocument rejects (e.g. PNG)', async () => {
    const uri = Uri.parse('file:///repo/image.png');
    let showCalled = false;
    let execArgs: unknown[] | undefined;

    const deps: OpenChangedFileDeps = {
      openTextDocument: async () => {
        throw new Error('cannot open file:///repo/image.png. Detail: Files that are binary cannot be opened as text');
      },
      showTextDocument: async () => {
        showCalled = true;
        return {} as TextEditor;
      },
      executeCommand: async (...args) => {
        execArgs = args;
        return undefined;
      },
      showDocumentColumn: () => ViewColumn.Active
    };

    await openChangedFile(uri, deps);

    assert.strictEqual(showCalled, false);
    assert.deepStrictEqual(execArgs, ['vscode.open', uri, { viewColumn: ViewColumn.Active, preview: false }]);
  });
});
