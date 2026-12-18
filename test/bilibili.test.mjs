import assert from 'node:assert/strict';
import test from 'node:test';
import { BiliClient, BiliError, absorbSetCookie, getMixinKey, normalizeDynamicItem, signWbi } from '../lib/bilibili.js';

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

test('dynamicsPage signs the space feed and normalizes opus, upload and forward items', async () => {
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
    if (url.pathname === '/x/polymer/web-dynamic/v1/feed/space') {
      return jsonResponse({ code: 0, data: {
        offset: 'next_offset', has_more: true,
        items: [
          {
            id_str: '9001', type: 'DYNAMIC_TYPE_WORD',
            basic: { jump_url: '//www.bilibili.com/opus/9001' },
            modules: {
              module_author: { name: '测试主播', pub_ts: '1765000000' },
              module_dynamic: { major: { type: 'MAJOR_TYPE_OPUS', opus: {
                title: '一条动态', summary: { text: '正文 &amp; 内容' },
                pics: [{ url: '//i0.hdslb.com/a.jpg' }, { url: 'https://i0.hdslb.com/b.jpg' }],
                jump_url: '//www.bilibili.com/opus/9001',
              } } },
              module_tag: { text: '置顶' },
            },
          },
          {
            id_str: '9002', type: 'DYNAMIC_TYPE_AV',
            basic: { jump_url: '' },
            modules: {
              module_author: { name: '测试主播', pub_ts: '1765000100' },
              module_dynamic: {
                desc: { text: '投稿了视频' },
                major: { type: 'MAJOR_TYPE_ARCHIVE', archive: {
                  bvid: 'BV1DYN', title: '普通投稿', desc: '视频简介', cover: '//i0.hdslb.com/c.jpg',
                  duration_text: '03:21', jump_url: '//www.bilibili.com/video/BV1DYN',
                } },
              },
            },
          },
          {
            id_str: '9003', type: 'DYNAMIC_TYPE_FORWARD',
            basic: { jump_url: '' },
            modules: {
              module_author: { name: '测试主播', pub_ts: '1765000200' },
              module_dynamic: { desc: { text: '转发评论' } },
            },
            orig: {
              id_str: '8001', type: 'DYNAMIC_TYPE_DRAW', basic: { jump_url: '//www.bilibili.com/opus/8001' },
              modules: {
                module_author: { name: '原作者' },
                module_dynamic: { major: { type: 'MAJOR_TYPE_OPUS', opus: {
                  title: '原动态标题', summary: { text: '原动态正文' }, pics: [{ url: '//i0.hdslb.com/d.jpg' }],
                } } },
              },
            },
          },
        ],
      } });
    }
    throw new Error(`unexpected request ${url.href}`);
  };
  const client = new BiliClient({ cookies: { SESSDATA: 'session-secret' } }, { fetchImpl: fakeFetch });
  const page = await client.dynamicsPage(52522);
  assert.equal(page.items.length, 3);
  assert.equal(page.offset, 'next_offset');
  assert.equal(page.hasMore, true);
  assert.deepEqual(page.items[0], {
    id: '9001', type: 'DYNAMIC_TYPE_WORD', pinned: true, pubdate: 1765000000, authorName: '测试主播',
    title: '一条动态', text: '正文 & 内容',
    images: ['https://i0.hdslb.com/a.jpg', 'https://i0.hdslb.com/b.jpg'],
    url: 'https://www.bilibili.com/opus/9001',
  });
  assert.equal(page.items[1].title, '普通投稿');
  assert.equal(page.items[1].text, '投稿了视频\n\n视频简介');
  assert.equal(page.items[1].images[0], 'https://i0.hdslb.com/c.jpg');
  assert.deepEqual(page.items[1].video, {
    bvid: 'BV1DYN', title: '普通投稿', cover: 'https://i0.hdslb.com/c.jpg', durationSec: 201,
  });
  assert.equal(page.items[1].pinned, false);
  assert.equal(page.items[2].title, '转发 @原作者 的动态「原动态标题」');
  assert.equal(page.items[2].text, '转发评论');
  assert.equal(page.items[2].images[0], 'https://i0.hdslb.com/d.jpg');
  assert.deepEqual(page.items[2].origin, {
    id: '8001', type: 'DYNAMIC_TYPE_DRAW', authorName: '原作者', title: '原动态标题',
    text: '原动态正文', images: ['https://i0.hdslb.com/d.jpg'], url: 'https://www.bilibili.com/opus/8001',
  });
  assert.equal(normalizeDynamicItem({ id_str: 'missing-author', type: 'DYNAMIC_TYPE_WORD', modules: {} }).title, 'B 站动态');
  assert.equal(normalizeDynamicItem({ type: 'DYNAMIC_TYPE_WORD' }), null);

  const feed = requests.find((request) => request.url.pathname === '/x/polymer/web-dynamic/v1/feed/space');
  assert.equal(feed.url.searchParams.get('host_mid'), '52522');
  assert.equal(feed.url.searchParams.get('offset'), '');
  assert.equal(feed.url.searchParams.get('timezone_offset'), '-480');
  assert.match(feed.url.searchParams.get('features') ?? '', /opusBigCover/);
  assert.match(feed.url.searchParams.get('w_rid') ?? '', /^[a-f0-9]{32}$/);
  assert.equal(feed.headers.Referer, 'https://space.bilibili.com/52522/dynamic');
  assert.equal(feed.headers.Origin, 'https://space.bilibili.com');
  assert.equal(feed.headers.Cookie, 'SESSDATA=session-secret');
});

