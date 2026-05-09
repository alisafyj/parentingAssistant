#!/usr/bin/env python3
# 使用标准库生成小程序 tabBar 专用 PNG（81×81，透明底 + 描边风图标）
# 运行：python3 scripts/gen_tabbar_pngs.py

from __future__ import annotations

import math
import struct
import zlib
from pathlib import Path

SIZE = 81
# 与 app.config tabBar 颜色一致
COLOR_NORMAL = (153, 153, 153, 255)  # #999
COLOR_ACTIVE = (255, 107, 107, 255)  # #FF6B6B
TRANSPARENT = (0, 0, 0, 0)


def write_png(path: Path, buf: list[list[tuple[int, int, int, int]]]) -> None:
    width = height = SIZE
    raw = bytearray()
    for y in range(height):
        raw.append(0)  # filter: None
        for x in range(width):
            r, g, b, a = buf[y][x]
            raw.extend((r, g, b, a))

    def chunk(tag: bytes, data: bytes) -> bytes:
        crc = zlib.crc32(tag + data) & 0xFFFFFFFF
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", crc)

    ihdr = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
    out = (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", ihdr)
        + chunk(b"IDAT", zlib.compress(bytes(raw), 9))
        + chunk(b"IEND", b"")
    )
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(out)


def blank_buffer() -> list[list[tuple[int, int, int, int]]]:
    return [[TRANSPARENT for _ in range(SIZE)] for _ in range(SIZE)]


