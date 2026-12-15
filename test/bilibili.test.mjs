import assert from 'node:assert/strict';
import test from 'node:test';
import { BiliClient, BiliError, absorbSetCookie, getMixinKey, signWbi } from '../lib/bilibili.js';

const IMG_KEY = '7cd084941338484aae1ad9425b84077c';
const SUB_KEY = '4932caff0ff746eab6f01bf08b70ac45';

function jsonResponse(payload, headers = {}) {
  const normalized = Array.isArray(headers) ? headers : { 'content-type': 'application/json', ...headers };
  return new Response(JSON.stringify(payload), { status: 200, headers: normalized });
}

test('WBI key mixing and signing match the published example vector', () => {
  assert.equal(getMixinKey(IMG_KEY, SUB_KEY), 'ea1db124af3c7062474693fa704f4ff8');
  assert.equal(
    signWbi({ foo: '114', bar: '514', zab: '1919810' }, IMG_KEY, SUB_KEY, 1702204169000),
    'bar=514&foo=114&wts=1702204169&zab=1919810&w_rid=8f6f2b5b3d485fe1886cec6a0be8c5d4',
  );
  // Characters stripped by Bilibili's WBI algorithm cannot change the signature.
  assert.equal(
    signWbi({ foo: "1'1!4" }, IMG_KEY, SUB_KEY, 1702204169000),
    signWbi({ foo: '114' }, IMG_KEY, SUB_KEY, 1702204169000),
  );
});

test('cookie jar absorbs multiple Set-Cookie headers and removes cleared cookies', () => {
  const headers = new Headers();
  headers.append('set-cookie', 'a=1; Path=/; HttpOnly');
  headers.append('set-cookie', 'b=he=llo; Path=/');
  const jar = absorbSetCookie({}, headers);
  assert.deepEqual(jar, { a: '1', b: 'he=llo' });
  absorbSetCookie(jar, ['a=; Max-Age=0', 'c=3; Path=/']);
  assert.deepEqual(jar, { b: 'he=llo', c: '3' });
});

test('uploadsPage uses WBI signing, sends cookies and maps Bilibili fields', async () => {
  const requests = [];
  const fakeFetch = async (input, init = {}) => {
    const url = new URL(String(input));
    requests.push({ url, headers: init.headers ?? {} });
    if (url.pathname === '/x/web-interface/nav') {
      return jsonResponse({ code: 0, data: { wbi_img: {
        img_url: `https://i0.hdslb.com/bfs/wbi/${IMG_KEY}.png`,
        sub_url: `https://i0.hdslb.com/bfs/wbi/${SUB_KEY}.png`,
      } } });
    }
    if (url.pathname === '/x/space/wbi/arc/search') {
      return jsonResponse({ code: 0, data: { list: { vlist: [{
        bvid: 'BV1TEST', title: '<em>直播回放</em>&amp; 切片', description: '<b>说明</b>',
        pic: 'https://i0.hdslb.com/cover.jpg', length: '1:02:03', created: 1765000000,
        tname: '直播', season_id: 0,
      }] } } });
    }
    throw new Error(`unexpected request ${url.href}`);
  };
  const client = new BiliClient({ cookies: { SESSDATA: 'session-secret' } }, { fetchImpl: fakeFetch });
  const page = await client.uploadsPage(42, 1, 30);

  assert.equal(page.length, 1);
  assert.deepEqual(page[0], {
    bvid: 'BV1TEST', title: '直播回放 & 切片', description: '说明', cover: 'https://i0.hdslb.com/cover.jpg',
    durationSec: 3723, pubdate: 1765000000, tname: '直播', seasonId: 0,
  });
  assert.equal(requests.length, 2);
  assert.equal(requests[0].url.pathname, '/x/web-interface/nav');
  const search = requests[1];
  assert.equal(search.url.pathname, '/x/space/wbi/arc/search');
  assert.equal(search.url.searchParams.get('mid'), '42');
  assert.equal(search.url.searchParams.get('ps'), '30');
  assert.equal(search.url.searchParams.get('pn'), '1');
  assert.equal(search.url.searchParams.get('order'), 'pubdate');
  assert.match(search.url.searchParams.get('wts') ?? '', /^\d+$/);
  assert.match(search.url.searchParams.get('w_rid') ?? '', /^[a-f0-9]{32}$/);
  assert.equal(search.headers.Cookie, 'SESSDATA=session-secret');
});

