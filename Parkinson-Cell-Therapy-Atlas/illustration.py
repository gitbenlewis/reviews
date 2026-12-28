"""Original, simplified vector schematics. Geometry is illustrative, never scan data."""
from math import cos, sin

# Lateral cutaway with the anterior pole on the left. Only absolute M, C, L and Z
# are used so the browser and printable plate can share the same drawing.
CORTEX = """M 94 272 C 68 271 47 247 52 222 C 38 206 52 173 68 157
C 65 136 86 112 107 105 C 114 80 138 73 159 73
C 176 47 203 51 220 51 C 237 32 266 29 287 40
C 308 28 333 32 354 43 C 373 37 399 42 411 57
C 439 53 459 69 466 82 C 495 80 526 105 533 132
C 558 139 566 164 566 181 C 586 197 581 221 578 232
C 595 254 582 279 563 285 C 546 306 506 306 480 293
C 454 293 431 286 411 285 C 394 284 381 287 362 294
C 338 309 302 335 264 327 C 233 343 201 336 190 318
C 158 308 157 283 167 261 C 148 284 121 289 94 272 Z"""
STEM = """M 310 261 C 316 291 339 311 349 334 C 345 345 353 358 369 364
C 375 377 383 399 391 412 L 420 403 C 413 377 407 361 408 343
C 421 312 434 290 445 274 L 379 250 Z"""
CEREBELLUM = """M 391 311 C 403 291 430 278 459 276 C 487 272 516 281 527 295
C 554 312 551 345 527 358 C 501 380 449 375 419 359 C 404 353 385 332 391 311 Z"""
SULCI = (
    "M 95 272 C 90 256 98 239 118 238 C 147 236 161 223 157 209 C 153 188 177 184 192 189",
    "M 54 223 C 79 234 91 222 90 208 C 89 189 110 183 124 180 C 143 176 151 158 138 145",
    "M 68 158 C 79 174 93 168 112 154 C 131 139 109 118 148 113 C 174 110 179 96 175 87",
    "M 107 105 C 117 95 141 96 153 91",
    "M 160 73 C 172 61 197 70 201 84 C 207 104 180 132 162 136",
    "M 220 51 C 211 68 231 74 227 97 C 224 117 201 115 199 133 C 197 147 189 157 171 154",
    "M 288 40 C 262 50 266 68 275 80 C 285 93 282 106 268 117",
    "M 245 55 C 236 72 262 83 248 105 C 236 124 221 124 218 144",
    "M 353 43 C 322 57 319 70 326 85 C 333 106 303 122 298 138",
    "M 306 50 C 282 65 309 77 303 95",
    "M 412 57 C 384 53 355 68 358 87 C 363 110 334 125 330 145",
    "M 465 82 C 438 91 431 78 411 85 C 394 94 403 111 378 114 C 364 117 359 126 361 145",
    "M 533 132 C 517 122 500 128 483 112 C 471 101 450 108 449 122 C 448 143 428 149 414 142",
    "M 490 93 C 490 106 503 111 519 113",
    "M 566 181 C 554 164 531 176 513 154 C 501 139 481 145 473 158 C 456 181 435 174 414 170",
    "M 578 232 C 557 207 532 228 519 206 C 507 191 497 189 485 195 C 460 210 441 195 427 194",
    "M 565 285 C 575 267 548 251 530 258 C 503 269 499 236 483 233 C 459 231 449 246 433 236",
    "M 558 186 C 541 178 532 195 544 201",
    "M 480 293 C 489 280 473 269 460 271",
    "M 167 261 C 182 207 240 241 258 208 C 281 180 299 182 308 152",
    "M 189 317 C 210 320 194 275 219 263 C 246 251 267 261 284 234",
    "M 261 328 C 250 314 259 297 281 292 C 316 281 302 258 325 253",
    "M 231 314 C 215 299 243 285 251 285 C 263 285 274 270 285 268",
    "M 139 265 C 113 268 115 248 137 250",
    "M 62 190 C 70 198 69 211 65 212",
    "M 99 169 C 112 166 120 155 113 149",
    "M 418 115 C 397 119 401 145 392 149",
    "M 366 208 C 388 193 398 205 409 223 C 414 234 428 213 447 222",
)
PUTAMEN = "M 212 193 C 212 164 246 146 283 156 C 312 162 323 189 301 194 C 275 196 260 224 233 215 C 220 211 212 202 212 193 Z"
NIGRA = "M 319 273 C 328 262 353 260 365 267 C 363 278 349 285 328 286 C 320 284 316 279 319 273 Z"
DARK, MINT, AQUA, GOLD = "#092731", "#66c5ba", "#b6e5d9", "#ffb879"