test('liveStatuses sends uids[] without cookies and normalizes public live-room fields', async () => {
  const requests = [];
  const fakeFetch = async (input, init = {}) => {
    const url = new URL(String(input));
    requests.push({ url, headers: init.headers ?? {} });
    assert.equal(url.hostname, 'api.live.bilibili.com');
    assert.equal(url.pathname, '/room/v1/Room/get_status_info_by_uids');
    assert.deepEqual(url.searchParams.getAll('uids[]'), ['52522', '2']);
    return jsonResponse({ code: 0, data: {
      52522: {
        uid: 52522, uname: '露蒂丝', face: '//i0.hdslb.com/face.jpg', title: '直播 <em>回放</em>',
        room_id: 310, live_status: 1, live_time: 1797300000, area_v2_name: '虚拟主播',
      },
      2: { uid: 2, uname: '未开播', room_id: 0, live_status: 0, title: '', live_time: 0 },
    } });
  };
  const client = new BiliClient({ cookies: { SESSDATA: 'must-not-leak' } }, { fetchImpl: fakeFetch });
  const result = await client.liveStatuses([52522, 52522, 0, 2, -1, 'bad']);
  assert.equal(requests.length, 1);
  assert.equal(JSON.stringify(requests[0].headers).includes('must-not-leak'), false);
  assert.deepEqual(Object.keys(result).sort(), ['2', '52522']);
  assert.deepEqual(result['52522'], {
    mid: 52522, uname: '露蒂丝', face: 'https://i0.hdslb.com/face.jpg', title: '直播 回放',
    areaName: '虚拟主播', roomId: 310, liveStatus: 1, liveTime: 1797300000, url: 'https://live.bilibili.com/310',
  });
  assert.equal(result['2'].liveStatus, 0);
  assert.equal(result['2'].url, '');
  const empty = new BiliClient({}, { fetchImpl: async () => { throw new Error('should not fetch'); } });
  assert.deepEqual(await empty.liveStatuses([]), {});
});