test('Bilibili login errors surface as AUTH_REQUIRED', async () => {
  const client = new BiliClient({ cookies: { SESSDATA: 'expired' } }, {
    fetchImpl: async () => jsonResponse({ code: -101, message: '账号未登录' }),
  });
  await assert.rejects(() => client.userCard(42), (error) => error instanceof BiliError && error.code === 'AUTH_REQUIRED');
});

test('collectionDirectory and seriesPage use WBI and map standalone replay entries', async () => {
  const requests = [];
  const fakeFetch = async (input, init = {}) => {
    const url = new URL(String(input));
    requests.push(url);
    if (url.pathname === '/x/web-interface/nav') {
      return jsonResponse({ code: 0, data: { wbi_img: {
        img_url: `https://i0.hdslb.com/bfs/wbi/${IMG_KEY}.png`,
        sub_url: `https://i0.hdslb.com/bfs/wbi/${SUB_KEY}.png`,
      } } });
    }
    if (url.pathname === '/x/polymer/web-space/seasons_series_list') {
      return jsonResponse({ code: 0, data: { items_lists: {
        page: { page_num: 1, page_size: 20, total: 4 },
        seasons_list: [
          { meta: { season_id: 123, name: '<em>往期录播</em>', description: '完整直播录像', total: '6' } },
          { meta: { name: '没有 id 的条目' } },
        ],
        series_list: [
          { meta: { series_id: 214408, name: '直播回放', description: '直播回放 &amp; 杂谈', total: 1267 } },
        ],
      } } });
    }
    if (url.pathname === '/x/series/archives') {
      return jsonResponse({ code: 0, data: { archives: [
        { bvid: 'BV1REPLAY', title: '<em>昨晚直播回放</em>', desc: '完整录像', pic: 'https://i0.hdslb.com/replay.jpg', duration: 3723, pubdate: 1797266402 },
        { bvid: 'BV1NOSUBTITLE', title: '另一场回放', desc: '', duration: 61, pubdate: 1797266500 },
      ] } });
    }
    throw new Error(`unexpected request ${url.href}`);
  };
  const client = new BiliClient({}, { fetchImpl: fakeFetch });
  const directory = await client.collectionDirectory(52522, 1, 50);
  assert.deepEqual(directory, {
    items: [
      { kind: 'season', id: '123', title: '往期录播', description: '完整直播录像', total: 6 },
      { kind: 'series', id: '214408', title: '直播回放', description: '直播回放 & 杂谈', total: 1267 },
    ],
    page: { num: 1, size: 20, total: 4 },
  });
  const list = await client.seriesPage(52522, 214408, 2, 30);
  assert.deepEqual(list, [
    { bvid: 'BV1REPLAY', title: '昨晚直播回放', description: '完整录像', cover: 'https://i0.hdslb.com/replay.jpg', durationSec: 3723, pubdate: 1797266402, tname: '', seriesId: 214408 },
    { bvid: 'BV1NOSUBTITLE', title: '另一场回放', description: '', cover: '', durationSec: 61, pubdate: 1797266500, tname: '', seriesId: 214408 },
  ]);

  const directoryRequest = requests.find((url) => url.pathname === '/x/polymer/web-space/seasons_series_list');
  assert.equal(directoryRequest.searchParams.get('mid'), '52522');
  assert.equal(directoryRequest.searchParams.get('page_num'), '1');
  assert.equal(directoryRequest.searchParams.get('page_size'), '20', 'Bilibili rejects directory page sizes above 20');
  assert.equal(directoryRequest.searchParams.get('web_location'), '333.999');
  assert.match(directoryRequest.searchParams.get('w_rid') ?? '', /^[a-f0-9]{32}$/);
  const seriesRequest = requests.find((url) => url.pathname === '/x/series/archives');
  assert.equal(seriesRequest.searchParams.get('mid'), '52522');
  assert.equal(seriesRequest.searchParams.get('series_id'), '214408');
  assert.equal(seriesRequest.searchParams.get('pn'), '2');
  assert.equal(seriesRequest.searchParams.get('ps'), '30');
  assert.equal(seriesRequest.searchParams.get('sort'), 'desc');
  assert.match(seriesRequest.searchParams.get('w_rid') ?? '', /^[a-f0-9]{32}$/);
});

