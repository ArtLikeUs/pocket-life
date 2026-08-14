"""Generate ArtLikeUs Sudoku icons — a black contact sheet with one frame pulled. Stdlib only."""
import zlib, struct

INK = (10, 10, 10)
PAPER = (255, 255, 255)


def write_png(path, w, h, rows):
    raw = b''.join(b'\x00' + b''.join(struct.pack('BBB', *p) for p in row) for row in rows)
    def chunk(t, d):
        c = t + d
        return struct.pack('>I', len(d)) + c + struct.pack('>I', zlib.crc32(c))
    png = (b'\x89PNG\r\n\x1a\n'
           + chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0))
           + chunk(b'IDAT', zlib.compress(raw))
           + chunk(b'IEND', b''))
    with open(path, 'wb') as f:
        f.write(png)


def icon(size):
    pad = size * 0.17            # margin around the sheet
    span = size - 2 * pad
    step = span / 3.0
    line = max(1.0, size * 0.018)
    rows = []
    for y in range(size):
        row = []
        for x in range(size):
            px = INK
            inside = pad <= x < pad + span and pad <= y < pad + span
            if inside:
                cx = int((x - pad) / step)
                cy = int((y - pad) / step)
                # the "pulled" frame, top-right of the sheet, prints white
                if (cx, cy) == (2, 0):
                    px = PAPER
                # hairline gutters between frames
                for i in (1, 2):
                    if abs(x - (pad + i * step)) < line or abs(y - (pad + i * step)) < line:
                        px = PAPER
                # outer frame edge
                if (x - pad < line or pad + span - x <= line
                        or y - pad < line or pad + span - y <= line):
                    px = PAPER
            row.append(px)
        rows.append(row)
    return rows


write_png('icon-512.png', 512, 512, icon(512))
write_png('icon-180.png', 180, 180, icon(180))
print('icons written')
