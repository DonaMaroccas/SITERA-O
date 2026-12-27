// Vector scenes from the approved standalone previews. Coordinates use each original artboard.
export function paint(g, i, t, outfit = -1, count = 0, gazeX = 0, gazeY = 0) {
  if (i === 42 || i === 43) outfit = 2;
  const ink = "#171315",
    white = "#fffaf0",
    red = "#e52a25",
    tau = 2 * Math.PI;
  function group(x, y, r, fn) {
    g.save();
    g.translate(x, y);
    g.rotate(r);
    g.translate(-x, -y);
    fn();
    g.restore();
  }
  function path(s, fill = white, w = 12, color = ink) {
    let p = new Path2D(s);
    if (fill) {
      g.fillStyle = fill;
      g.fill(p);
    }
    if (w) {
      g.strokeStyle = color;
      g.lineWidth = w;
      g.stroke(p);
    }
  }
  function oval(x, y, a, b, c = ink, r = 0) {
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(x, y, a, b, r, 0, tau);
    g.fill();
  }
  function box(x, y, w, h, r, c) {
    g.fillStyle = c;
    g.beginPath();
    g.roundRect(x, y, w, h, r);
    g.fill();
  }
  function text(t, x, y, size, color = ink) {
    g.fillStyle = color;
    g.textAlign = "center";
    g.font = "bold " + size + "px Arial";
    g.fillText(t, x, y);
  }

  const colors = [
      "#273856",
      "#148c91",
      "#6574bf",
      "#d53336",
      "#925633",
      "#fffdf6",
      "#e4edf2",
      "#543887",
      "#c64833",
      "#3ec2b1",
    ],
    gold = "#ffbf41",
    C = colors[outfit];
  function jacket(i) {
    path(
      "M311 566L385 565Q482 645 476 778Q380 798 253 779Q250 700 311 566Z",
      C,
    );
    if (i === 0) {
      path("M307 568L385 559L403 728Z");
      path("M331 582L371 576L366 600L395 687L353 615Z", "#c82842", 7);
      path(
        "M310 566L278 635L315 625L294 663L409 742L416 610L385 567L384 628L406 738Z",
        "#455777",
        7,
      );
      oval(410, 759, 9, 9, gold);
    }
    if (i === 1 || i === 2) {
      path("M372 566Q417 621 408 784", null, 6, white);
      for (let k = 0; k < 3; k++) oval(396 + 6 * k, 651 + k * 45, 6, 6, white);
      for (let [x, y] of [
        [438, 702],
        [353, 688],
        [373, 753],
        [318, 602],
        [420, 626],
        [448, 760],
      ]) {
        if (i === 1) {
          for (let n = 0; n < 5; n++)
            oval(
              x + 13 * Math.sin(n * 1.257),
              y + 13 * Math.cos(n * 1.257),
              9,
              9,
              "#fff5d9",
            );
          oval(x, y, 7, 7, gold);
        } else {
          g.save();
          g.translate(x, y);
          path(
            "M0 -20L5 -6L19 -4L8 5L12 19L0 10L-14 18L-8 5L-18 -4L-5 -6Z",
            gold,
            0,
          );
          g.restore();
        }
      }
    }
    if (i === 3) {
      path("M377 562Q428 633 414 773", null, 30, white);
      path("M262 704Q367 718 474 697L477 744Q368 763 258 748Z", ink);
      box(385, 702, 64, 55, 8, gold);
      box(397, 714, 40, 30, 3, ink);
      path("M260 773Q364 788 472 773", null, 25, white);
    }
    if (i === 4) {
      path("M382 581L417 777M347 724L390 720", null, 7);
      path("M315 568Q211 580 139 544L157 584L113 599Q221 634 325 605Z", red, 8);
    }
    if (i === 5) {
      for (let x of [370, 419]) for (let y of [652, 700, 748]) oval(x, y, 8, 8);
    }
    if (i === 6) {
      box(357, 626, 94, 85, 12, ink);
      box(364, 634, 80, 69, 8, "#57758e");
      for (let k = 0; k < 3; k++)
        oval(380 + k * 24, 654, 8, 8, [red, gold, white][k]);
      box(378, 676, 54, 10, 3, white);
      path("M270 748Q364 765 475 744", null, 22, "#e88235");
    }
  }
  function hat(i) {
    if (i === 8) {
      path("M138 267L238 36L333 54L277 91L384 231Z", C, 10);
      path("M94 288Q227 214 414 229", null, 36, ink);
      text("★", 256, 192, 68, gold);
    }
    if (i === 9) {
      path("M133 272L174 124L331 93L386 242Z", gold, 10);
      path("M146 227L360 192", null, 32, red);
      oval(254, 242, 190, 26, ink, -0.14);
      oval(254, 242, 178, 17, gold, -0.14);
    }
    if (i === 10) {
      for (let j = -1; j < 2; j++)
        oval(
          278 + j * 76,
          166,
          43,
          108,
          [gold, red, "#32bead"][j + 1],
          j * 0.55,
        );
      path("M149 265Q264 208 387 231", null, 33, "#8c47d1");
      text("★", 269, 260, 78, gold);
    }

    if (i === 1) {
      path(
        "M263 300L453 299L431 366L385 363L379 332L365 365L309 363L295 315Z",
        ink,
        6,
      );
      path("M308 337l28 -25M399 339l24 -27", null, 7, white);
      path("M170 227L193 138Q260 84 338 143L372 225Z", gold);
      path("M174 206L359 194", null, 24, "#147876");
      oval(269, 229, 180, 30, ink, -0.08);
      oval(269, 229, 170, 20, gold, -0.08);
    }
    if (i === 2 || i === 3) {
      path("M151 289Q37 205 87 343Q30 41 271 98Q367 115 386 236Z", C);
      path(
        "M132 292Q233 180 378 214Q410 226 384 258Q244 229 156 330Q122 333 132 292Z",
        white,
        10,
      );
      oval(80, 340, 42, 42);
      oval(80, 340, 32, 32, white);
      if (i === 2) {
        text("★", 235, 181, 74, gold);
        text("★", 148, 201, 44, gold);
      }
    }
    if (i === 4) {
      path("M131 343Q83 117 283 146Q365 155 394 253L233 262L202 334Z", C);
      path("M127 252L382 192", null, 25, ink);
      for (let x of [275, 371]) {
        oval(x, 221, 51, 53);
        oval(x, 221, 39, 40, "#86cacf");
        path("M" + (x - 17) + " 230l27 -30", null, 9, white);
      }
    }
    if (i === 5) {
      path(
        "M152 279L114 193C4 178 58 41 154 90C182 -7 307 30 314 89C428 37 473 180 359 206L368 236Q245 201 152 279Z",
      );
      path("M151 241Q247 169 362 199M194 201l-18 -54M292 184l10 -45", null, 7);
    }
    if (i === 6)
      path("M108 239Q151 144 232 125M105 264l-6 25", null, 19, white);
  }
  function collar(i) {
    path(
      "M301 558Q348 568 392 551Q416 571 393 591Q357 607 303 590Z",
      i === 6 ? "#658699" : i === 0 ? white : red,
      9,
    );
    if (i === 0)
      path(
        "M366 583L319 557Q302 590 323 612L366 593L411 607L406 557Z",
        "#bc3242",
        7,
      );
  }
  function sleeve(i) {
    path("M290 634Q271 671 279 702L363 705L351 637", C, 9);
    path(
      "M282 694L361 697",
      null,
      13,
      i === 6 ? "#e97d34" : i === 3 ? white : i === 2 ? gold : C,
    );
  }
  const nod = Math.sin(t * tau);
  const sneeze = i === 17 ? Math.exp(-((((t % 1.5) - 0.82) * 8) ** 2)) : 0;
  function head(t, angle, joy, ear) {
    group(353, 568, angle, () => {
      if (outfit === 6) {
        oval(353, 351, 319, 307, ink);
        oval(353, 351, 307, 295, "#87c8df");
      }
      path(
        "M322 572Q322 506 235 498C127 489 101 413 147 304C181 190 313 182 370 236C424 294 475 227 554 289C652 369 601 493 490 500Q382 503 382 572Z",
      );
      group(201, 325, ear, () => {
        path(
          "M147 304C129 348 66 432 131 506C211 589 288 485 205 362",
          white,
          12,
        );
        path(
          "M154 333L149 358L170 327L165 361L180 339C237 451 219 543 162 506C106 466 122 397 154 333",
          ink,
          4,
        );
        path(
          "M181 373l-6 36M143 414l-2 17M202 419l1 15M165 460l2 13",
          null,
          2,
          white,
        );
      });
      path("M313 272Q320 250 332 256M352 235Q366 202 382 218", null, 7);
      if (i === 21)
        for (const x of [360, 402])
          path("M" + (x - 11) + " 321l22 29m-22 0l22 -29", null, 7);
      let blink = Math.min(1, Math.abs(((t + 1.1) % 2.4) - 1.2) * 14);
      for (let x of [360, 402]) {
        if (i === 21) continue;
        else if (sneeze > 0.25)
          path("M" + (x - 12) + " 322l20 14 -20 12", null, 9);
        else if (joy) path("M" + (x - 12) + " 341q10 -22 23 -2", null, 8);
        else
          oval(
            x + gazeX * 8,
            335 + gazeY * 8,
            x == 360 ? 11 : 9,
            2 + blink * 17,
            ink,
            0.14,
          );
      }
      oval(494, 380, 36, 25, ink, -0.09);
      oval(500, 377, 8, 2, white, -0.15);
      if (i === 26)
        oval(
          410,
          462,
          26,
          9 + 32 * Math.sin(Math.PI * Math.min(1, t / 2.7)) ** 2,
        );
      if (joy) {
        path("M355 489Q419 580 464 504Z", ink, 6);
        path("M391 519Q407 505 432 520Q411 535 391 519", red, 0);
      }
      if (i === 9) {
        path("M320 482Q399 424 486 475", null, 10);
        oval(350, 380 + (t % 1) * 78, 11, 17, "#53baf3");
        path("M332 306l28 -13M398 294l27 12", null, 8);
      } else if (i === 17 && sneeze > 0.25) oval(403, 470, 28, 34);
      else
        path("M300 453q10 -23 13 -11M308 446C301 500 482 541 509 464", null, 9);
      if (i !== 15) hat(outfit);
      if (i === 10)
        for (const x of [339, 424]) {
          oval(x, 335, 44, 49);
          oval(x, 335, 37, 42, "#ffda40");
          text("$", x, 358, 68 + 4 * nod, "#205638");
        }
      if (i === 15) {
        path(
          "M144 290L174 133Q276 91 377 142L389 251Q234 215 144 290Z",
          white,
          11,
        );
        path("M271 144v64M240 176h62", null, 23, "#178e88");
      }
      if ([13, 28].includes(i)) {
        group(434, 481, -0.2 + 0.1 * nod, () => {
          path(
            "M419 470L560 469C579 420 623 451 601 488C630 525 576 546 559 506L419 506Z",
            "#e9a657",
            9,
          );
          oval(497, 486, 7, 7);
          oval(530, 486, 7, 7);
        });
      }
      if (i === 17)
        for (let j = -1; j <= 1; j++) {
          if (sneeze > 0.04)
            path(
              "M551 " +
                (405 + j * 25) +
                "l" +
                90 * sneeze +
                " " +
                j * 72 * sneeze,
              null,
              13,
              "#69d2f4",
            );
        }
    });
  }
  function arm(r, other = false) {
    group(other ? 400 : 306, 636, r, () => {
      if (other) g.translate(94, 0);
      path(
        "M294 640Q280 686 297 706C255 712 279 764 302 751Q315 776 336 763C372 770 354 680 347 644",
        white,
        10,
      );
      path("M302 751l9 -16M332 763l3 -16", null, 6);
      if (C) sleeve(outfit);
    });
  }
  function foot(x, dx, dy, a) {
    g.save();
    g.translate(x, 775);
    g.scale(0.9, 1);
    path(
      "M-30 -15L" + (dx - 31) + " " + (dy + 60) + "H" + (dx + 29) + "L30 -15",
      white,
      11,
    );
    g.translate(dx, dy);
    group(0, 63, a, () => {
      path(
        "M-30 50C-104 59 -110 117 -38 119C10 121 124 140 126 101Q127 47 29 47",
        white,
        12,
      );
      path("M86 119q7 -18 -8 -33M50 122q6 -19 -7 -30", null, 7);
    });
    g.restore();
  }
  function dog(i, t) {
    let phase = t * tau,
      dance = [7, 31, 24].includes(i),
      peek = i === 2,
      wave = [0, 23, 52].includes(i),
      jump = [3, 16, 46, 47].includes(i);
    let u = t % 2,
      air = jump ? Math.max(0, 1 - ((u - 0.85) / 0.47) ** 2) : 0;
    let crouch = jump
      ? Math.max(
          0,
          1 - Math.abs(u - 0.28) / 0.17,
          1 - Math.abs(u - 1.43) / 0.15,
        )
      : 0;
    let lift = peek
      ? Math.min(1, Math.max(0, (0.45 + Math.cos(phase / 4)) * 1.6))
      : 0;
    const beat = Math.sin(phase * 1.5);
    let x = 180,
      s = peek ? 0.355 : C ? 0.259 : 0.302;
    let bounce =
      i === 1 && count >= 3
        ? -9 * nod ** 2
        : i === 19
          ? 9 * beat
          : i === 24
            ? 7 * Math.sin(phase * 5)
            : dance
              ? -12 * beat ** 2
              : 0;
    let y =
      257 - (C ? 24 : 36) * air + (peek ? 180 - (C ? 98 : 132) * lift : 0);
    if (!peek) oval(x, 258, 47 - air * 16, 4, "#40254122");
    g.save();
    g.translate(x, y);
    if (i === 20) g.translate(0, -35 * (1 - Math.min(1, t / 1.25)) ** 2);
    if ([20, 44, 48].includes(i)) {
      g.scale(0.78, 0.78);
      if (i === 20) g.rotate(0.045 * beat);
    }
    if (i === 19) {
      g.rotate(0.08 * nod);
      g.translate(0, -8 + 4 * beat);
    }
    if (peek) {
      g.beginPath();
      g.rect(-180, -500, 360, 717 - y);
      g.clip();
    }
    g.scale(s, s);
    g.translate(-354, -897);

    function leg(far) {
      return foot(
        far ? 405 : 330,
        i === 19 ? (far ? 36 : -36) * beat : air * (far ? 64 : -68),
        -air * (far ? 42 : 13),
        i === 19 ? 0.42 + 0.32 * nod : air * (far ? -0.42 : 0.5),
      );
    }
    if (!peek) leg(true);
    g.save();
    g.translate(0, bounce + 42 * crouch);
    group(
      276,
      753,
      i === 9
        ? 0.42 + 0.045 * nod
        : (count >= 3 ? 0.42 : 0.28) * Math.sin(phase * (count >= 3 ? 4 : 2)),
      () => path("M280 748C235 732 211 774 185 766Q218 810 280 760Z", white, 8),
    );
    arm(
      i === 26
        ? -2.5 * Math.sin(Math.PI * Math.min(1, t / 3))
        : i === 19
          ? 0.4 * beat
          : jump
            ? -2.21 * air
            : wave
              ? -2.18 + 0.36 * Math.sin(phase * 2)
              : dance
                ? -1.5 + 0.65 * beat
                : -0.15,
      true,
    );
    path(
      "M311 566C318 623 229 708 278 768Q348 815 426 780C508 720 440 624 387 569Z",
      white,
      13,
    );
    g.restore();
    if (!peek) leg(false);
    g.save();
    g.translate(0, bounce + 42 * crouch);
    path("M300 727Q319 766 358 760L353 790L309 782Z", white, 0);
    if (C) jacket(outfit);
    if (i === 44)
      path("M304 565Q256 624 232 785Q342 814 485 780L398 566Z", gold, 11);

    head(
      t,
      i === 18
        ? -0.13 + 0.07 * nod
        : i === 21
          ? 0.26 * beat
          : i === 25
            ? 0.17 + 0.06 * Math.sin(4 * phase)
            : i === 52
              ? 0.12 * beat
              : i === 26
                ? -0.18
                : i === 9
                  ? 0.18 + 0.035 * nod
                  : i === 17
                    ? -0.17 + 0.48 * sneeze
                    : i === 13
                      ? 0.04 + 0.08 * nod
                      : i === 12
                        ? 0.13 + 0.035 * nod
                        : i === 15
                          ? -0.07 + 0.09 * nod
                          : peek
                            ? -0.18 * lift
                            : wave
                              ? -0.1 + 0.04 * Math.sin(phase)
                              : dance
                                ? 0.15 * beat
                                : i === 6
                                  ? -0.2 + 0.12 * Math.sin(phase / 2)
                                  : -0.15 * air,
      (jump && air > 0.12) ||
        (i === 1 && count >= 3) ||
        dance ||
        [8, 18, 24, 46].includes(i),
      0.07 * Math.sin(phase * 2) + 0.57 * air,
    );
    if (C) collar(outfit);
    else
      path(
        "M317 560Q355 564 395 555Q410 559 394 577Q348 592 308 577Q299 560 317 560Z",
        red,
        10,
      );
    if (i === 15) {
      path(
        "M313 564L390 567Q473 660 479 781H261Q237 671 313 564Z",
        "#93e1d8",
        10,
      );
      path("M307 578C255 745 455 741 392 579M360 704L409 738", null, 13);
      oval(419, 740, 32, 32);
      oval(419, 740, 21, 21, white);
    }
    if (i === 11 || i === 12) {
      group(445, 663, 0.045 * nod, () => {
        if (i === 11) {
          path("M370 610L620 589L634 784L384 797Z", "#dd924b", 11);
          path("M370 610L418 568L655 561L620 589Z", "#ffcc83", 9);
          path("M620 589L655 561L670 747L634 784Z", "#ad6437", 9);
          path(
            "M503 577L475 603L482 665L536 661L531 596L558 572",
            "#ffdd9c",
            5,
          );
          path("M513 738v-48m-22 20 22 -20 22 20", null, 10);
        } else {
          group(511, 635, 0.22, () => {
            box(448, 539, 133, 216, 23, ink);
            box(459, 553, 111, 179, 15, "#32ca8b");
            oval(512, 640, 41, 41, white);
            path("M489 618Q484 652 533 663", null, 17, "#25ac78");
          });
        }
      });
    }
    arm(
      i === 25
        ? 2.75 + 0.32 * Math.sin(phase * 4)
        : i === 26
          ? 2.45 * Math.sin(Math.PI * Math.min(1, t / 3))
          : i === 19
            ? 0.48 * nod
            : [
                  27, 29, 30, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43,
                  45, 46, 51,
                ].includes(i)
              ? -1.4 + 0.12 * nod
              : i === 11
                ? -1.34
                : i === 12
                  ? -1.91 + 0.14 * Math.sin(phase * 3)
                  : jump
                    ? 2.1 * air
                    : dance
                      ? 1.5 + 0.65 * beat
                      : 0.03 * Math.sin(phase),
    );
    g.restore();
    g.restore();
    if (peek) {
      box(68, 203, 224, 53, 15, "#6838c8");
      text("OFERTAS", 180, 239, 24, white);
      if (lift > 0.75)
        for (let x of [131, 229]) {
          oval(x, 204, 14, 10, ink);
          oval(x, 204, 12, 8, white);
          path("M" + (x - 4) + " 211v-6m8 6v-6", null, 1.6);
        }
    }
    if (jump && u > 0.38 && u < 1.74) {
      let v = (u - 0.38) / 1.36;
      for (let k = 0; k < 18; k++) {
        let d = k % 2 ? 1 : -1;
        let x = 180 + d * (55 + v * (65 + k * 3)),
          y = 143 - 310 * v * (0.75 + (k % 5) * 0.13) + 410 * v * v;
        group(x, y, k + v * 9, () =>
          box(x, y, 5, 11, 2, ["#fc6650", "#673bb2", "#efaa22"][k % 3]),
        );
      }
    }
    if (i === 14) {
      path("M77 185L283 185Q275 265 235 260H122Q89 255 77 185Z", "#63cbe2", 4);
      box(67, 181, 226, 16, 8, ink);
      box(71, 184, 218, 10, 6, "#c3f6fa");
      for (let j = 0; j < 11; j++) {
        let bx = 83 + 19 * j,
          by = 181 - 7 * Math.sin(phase + j);
        oval(bx, by, 14, 11, white);
      }
      for (let j = 0; j < 9; j++) {
        let k = (t * 0.55 + j * 0.32) % 1,
          x = (j % 2 ? 65 : 287) + 12 * Math.sin(phase + j),
          y = 187 - 160 * k;
        g.save();
        g.globalAlpha = Math.sin(k * Math.PI);
        oval(x, y, 11, 11, "#7ad9fc");
        oval(x - 3, y - 4, 4, 3, white);
        g.restore();
      }
    }
    if (i === 16) {
      for (let j = 0; j < 3; j++) {
        const x = [49, 89, 294][j] + 10 * Math.sin(phase + j),
          y = 45 + 22 * j + 10 * Math.cos(phase + j);
        path(
          "M" +
            x +
            " " +
            (y + 22) +
            "Q" +
            (x + 14) +
            " 140 " +
            (j === 2 ? 228 : 140) +
            " 184",
          null,
          2,
        );
        oval(x, y, 23, 30, ink);
        oval(x, y, 20, 27, ["#fc526d", "#ffca35", "#32cebd"][j]);
        oval(x - 7, y - 10, 5, 8, white);
      }
    }
    if (i >= 18) antics(i, t);
    if (i === 6) text("?", 285, 62 + 7 * beat, 50, "#ffbf30");
    if (i === 7 || i === 31)
      for (let j = 0; j < 2; j++)
        text(
          "♪",
          j ? 289 : 62,
          113 + 20 * Math.sin(phase + j * 3),
          44,
          j ? "#fe7c58" : "#b18cff",
        );
    if ([8, 18].includes(i))
      for (let j = 0; j < 3; j++) {
        const k = (t / 2 + j / 3) % 1;
        place(
          245 + 53 * k,
          150 - 114 * k,
          Math.sin(k * Math.PI) * 0.9,
          0.16 * beat,
          () =>
            path("M0 16C-28 -2 -13 -22 0 -10C16 -23 28 -2 0 16Z", "#ff506a", 2),
        );
      }
    if (wave) {
      let a = 0.8 + 0.12 * Math.sin(phase);
      group(276, 101, 0.13, () => {
        g.translate(276, 101);
        g.scale(a, a);
        path(
          "M0 14Q-33 -8 -15 -15Q-6 -18 0 -9Q14 -25 21 -11Q26 0 0 14",
          red,
          0,
        );
      });
    }
  }
  function antics(n, t) {
    const z = t * tau,
      b = Math.sin(z),
      u = t % 1,
      j = Math.sin(z * 2),
      Y = gold,
      blue = "#54c6ed",
      green = "#42bf96",
      rose = "#ff6181";
    function heart(x, y) {
      place(x, y, 1 + 0.11 * b, 0, () =>
        path("M0 15C-36 -6 -10 -27 0 -9C15 -31 35 -3 0 15Z", rose, 2),
      );
    }
    function bird(x, y, r = 0) {
      place(x, y, 1, r, () => {
        path("M-8 6L-22 10L-14 17Q-3 24 6 17L18 11L9 10L2 -3Z", Y, 2.8);
        group(-2, 11, 0.65 * j, () =>
          path("M-3 8Q-25 -13 -19 5Q-21 19 -3 15", Y, 2.5),
        );
        path(
          "M-4 5Q-6 -3 -18 -4Q-32 -12 -13 -15L-5 -16L-11 -27L0 -20L5 -32L7 -17L18 -22L13 -11L23 -8L11 -4Q11 4 3 5",
          Y,
          2.7,
        );
        oval(-7, -10, 1.8, 2.6);
        path("M-4 19l-2 5m7 -6v6", null, 2.5);
      });
    }
    function bone(x, y, r) {
      place(x, y, 1, r, () =>
        path(
          "M-18 -6C-24 -21 -39 -10 -31 -2C-43 12 -22 18 -17 6L17 6C23 19 40 13 32 0C41 -13 20 -18 18 -6Z",
          "#df984e",
          3,
        ),
      );
    }
    function panel(x, y, w, h, f) {
      box(x - 3, y - 3, w + 6, h + 6, 7, ink);
      box(x, y, w, h, 5, f);
    }
    function lens(x, y) {
      oval(x, y, 28, 28);
      oval(x, y, 24, 24, "#93ebffab");
      path("M" + (x + 17) + " " + (y + 20) + "l27 32", null, 9);
      oval(x - 11, y - 9, 4, 8, white, 0.5);
    }
    function steam(x) {
      for (let k = 0; k < 3; k++) {
        const f = (u + k / 3) % 1;
        g.globalAlpha = 1 - f;
        oval(x + 6 * Math.sin(f * 7), 159 - f * 40, 3, 7, "#94b9df");
      }
      g.globalAlpha = 1;
    }
    if (n === 18 || (n === 52 && t > 1.55)) {
      heart(268, 94 - 38 * u);
      heart(86, 62 + 12 * b);
    }
    if (n === 19) {
      path("M119 120l-12 19M239 109l14 18", null, 4, blue);
    }
    if (n === 20) {
      place(180, 51, 1, 0.06 * b, () => {
        path("M-106 6L-32 134M106 6L30 134M-46 4L-14 123M46 4L14 123", null, 2);
        path(
          "M-111 8C-94 -66 94 -66 111 8Q79 -9 55 11Q25 -8 0 11Q-26 -8 -55 11Q-84 -9 -111 8Z",
          red,
          3,
        );
        path(
          "M-55 8Q-53 -31 -11 -45Q-3 -43 0 8Q-23 -9 -55 8M55 8Q47 -30 13 -45Q54 -39 84 0Q69 -3 55 8",
          white,
          0,
        );
      });
    }
    if (n === 21)
      for (let k = 0; k < 5; k++) {
        let a = z + (k * tau) / 5;
        text("★", 180 + 84 * Math.sin(a), 35 + 14 * Math.cos(a), 27, Y);
      }
    if (n === 23 || n === 24) {
      place(248, 154 + 8 * j, 1, 0.2 * b, () => {
        oval(0, 0, 20, 22);
        oval(0, 0, 17, 19, white);
        oval(0, 4, 8, 6);
        for (let x of [-9, 0, 9]) oval(x, x ? -5 : -11, 3, 4);
      });
      if (n === 24) {
        text("HA!", 80, 93 + 7 * j, 26, rose);
        text("HA!", 271, 55 - 6 * j, 26, Y);
      }
    }
    if (n === 25)
      for (let k = 0; k < 3; k++)
        path(
          "M" + (94 - k * 6) + " " + (156 + k * 9) + "l-13 " + (3 * j - 6),
          null,
          3,
          Y,
        );
    if (n === 26) text("Zzz", 271, 70 - 18 * u, 20 + 6 * b, blue);
    if (n === 27) {
      let y = 229 - 84 * Math.abs(b);
      place(259 + 14 * b, y, 1, z, () => {
        oval(0, 0, 24, 24);
        oval(0, 0, 21, 21, red);
        path("M-15 -14Q4 -3 -16 13M15 -14Q-4 0 15 13", null, 4, white);
      });
    }
    if (n === 28 || n === 49) {
      let k = n === 49 ? Math.min(1, Math.max(0, (t - 0.6) * 1.1)) : 0;
      bone(222 + 68 * k, 132 + 6 * j - 37 * k, 0.12 * b);
      if (n === 49) bird(284 + 15 * k, 123 - 60 * k, 0.14 * b);
    }
    if (n === 29) {
      place(218, 190 + 3 * b, 1, 0.05 * b, () => {
        path("M-59 -31L0 -22L55 -34L62 23L0 35L-56 22Z", white, 3);
        text("PET", -28, -7, 16);
        path("M0 -22V33M-47 1L-9 5M-47 9L-8 14M11 3L47 -5M11 13L48 5", null, 2);
        box(10, -18, 23, 14, 1, ink);
      });
    }
    if (n === 30 || n === 42) {
      if (n === 42) text("☀", 79, 70, 49, Y);
      place(225, 166 - 14 * b, 1, -0.14 * b, () => {
        oval(22, 6, 12, 12);
        oval(22, 6, 8, 8, white);
        path("M-22 -10H21Q23 26 0 26Q-24 25 -22 -10Z", red, 3);
        oval(0, -9, 20, 5);
        text("♥", 0, 13, 18, white);
      });
      steam(222);
    }
    if (n === 31) {
      path("M115 100Q129 4 215 65", null, 8, "#6338ad");
      oval(131, 109, 22, 28);
      oval(131, 109, 17, 23, "#9160eb");
      text("♫", 282, 77 + 9 * b, 37, blue);
    }
    if (n === 32 || n === 34) {
      lens(231 + 9 * b, 109 + 8 * j);
      if (n === 32) bird(79, 119 + 24 * b, 0.2 * b);
      else text("%", 282, 64 + 7 * b, 38, Y);
    }
    if (n === 33) {
      place(265, 117, 1, 0.09 * b, () => {
        path("M-44 69L0 19", null, 6);
        panel(-18, -29, 36, 60, "#9075db");
        oval(-9, -19, 5, 5);
        if (u > 0.72) text("✦", -14, -26, 42, white);
      });
    }
    if (n === 35) {
      let x = 241 + 8 * b;
      place(x, 201, 1, 0, () => {
        path("M-49 -24H-34L-18 32H45", null, 5);
        for (let k = 0; k < Math.min(9, count); k++)
          panel(
            -22 + (k % 3) * 22,
            -20 - Math.floor(k / 3) * 13,
            17,
            36,
            [red, Y, green][k % 3],
          );
        path("M-30 -9H54L43 21H-20Z", "#86cddd", 3);
        for (let x of [-12, 35]) {
          oval(x, 40, 9, 9);
          oval(x, 40, 4, 4, white);
        }
        text(String(count), 12, 13, 19);
      });
    }
    if ([36, 38, 51].includes(n)) {
      place(230, 178 + 5 * b, 1, 0.055 * b, () => {
        panel(-48, -21, 96, 48, n === 36 ? green : Y);
        if (n === 51) path("M-47 -20L0 11L47 -20", null, 3);
        else text(n === 36 ? "R$" : "CUPOM", 0, 12, n === 36 ? 29 : 21);
      });
      if (n === 51) bird(253, 135 + 5 * b);
    }
    if (n === 37) {
      place(218, 172, 1, 0.12 * b, () => {
        panel(-32, -46, 64, 90, green);
        box(-26, -39, 52, 20, 3, white);
        text("R$/kg", 0, -24, 14);
        for (let k = 0; k < 9; k++)
          box(
            -24 + 17 * (k % 3),
            -10 + 17 * Math.floor(k / 3),
            13,
            13,
            2,
            k === Math.floor(t * 6) % 9 ? Y : ink,
          );
      });
    }
    if (n === 39) {
      place(221, 183 + 4 * b, 1, 0.07 * b, () => {
        path("M-39 -51H39L34 -37Q52 1 40 46H-40Q-49 0 -34 -37Z", Y, 4);
        box(-34, -34, 68, 17, 1, red);
        text("RAÇÃO", 0, 7, 18);
        oval(0, 30, 10, 7);
        for (let x of [-12, 0, 12]) oval(x, x ? 20 : 16, 4, 4);
      });
    }
    if (n === 40) {
      for (let x of [121, 261]) {
        oval(x, 228, 30, 30);
        oval(x, 228, 19, 19, white);
        place(x, 228, 1, z * 2, () => path("M-14 0H14M0 -14V14", null, 4));
      }
      path(
        "M82 219Q93 173 159 184L193 214H224L222 150L240 146L264 203Q243 198 231 234H155Q149 196 82 219Z",
        red,
        4,
      );
      path("M236 158L208 158M64 199l-30 0M56 210H19", null, 4);
      oval(241, 153, 14, 12);
      oval(242, 153, 11, 9, Y);
    }
    if (n === 41) {
      path("M216 184Q220 124 246 183", null, 5);
      place(230, 177, 1, 0.12 * b, () => {
        path("M-35 0H35L40 67H-40Z", "#edb567", 4);
        text("♥", 0, 46, 32, red);
      });
    }
    if (n === 43)
      place(210, 190, 1, 0.12 * b, () => {
        path(
          "M-57 -31Q0 -23 54 -32Q45 0 57 36Q0 26 -55 35Q-47 0 -57 -31Z",
          "#d7cbff",
          4,
        );
        text("☾", 0, 15, 39, "#613098");
      });
    if (n === 44) {
      path("M284 46V193Q284 211 267 195", null, 5);
      path(
        "M63 56Q90 -15 185 8Q278 1 313 65Q282 42 247 62Q198 41 173 57Q117 37 63 56Z",
        Y,
        4,
      );
      for (let k = 0; k < 14; k++) {
        let r = (u + k * 0.31) % 1;
        path(
          "M" +
            (k % 2 ? 40 + 22 * Math.sin(k) : 304 + 22 * Math.sin(k)) +
            " " +
            215 * r +
            "l-5 13",
          null,
          3,
          blue,
        );
      }
    }
    if (n === 45) {
      path("M265 200V245H235H294", null, 7);
      oval(265, 178, 44, 44, ink);
      oval(265, 178, 40, 40, white);
      place(265, 178, 1, 3 * z, () => {
        for (let k = 0; k < 3; k++) {
          g.rotate(tau / 3);
          oval(0, -19, 10, 18, blue, 0.4);
        }
      });
      oval(265, 178, 8, 8);
      path("M216 170h-28M216 180h-22", null, 3, blue);
    }
    if (n === 46) {
      panel(170, 186, 101, 42, rose);
      box(170, 186, 101, 14, 5, white);
      for (let k = 0; k < 3; k++) {
        box(186 + 29 * k, 160, 8, 27, 2, blue);
        oval(190 + 29 * k, 153, 5, 8 + 2 * j, Y);
      }
    }
    if (n === 48 || n === 50 || n === 52) {
      let h = n === 48 ? Math.min(1, t * 1.6) : 0;
      if (n === 48) bird(275 - 113 * h, 50 + 3 * b, 0.09 * b);
      if (n === 50) {
        g.save();
        g.beginPath();
        g.rect(0, 0, 320, 225);
        g.clip();
        bird(102 + 11 * b, 222 + 32 * b);
        g.restore();
      }
      if (n === 52) {
        bird(286 - 40 * Math.min(1, t / 2), 128 + 10 * j, 0.18 * b);
        if (t < 1.55) text("?!", 285, 75 + 6 * j, 34, red);
      }
    }
  }

  function place(x, y, s, r, fn) {
    g.save();
    g.translate(x, y);
    g.rotate(r);
    g.scale(s, s);
    fn();
    g.restore();
  }
  function fly(t) {
    let a = (t * tau) / 4;
    place(
      314 + 14 * Math.sin(a),
      206 + 14 * Math.sin(2 * a),
      1,
      0.047 * Math.cos(2 * a),
      () => {
        for (let i = 0; i < 3; i++) {
          let x = -250 - 26 * Math.sin(6 * a + i);
          path("M" + x + " " + i * 16 + "h41", null, 3, "#ffffffa0");
        }
        path("M-15 23L-86 -66Q-94 -78 -64 -79L-39 -79L65 19", "#ed4934", 4);
        path("M-49 5Q-58 -26 -24 -50L14 -55L46 10", C || white, 4);
        place(
          -9,
          -47,
          C ? 0.245 : 0.316,
          -0.05 + 0.034 * Math.sin(2 * a),
          () => {
            g.translate(-353, -568);
            head(t, 0, false, 0.58 + 0.12 * Math.cos(5 * a));
          },
        );
        let w = 10 * Math.sin(a * 6);
        path(
          "M-29 -47C-65 -58 -88 " +
            (-23 + w) +
            " -148 " +
            (-55 - w) +
            "L-134 " +
            (-36 - w) +
            "L-153 " +
            (-26 - w) +
            "Q-103 " +
            (-8 + w) +
            " -31 -32Z",
          "#ed3838",
          3,
        );
        path("M-33 -48Q-2 -38 10 -51L14 -38Q-5 -23 -35 -33Z", red, 4);
        path(
          "M-196 23L-224 -43Q-213 -72 -176 -52L-132 3L-54 -9Q-8 13 49 -13Q76 -34 151 -20Q177 16 153 54Q99 98 -126 41L-203 37Z",
          "#ee5236",
          5,
        );
        path("M-196 23Q-90 23 145 12L143 25Q-26 43 -196 23", "#ffda61", 0);
        path("M-204 12L-236 20Q-250 31 -182 31L-147 23Z", "#ffbe45", 4);
        path("M140 -21Q122 15 144 59L169 53Q193 14 166 -18Z", "#ffc947", 4);
        path("M157 -7L164 0M160 10l6 7M161 27l6 7", null, 4);
        oval(190, 16, 11, 69, "#ffffff65");
        let blade = 67 * Math.sin(7 * a);
        oval(
          190,
          16,
          5,
          Math.abs(blade) + 4,
          "#34465c",
          0.12 * Math.cos(7 * a),
        );
        oval(185, 16, 15, 13, ink);
        oval(185, 16, 12, 10, "#ffd85b");
        path("M28 53L67 94L98 50", null, 6);
        oval(67, 94, 20, 20, ink);
        oval(67, 94, 10, 10, "#8baabe");
        oval(67, 94, 4, 4, white);
        path("M28 29L110 28L-3 90Q-37 99 -87 79Z", "#ffbc38", 5);
        path("M-38 65L30 40M-15 71L56 40", null, 3, "#dd7725");
        oval(-95, 20, 19, 19, white);
        oval(-95, 24, 8, 6, ink);
        for (let x of [-9, 0, 9]) oval(x - 95, 13 + Math.abs(x) / 3, 3, 4, ink);
        path("M-40 -3Q-44 -22 -28 -20Q-10 -24 -9 -5Q-16 4 -40 -3Z", white, 3);
        path("M-30 -3v-6M-20 -4v-5", null, 2);
      },
    );
  }
  function sleep(t) {
    g.lineCap = g.lineJoin = "round";
    let a = (t * tau) / 4,
      breath = (1 - Math.cos(a)) * 0.5;
    g.save();
    g.translate(64, 42);
    g.scale(0.9, 0.9);
    path("M57 258Q255 256 498 259L533 472H22Z", "#ee302b", 6);
    path(
      "M55 386Q155 377 263 384T509 381M35 451Q137 447 228 449T519 441",
      null,
      4,
    );
    path("M70 272h62M371 271h97", null, 3, "#ff7862");
    group(413, 211, 0.028 * Math.sin(a), () => {
      path(
        "M416 219C393 195 391 126 416 121Q461 106 463 207L455 234Z",
        "#e9e2d7",
        5,
      );
      path(
        "M379 208Q412 211 428 217C395 185 403 120 428 116C466 109 480 193 475 263L353 257L344 216",
        white,
        5.7,
      );
      path("M430 151q15 -6 29 -7M441 175q16 -4 26 -2", null, 4.4);
    });
    g.save();
    g.translate(0, 258);
    g.scale(1, 1 + 0.091 * breath);
    g.translate(0, -258);
    path(
      "M233 198C264 222 257 148 309 145Q370 140 381 209L402 212L414 257Q311 255 236 263Z",
      C || white,
      5.5,
    );
    path("M383 213L417 219L426 254L379 254Z", white, 0);
    if (C) {
      path(
        "M368 180Q353 210 361 256L383 256Q377 215 383 207Z",
        outfit === 3 ? white : C,
        3,
      );
      if (outfit === 0) path("M254 201L329 189L307 171Z", white, 3);
      if (outfit === 1 || outfit === 2)
        for (const x of [279, 314, 345])
          text(outfit === 1 ? "✿" : "★", x, 195, 21, gold);
      if (outfit === 3) path("M344 158Q333 182 330 217", null, 12, ink);
      if (outfit === 4 || outfit === 5)
        path("M257 195L274 237L239 239Z", red, 3);
      if (outfit === 6) box(286, 165, 47, 37, 6, "#597a97");
    }
    g.restore();
    path(
      "M246 203C228 189 233 83 187 54C152 30 107 43 94 91C84 132 98 173 85 197C70 233 82 270 115 271Q146 275 183 266L241 261Z",
      white,
      6,
    );
    path("M111 184q9 8 22 13M247 201q-7 33 -4 63", null, 6);
    path("M129 43C122 29 136 5 151 10Q174 15 161 42Z", ink, 3);
    path("M133 36Q141 9 154 17Q142 15 137 36", white, 2, white);
    if (C) {
      g.save();
      g.translate(145, 187);
      g.rotate(-Math.PI / 2);
      g.scale(0.43, 0.43);
      g.translate(-353, -320);
      if (outfit === 6) {
        g.globalAlpha = 0.3;
        oval(353, 319, 310, 298, "#90d9f5");
        g.globalAlpha = 1;
        g.beginPath();
        g.ellipse(353, 319, 310, 298, 0, 0, tau);
        g.strokeStyle = ink;
        g.lineWidth = 10;
        g.stroke();
      }
      hat(outfit);
      g.restore();
    }
    group(147, 268, 0.02 * Math.sin(a), () => {
      path("M143 271C130 344 132 447 151 443C170 438 155 313 150 270", ink, 5);
      path("M140 341Q139 430 151 434Q158 430 156 388", null, 3, white);
    });
    g.save();
    g.translate(0, -breath * 4);
    path(
      "M283 217Q318 214 333 214C367 212 372 275 346 277Q327 282 319 262L280 260",
      white,
      5.5,
    );
    path("M332 274l1 -17M350 273l-3 -19", null, 3.7);
    if (C) path("M283 216L314 214L315 262L281 261", C, 4);
    g.restore();
    g.save();
    g.translate(0, -10.3 * breath);
    let feather = "#ffda1b";
    path("M311 141L351 136L363 145L352 144L363 153L326 147Z", feather, 3.6);
    path("M303 142L310 112L325 106L331 140Z", feather, 3);
    group(321, 115, 0.04 * Math.sin(a), () => {
      path(
        "M315 115Q326 99 307 93C287 84 269 80 280 62Q286 53 306 51Q334 41 307 22L326 25L326 12L336 28L345 15L340 46L364 31L358 49L371 54L356 61L368 77L351 75L354 89Q329 91 328 114",
        feather,
        3.9,
      );
      path(
        "M307 61l10 -2M327 58l9 4M327 22l1 13M351 50l12 2M350 65l10 11M345 81l3 9",
        null,
        3.3,
      );
    });
    path(
      "M297 147Q283 115 299 135Q293 107 307 132Q312 101 313 144M315 144Q319 104 324 129Q339 105 331 135Q346 112 333 145",
      feather,
      3.5,
    );
    g.restore();
    g.restore();
  }

  g.save();
  g.clearRect(0, 0, 640, 480);
  g.lineCap = g.lineJoin = "round";
  if (i === 4) {
    g.translate(-64, 0);
    g.scale(1.2, 1.2);
    fly(t);
  } else if (i === 5) {
    g.scale(1, 1);
    sleep(t);
  } else {
    g.translate(5, 0);
    g.scale(1.75, 1.75);
    dog(i, t);
  }
  g.restore();
}