test('credential snapshot omits unavailable optional fields and is JSON-representable', () => {
  const client = new BiliClient({ cookies: { SESSDATA: 'session-secret', bili_jct: 'csrf' } });
  const snapshot = client.snapshot();

  assert.equal(Object.hasOwn(snapshot, 'refreshToken'), false);
  assert.equal(Object.hasOwn(snapshot, 'acTimeValue'), false);
  assert.deepEqual(snapshot.cookies, { SESSDATA: 'session-secret', bili_jct: 'csrf' });
  assert.deepEqual(JSON.parse(JSON.stringify(snapshot)), snapshot);

  client.refreshToken = 'refresh-token';
  client.acTimeValue = 1765100000;
  assert.equal(client.snapshot().refreshToken, 'refresh-token');
  assert.equal(client.snapshot().acTimeValue, 1765100000);
});

test('refreshCookie follows Bilibili cookie/info, refresh and confirm flow', async () => {
  const calls = [];
  const fakeFetch = async (input) => {
    const url = new URL(String(input));
    calls.push(url);
    if (url.pathname === '/x/passport-login/web/cookie/info') {
      assert.equal(url.searchParams.get('csrf'), 'csrf-1');
      return jsonResponse({ code: 0, data: { refresh: true, timestamp: 1765100000 } });
    }
    if (url.pathname === '/x/passport-login/web/cookie/refresh') {
      assert.equal(url.searchParams.get('csrf'), 'csrf-1');
      assert.equal(url.searchParams.get('refresh_csrf'), 'refresh-csrf-1');
      assert.equal(url.searchParams.get('refresh_token'), 'refresh-token-1');
      assert.equal(url.searchParams.get('timestamp'), '1765100000');
      return jsonResponse({ code: 0, data: { refresh_token: 'refresh-token-2' } }, [
        ['content-type', 'application/json'],
        ['set-cookie', 'SESSDATA=session-2; Path=/; HttpOnly'],
        ['set-cookie', 'bili_jct=csrf-2; Path=/'],
        ['set-cookie', 'refresh_csrf=refresh-csrf-2; Path=/'],
      ]);
    }
    if (url.pathname === '/x/passport-login/web/confirm/refresh') {
      assert.equal(url.searchParams.get('csrf'), 'csrf-2');
      assert.equal(url.searchParams.get('refresh_token'), 'refresh-token-2');
      return jsonResponse({ code: 0, data: {} });
    }
    throw new Error(`unexpected request ${url.href}`);
  };
  const client = new BiliClient({
    cookies: { SESSDATA: 'session-1', bili_jct: 'csrf-1', refresh_csrf: 'refresh-csrf-1' },
    refreshToken: 'refresh-token-1',
  }, { fetchImpl: fakeFetch });

  const snapshot = await client.refreshCookie();
  assert.equal(calls.length, 3);
  assert.equal(snapshot.cookies.SESSDATA, 'session-2');
  assert.equal(snapshot.cookies.bili_jct, 'csrf-2');
  assert.equal(snapshot.refreshToken, 'refresh-token-2');
  assert.equal(snapshot.acTimeValue, 1765100000);
});

test('subtitleBody normalizes timestamps and never sends cookies to the subtitle host', async () => {
  let seenHeaders;
  const client = new BiliClient({ cookies: { SESSDATA: 'x' } }, {
    fetchImpl: async (_input, init = {}) => {
      seenHeaders = init.headers;
      return jsonResponse({ body: [
        { from: 5.2, to: 7.5, content: '大家好 <b>欢迎</b>' },
        { from: 60, to: 62, content: ' ' },
      ] });
    },
  });
  const lines = await client.subtitleBody('//sub.example.test/x.json');
  assert.deepEqual(lines, [{ from: 5.2, to: 7.5, text: '大家好 欢迎' }]);
  assert.equal(seenHeaders.Cookie, undefined);
  assert.equal(seenHeaders.Referer, 'https://www.bilibili.com/');
});