def blend_over(
    dst: tuple[int, int, int, int], src: tuple[int, int, int, int]
) -> tuple[int, int, int, int]:
    sr, sg, sb, sa = src
    if sa == 0:
        return dst
    dr, dg, db, da = dst
    if da == 0:
        return src
    # src over dst
    a = sa + da * (255 - sa) // 255
    if a == 0:
        return TRANSPARENT
    r = (sr * sa + dr * da * (255 - sa) // 255) // a
    g = (sg * sa + dg * da * (255 - sa) // 255) // a
    b = (sb * sa + db * da * (255 - sa) // 255) // a
    return (int(r), int(g), int(b), int(a))


def set_px(
    buf: list[list[tuple[int, int, int, int]]], x: int, y: int, c: tuple[int, int, int, int]
) -> None:
    if 0 <= x < SIZE and 0 <= y < SIZE:
        buf[y][x] = blend_over(buf[y][x], c)


def disc(
    buf: list[list[tuple[int, int, int, int]]],
    cx: float,
    cy: float,
    r: float,
    c: tuple[int, int, int, int],
) -> None:
    r0 = int(math.ceil(r)) + 1
    ix, iy = int(round(cx)), int(round(cy))
    r2 = r * r
    for dy in range(-r0, r0 + 1):
        for dx in range(-r0, r0 + 1):
            if dx * dx + dy * dy <= r2:
                set_px(buf, ix + dx, iy + dy, c)


def seg(
    buf: list[list[tuple[int, int, int, int]]],
    x0: float,
    y0: float,
    x1: float,
    y1: float,
    w: float,
    c: tuple[int, int, int, int],
) -> None:
    length = math.hypot(x1 - x0, y1 - y0)
    if length < 1e-6:
        disc(buf, x0, y0, w / 2, c)
        return
    steps = max(int(length * 2), 1)
    for i in range(steps + 1):
        t = i / steps
        x = x0 + (x1 - x0) * t
        y = y0 + (y1 - y0) * t
        disc(buf, x, y, w / 2, c)


def rect_outline(
    buf: list[list[tuple[int, int, int, int]]],
    x0: float,
    y0: float,
    x1: float,
    y1: float,
    w: float,
    c: tuple[int, int, int, int],
) -> None:
    seg(buf, x0, y0, x1, y0, w, c)
    seg(buf, x1, y0, x1, y1, w, c)
    seg(buf, x1, y1, x0, y1, w, c)
    seg(buf, x0, y1, x0, y0, w, c)


def draw_home(buf: list[list[tuple[int, int, int, int]]], color: tuple[int, int, int, int]) -> None:
    w = 3.2
    # 屋顶 ∧
    seg(buf, 22, 40, 40, 22, w, color)
    seg(buf, 40, 22, 58, 40, w, color)
    # 房体（留出门洞）
    seg(buf, 24, 40, 24, 58, w, color)
    seg(buf, 24, 58, 56, 58, w, color)
    seg(buf, 56, 58, 56, 40, w, color)
    # 门拱
    seg(buf, 34, 58, 34, 48, w, color)
    seg(buf, 46, 58, 46, 48, w, color)
    seg(buf, 34, 48, 40, 44, w, color)
    seg(buf, 40, 44, 46, 48, w, color)


def draw_growth(buf: list[list[tuple[int, int, int, int]]], color: tuple[int, int, int, int]) -> None:
    w = 3.2
    # 坐标轴
    seg(buf, 18, 58, 62, 58, w, color)
    seg(buf, 18, 58, 18, 20, w, color)
    # 上升趋势折线
    seg(buf, 22, 50, 32, 36, w, color)
    seg(buf, 32, 36, 44, 44, w, color)
    seg(buf, 44, 44, 56, 28, w, color)
    # 数据点
    for px, py in ((32, 36), (44, 44), (56, 28)):
        disc(buf, px, py, 2.6, color)


def draw_ai(buf: list[list[tuple[int, int, int, int]]], color: tuple[int, int, int, int]) -> None:
    w = 3.0
    # 对话框圆角矩形（分段直线近似）
    x0, y0, x1, y1 = 22, 26, 58, 48
    r = 5
    # 顶边
    seg(buf, x0 + r, y0, x1 - r, y0, w, color)
    # 右边
    seg(buf, x1, y0 + r, x1, y1 - r, w, color)
    # 底边（留出小尾巴中间）
    seg(buf, x1 - r, y1, 44, y1, w, color)
    seg(buf, 36, y1, x0 + r, y1, w, color)
    # 尾巴
    seg(buf, 38, y1 + 1, 34, 56, w, color)
    seg(buf, 34, 56, 42, y1, w, color)
    # 左边
    seg(buf, x0, y1 - r, x0, y0 + r, w, color)
    # 左上角、右上角小弧用斜线补短
    seg(buf, x0, y0 + r, x0 + r, y0, w, color)
    seg(buf, x1 - r, y0, x1, y0 + r, w, color)
    seg(buf, x1, y1 - r, x1 - r, y1, w, color)
    seg(buf, x0 + r, y1, x0, y1 - r, w, color)
    # 「眼睛」两个小点弱化机器人感
    disc(buf, 32, 35, 2.0, color)
    disc(buf, 46, 35, 2.0, color)


def draw_edu(buf: list[list[tuple[int, int, int, int]]], color: tuple[int, int, int, int]) -> None:
    # 拼图块：主体方框 + 右侧/下侧凸起描边（与 PRD 「拼图」意象一致）
    w = 3.2
    x0, y0, x1 = 26, 28, 52
    y1 = y0 + 26
    rect_outline(buf, float(x0), float(y0), float(x1), float(y1), w, color)
    seg(buf, x1, 34, x1 + 11, 34, w, color)
    seg(buf, x1 + 11, 34, x1 + 11, 48, w, color)
    seg(buf, x1 + 11, 48, x1, 48, w, color)
    seg(buf, 35, y1, 35, y1 + 11, w, color)
    seg(buf, 35, y1 + 11, 46, y1 + 11, w, color)
    seg(buf, 46, y1 + 11, 46, y1, w, color)


def draw_mine(buf: list[list[tuple[int, int, int, int]]], color: tuple[int, int, int, int]) -> None:
    w = 3.2
    # 头部圆 + 肩弧（线性柔和占位风格）
    circle_outline(buf, 40, 33, 11.8, w, color)
    arc(buf, 40, 46, 22, 18, math.pi * 0.52, math.pi * 0.98, w, color)


def circle_outline(
    buf: list[list[tuple[int, int, int, int]]],
    cx: float,
    cy: float,
    r: float,
    w: float,
    color: tuple[int, int, int, int],
) -> None:
    n = 48
    px, py = cx + r, cy
    for i in range(1, n + 1):
        t = 2 * math.pi * i / n
        x = cx + r * math.cos(t)
        y = cy + r * math.sin(t)
        seg(buf, px, py, x, y, w, color)
        px, py = x, y


def arc(
    buf: list[list[tuple[int, int, int, int]]],
    cx: float,
    cy: float,
    rx: float,
    ry: float,
    a0: float,
    a1: float,
    w: float,
    color: tuple[int, int, int, int],
) -> None:
    n = 24
    px = cx + rx * math.cos(a0)
    py = cy + ry * math.sin(a0)
    for i in range(1, n + 1):
        t = a0 + (a1 - a0) * (i / n)
        x = cx + rx * math.cos(t)
        y = cy + ry * math.sin(t)
        seg(buf, px, py, x, y, w, color)
        px, py = x, y


def emit_pair(
    root: Path, name: str, draw_fn, normal: tuple[int, int, int, int], active: tuple[int, int, int, int]
) -> None:
    for suffix, col in ("", normal), ("-active", active):
        buf = blank_buffer()
        draw_fn(buf, col)
        write_png(root / f"{name}{suffix}.png", buf)


def main() -> None:
    root = Path(__file__).resolve().parents[1] / "src" / "assets" / "tabbar"
    emit_pair(root, "home", draw_home, COLOR_NORMAL, COLOR_ACTIVE)
    emit_pair(root, "growth", draw_growth, COLOR_NORMAL, COLOR_ACTIVE)
    emit_pair(root, "ai", draw_ai, COLOR_NORMAL, COLOR_ACTIVE)
    emit_pair(root, "edu", draw_edu, COLOR_NORMAL, COLOR_ACTIVE)
    emit_pair(root, "mine", draw_mine, COLOR_NORMAL, COLOR_ACTIVE)
    print("written:", root)


if __name__ == "__main__":
    main()
