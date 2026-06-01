import {
  resolveMediaPayload,
  resolveMediaUrl,
  shouldResolveMediaPath,
} from './media-url.util';

describe('media-url.util', () => {
  const base = 'https://xiaoyouyuer.tos-cn-beijing.volces.com';

  it('games/foods 拼接 CDN', () => {
    expect(resolveMediaUrl('/assets/content/games/a/cover.png', base)).toBe(
      `${base}/assets/content/games/a/cover.png`,
    );
    expect(shouldResolveMediaPath('/assets/content/games/a/cover.png')).toBe(
      true,
    );
    expect(
      resolveMediaUrl(
        '/assets/content/prenatal/edu/prenatal_edu_w28_music.png',
        base,
      ),
    ).toBe(`${base}/assets/content/prenatal/edu/prenatal_edu_w28_music.png`);
    expect(
      shouldResolveMediaPath(
        '/assets/content/prenatal/edu/prenatal_edu_w28_music.png',
      ),
    ).toBe(true);
  });

  it('UI 静态图保持本地路径', () => {
    expect(resolveMediaUrl('/assets/home/icon.png', base)).toBe(
      '/assets/home/icon.png',
    );
    expect(resolveMediaUrl('/assets/icons/tab-home.svg', base)).toBe(
      '/assets/icons/tab-home.svg',
    );
    expect(shouldResolveMediaPath('/assets/icons/tab-home.svg')).toBe(false);
    expect(shouldResolveMediaPath('/assets/home/icon.png')).toBe(false);
  });

  it('已是 https 则原样返回', () => {
    const url = `${base}/assets/content/games/a/cover.png`;
    expect(resolveMediaUrl(url, base)).toBe(url);
  });

  it('深度转换响应体中的 content 资源字段', () => {
    const payload = {
      coverImage: '/assets/content/games/a/cover.png',
      nested: [{ imageUrl: '/assets/guest/x.png' }],
    };
    const resolved = resolveMediaPayload(payload, base);
    expect(resolved.coverImage).toBe(
      `${base}/assets/content/games/a/cover.png`,
    );
    expect(resolved.nested[0].imageUrl).toBe('/assets/guest/x.png');
  });

  it('不修改 JWT、UUID 等非资源字符串', () => {
    const token =
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1In0.sig';
    const payload = {
      accessToken: token,
      refreshToken: token,
      id: 'dc510cc8-49d8-4a26-a253-6992c1d273a2',
      gender: 'male',
      birthDate: '2025-10-17',
      name: '小宥',
    };
    const resolved = resolveMediaPayload(payload, base);
    expect(resolved.accessToken).toBe(token);
    expect(resolved.id).toBe(payload.id);
    expect(resolved.gender).toBe('male');
    expect(resolved.birthDate).toBe('2025-10-17');
    expect(resolved.name).toBe('小宥');
  });
});
