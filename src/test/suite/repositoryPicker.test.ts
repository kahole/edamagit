import * as assert from 'assert';
import { Uri } from 'vscode';
import MagitUtils from '../../utils/magitUtils';
import { PickMenuUtil } from '../../menu/pickMenu';
import { Repository } from '../../typings/git';

suite('Repository picker', () => {
  const extension = require('../../extension');
  const parent = { rootUri: Uri.file('/workspace') } as Repository;
  const nested = { rootUri: Uri.file('/workspace/nested') } as Repository;
  let originalApi: any;
  let originalShowMenu: typeof PickMenuUtil.showMenu;

  setup(() => {
    originalApi = extension.gitApi;
    originalShowMenu = PickMenuUtil.showMenu;
    extension.gitApi = { repositories: [parent, nested] };
  });

  teardown(() => {
    extension.gitApi = originalApi;
    PickMenuUtil.showMenu = originalShowMenu;
  });

  test('normal discovery uses the innermost repository without prompting', async () => {
    PickMenuUtil.showMenu = async () => { throw new Error('Unexpected picker'); };
    assert.strictEqual(await MagitUtils.discoverRepo(Uri.file('/workspace/nested/file')), nested);
  });

  test('forced selection ignores the current file and includes parent and nested repositories', async () => {
    PickMenuUtil.showMenu = async <T>(items: any[], placeholder?: string): Promise<T> => {
      assert.strictEqual(placeholder, 'Which repository?');
      assert.deepStrictEqual(items.slice(0, 2).map(item => item.meta.repository), [parent, nested]);
      return items[0].meta;
    };
    assert.strictEqual(await MagitUtils.discoverRepo(Uri.file('/workspace/nested/file'), true), parent);
  });

  test('forced selection prompts even with a single repository and allows cancellation', async () => {
    extension.gitApi = { repositories: [parent] };
    let prompted = false;
    PickMenuUtil.showMenu = async <T>(): Promise<T> => {
      prompted = true;
      return undefined!;
    };
    assert.strictEqual(await MagitUtils.discoverRepo(undefined, true), undefined);
    assert.strictEqual(prompted, true);
  });
});