test('searchUsers signs the WBI creator search and maps cleaned candidate fields', async () => {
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
    if (url.pathname === '/x/web-interface/wbi/search/type') {
      return jsonResponse({ code: 0, data: {
        numResults: 49, numPages: 10,
        result: [
          {
            mid: 52522, uname: '<em class="keyword">露蒂丝</em>',
            upic: '//i0.hdslb.com/bfs/face/abc.jpg', fans: 340000, videos: 300,
            usign: '<em>直播</em> & 聊天', official_verify: { type: 0, desc: 'bilibili 直播高能主播' },
          },
          { mid: 'not-a-number', uname: 'bad' },
          { mid: 2, uname: '<em></em>', upic: '', fans: -1, videos: 'NaN' },
        ],
      } });
    }
    throw new Error(`unexpected request ${url.href}`);
  };
  const client = new BiliClient({ cookies: { SESSDATA: 'session-secret' } }, { fetchImpl: fakeFetch });
  const found = await client.searchUsers('  露蒂丝  ', 2, 50);
  assert.deepEqual(found, {
    keyword: '露蒂丝', page: 2, pageSize: 20, total: 49, totalPages: 10,
    items: [{
      mid: 52522, uname: '露蒂丝', face: 'https://i0.hdslb.com/bfs/face/abc.jpg',
      fans: 340000, videos: 300, sign: '直播 & 聊天', officialDesc: 'bilibili 直播高能主播',
    }],
  });
  assert.equal(requests.length, 2);
  assert.equal(requests[0].url.pathname, '/x/web-interface/nav');
  const search = requests[1];
  assert.equal(search.url.hostname, 'api.bilibili.com');
  assert.equal(search.url.pathname, '/x/web-interface/wbi/search/type');
  assert.equal(search.url.searchParams.get('search_type'), 'bili_user');
  assert.equal(search.url.searchParams.get('keyword'), '露蒂丝');
  assert.equal(search.url.searchParams.get('page'), '2');
  assert.equal(search.url.searchParams.get('page_size'), '20');
  assert.match(search.url.searchParams.get('w_rid') ?? '', /^[a-f0-9]{32}$/);
  assert.match(search.url.searchParams.get('wts') ?? '', /^\d+$/);
  assert.equal(search.headers.Cookie, 'SESSDATA=session-secret');

  await assert.rejects(() => client.searchUsers('   '), (error) => error instanceof BiliError && error.code === 'BAD_KEYWORD');
});

test('searchUsers reports Bilibili rate limits as a dedicated search error', async () => {
  let calls = 0;
  const blocked = new BiliClient({}, {
    fetchImpl: async (input) => {
      calls += 1;
      const url = new URL(String(input));
      if (url.pathname === '/x/web-interface/nav') {
        return jsonResponse({ code: 0, data: { wbi_img: {
          img_url: `https://i0.hdslb.com/bfs/wbi/${IMG_KEY}.png`,
          sub_url: `https://i0.hdslb.com/bfs/wbi/${SUB_KEY}.png`,
        } } });
      }
      assert.equal(url.pathname, '/x/web-interface/wbi/search/type');
      return jsonResponse({ code: -412, message: '请求被拦截' });
    },
  });
  await assert.rejects(() => blocked.searchUsers('露蒂丝'), (error) => (
    error instanceof BiliError && error.code === 'BILI_SEARCH_BLOCKED' && error.message.includes('暂时限流')
  ));
  assert.equal(calls, 2);
});

test('searchUsers lists each creator UID at most once when Bilibili repeats a row', async () => {
  const fakeFetch = async (input) => {
    const url = new URL(String(input));
    if (url.pathname === '/x/web-interface/nav') {
      return jsonResponse({ code: 0, data: { wbi_img: {
        img_url: `https://i0.hdslb.com/bfs/wbi/${IMG_KEY}.png`,
        sub_url: `https://i0.hdslb.com/bfs/wbi/${SUB_KEY}.png`,
      } } });
    }
    assert.equal(url.pathname, '/x/web-interface/wbi/search/type');
    return jsonResponse({ code: 0, data: {
      numResults: 3, numPages: 1,
      result: [
        { mid: 52522, uname: '露蒂丝', fans: 1, videos: 1 },
        { mid: '52522', uname: '露蒂丝（重复行）', fans: 9, videos: 9 },
        { mid: 777, uname: '露蒂丝二号', fans: 2, videos: 2 },
        { mid: 0, uname: '无 UID' },
      ],
    } });
  };
  const client = new BiliClient({}, { fetchImpl: fakeFetch });
  const found = await client.searchUsers('露蒂丝');
  assert.deepEqual(found.items.map((item) => [item.mid, item.uname, item.fans]), [
    [52522, '露蒂丝', 1],
    [777, '露蒂丝二号', 2],
  ]);
  assert.equal(found.total, 3);
  assert.equal(found.pageSize, 10);
});