def brain_paths():
    """Return path, fill, stroke, line width and opacity in plate coordinates."""
    yield STEM, "#123842", MINT, 1.6, .92
    for j in range(7):
        x = 357 + 6 * j
        yield f"M {x} 321 C {x-11} 347 {x+26} 378 {x+34} {410-j}", "", MINT, .8, .38
    yield CEREBELLUM, "#103e49", MINT, 1.4, .95
    for i in range(14):
        x, y = 394 + (i - 5) ** 2 * .36, 305 + i * 3.8
        z = 541 - (i - 6) ** 2 * .76
        yield f"M {x} {y} C 428 {y-25+i*2} 472 {y-38+i*6} {z} {y-5+i*.85}", "", MINT, 1.05, .62
    yield CORTEX, "#103b46", MINT, 2.2, .99
    for d in SULCI:
        yield d, "", "#082c39", 10, .85
        yield d, "", MINT, 1.32, .82
    yield "M 174 196 C 177 95 362 82 431 170 C 467 215 423 266 388 245 C 374 236 387 220 399 208 C 416 163 320 132 255 150 C 215 160 184 201 174 196 Z", "#235661", AQUA, 1.4, .89
    yield "M 197 194 C 267 99 421 158 384 207 C 359 251 326 227 299 252 C 282 264 274 249 294 227 C 337 184 288 135 224 201 Z", "#082934", MINT, .9, .82
    yield "M 312 196 C 334 170 390 194 372 222 C 357 241 288 225 312 196 Z", "#23606a", MINT, 1, .8
    yield PUTAMEN, "#cb6c44", GOLD, 2, .98
    for i in range(14):
        a = (i + 1) / 15
        x = round(229 + 64 * a)
        end = round(206 - 15 * a + 4 * sin(i * 2.1))
        yield f"M {329+i*2} {276+i%4} C {312+i} {251-i%3} {297+.5*i} {203+i*.85} {x} {end}", "", GOLD, 1.25, .79
        yield f"M {x} {end} L {x-5} {end-12} L {x-14} {end-13} M {x-5} {end-12} L {x-1} {end-22}", "", "#ffe1a0", .93, .96
    yield NIGRA, "#ffaf69", "#ffdb9f", 1.7, .98


def brain():
    paths = []
    for d, fill, line, width, opacity in brain_paths():
        if d in (PUTAMEN, NIGRA):
            paths.append(f'<path d="{d}" fill="#ff9052" filter="url(#halo)" opacity=".65"/>')
        part = "origin" if d == NIGRA else "target" if d == PUTAMEN else "projection" if line == GOLD else ""
        paths.append(f'<path data-part="{part}" d="{d}" fill="{fill or "none"}" stroke="{line}" stroke-width="{width}" opacity="{opacity}"/>')
    folds = "".join(f'<path d="{d}" fill="none" stroke="url(#edge)" stroke-width=".87" transform="translate({delta} {delta * 1.4})"/>' for d in SULCI for delta in (-4, 4))
    dots = []
    for i in range(240):
        t = i * 2.399963
        r = (i / 240)**.5
        x, y = 263+50*r*cos(t), 184+28*r*sin(t)
        dots.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{.6+i%5*.19:.2f}" fill="#ffe2ad" opacity=".85"/>')
    return f"""<svg class="anatomy" viewBox="0 0 638 447" role="img" aria-label="Schematic side view. Dopamine neurons project from the substantia nigra in the midbrain to the putamen. The graft studies target the putamen." xmlns="http://www.w3.org/2000/svg">
<defs><filter id="halo" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="12"/></filter>
<linearGradient id="edge" x2="0" y2="1"><stop stop-color="#b4f5e2" stop-opacity=".48"/><stop offset="1" stop-color="#6dcdbf" stop-opacity=".1"/></linearGradient>
<clipPath id="inside"><path d="{CORTEX}"/></clipPath><clipPath id="put"><path d="{PUTAMEN}"/></clipPath>
<pattern id="etch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(34)"><path d="M1 0V5" stroke="#b7f2dc" stroke-width=".7" opacity=".22"/></pattern></defs>
<g stroke-linejoin="round" stroke-linecap="round">{''.join(paths)}</g>
<g clip-path="url(#inside)"><rect x="40" y="30" width="560" height="314" fill="url(#etch)"/>{folds}</g>
<g clip-path="url(#put)">{''.join(dots)}</g>
<g fill="none" stroke="#ffe4ba" stroke-width="1.45"><path d="M233 187H43L22 165V121"/><circle cx="233" cy="187" r="5" fill="#ffb879"/>
<path d="M343 276L405 238H608V362"/><circle cx="343" cy="276" r="5" fill="#ffb879"/></g>
<g font-family="Arial,sans-serif" font-size="19" font-weight="bold" fill="#ffe4ba" stroke="#092731" stroke-width="5" paint-order="stroke">
<text x="10" y="110">Putamen</text><text x="623" y="389" text-anchor="end">Substantia nigra</text></g></svg>"""


def cell_plate():
    def disc(cx, cy, radius, color):
        return f'<circle cx="{cx:.2f}" cy="{cy:.2f}" r="{radius}" fill="{color}" stroke="#1c736e" stroke-width="1.3"/>'
    paths = []
    for i in range(16):
        angle = i * 2.4
        x, y = 94+12*i**.5*cos(angle), 83+11*i**.5*sin(angle)
        paths += [disc(x,y,15,"#c5e9db"),disc(x+1,y,6,"#38978b")]
    for j in range(6):
        paths.append(f'<g transform="rotate({j*60} 311 84)"><path d="M311 83 Q277 37 309 22 Q340 36 311 83" fill="#b0e1d5" stroke="#207a74" stroke-width="2"/>{disc(308,46,8,"#2d9289")}</g>')
    for i in range(7):
        paths.append(f'<path transform="rotate({i*360/7} 525 84)" d="M525 84q12 -21 1 -36l-4 -18m4 18l18 -14 2 -15m-2 15l11 2m-33 -6l-9 -8" fill="none" stroke="#17645e" stroke-width="3" stroke-linecap="round"/>')
    paths += [disc(525,84,19,"#ffb879"),disc(525,84,8,"#175853")]
    return f"""<svg viewBox="0 0 620 170" role="img" aria-label="Cell identities, from a cluster of pluripotent cells to progenitors and the intended mature neuron"><path d="M174 83H226l-8-7m8 7-8 7M395 83h52l-8-7m8 7-8 7" stroke="#468781" stroke-width="2" fill="none"/>{''.join(paths)}</svg>"""
