export interface SpriteFrame {
  ax: number;
  ay: number;
  aw: number;
  ah: number;
  svgX: number;
  svgY: number;
  svgW: number;
  svgH: number;
}

export interface PlantAtlas {
  src: string;
  width: number;
  height: number;
  sprites: Record<string, SpriteFrame>;
}

export const PLANT_ATLASES = {
  "bell-flower-left": {
    "src": "/assets/images/hero/webp/bell-flower_v1.webp",
    "width": 1008,
    "height": 1611,
    "sprites": {
      "topStem": {
        "ax": 4,
        "ay": 4,
        "aw": 535,
        "ah": 1122,
        "svgX": 98,
        "svgY": 0,
        "svgW": 535,
        "svgH": 1122
      },
      "lowStem": {
        "ax": 543,
        "ay": 4,
        "aw": 397,
        "ah": 381,
        "svgX": 116,
        "svgY": 506,
        "svgW": 397,
        "svgH": 381
      },
      "midStem": {
        "ax": 4,
        "ay": 1130,
        "aw": 320,
        "ah": 276,
        "svgX": 160,
        "svgY": 195,
        "svgW": 320,
        "svgH": 276
      },
      "leaf": {
        "ax": 328,
        "ay": 1130,
        "aw": 130,
        "ah": 274,
        "svgX": 0,
        "svgY": 595,
        "svgW": 130,
        "svgH": 274
      },
      "midInner": {
        "ax": 462,
        "ay": 1130,
        "aw": 264,
        "ah": 257,
        "svgX": 372,
        "svgY": 219,
        "svgW": 264,
        "svgH": 257
      },
      "midOuter": {
        "ax": 730,
        "ay": 1130,
        "aw": 274,
        "ah": 235,
        "svgX": 360,
        "svgY": 216,
        "svgW": 274,
        "svgH": 235
      },
      "botInner": {
        "ax": 4,
        "ay": 1410,
        "aw": 206,
        "ah": 197,
        "svgX": 435,
        "svgY": 514,
        "svgW": 206,
        "svgH": 197
      },
      "botOuter": {
        "ax": 214,
        "ay": 1410,
        "aw": 210,
        "ah": 175,
        "svgX": 429,
        "svgY": 512,
        "svgW": 210,
        "svgH": 175
      },
      "topInner": {
        "ax": 428,
        "ay": 1410,
        "aw": 173,
        "ah": 169,
        "svgX": 562,
        "svgY": 57,
        "svgW": 173,
        "svgH": 169
      },
      "topOuter": {
        "ax": 605,
        "ay": 1410,
        "aw": 180,
        "ah": 151,
        "svgX": 555,
        "svgY": 56,
        "svgW": 180,
        "svgH": 151
      }
    }
  },
  "bell-flower-right": {
    "src": "/assets/images/hero/webp/bell-flower_v2.webp",
    "width": 1018,
    "height": 1398,
    "sprites": {
      "topStem": {
        "ax": 4,
        "ay": 4,
        "aw": 610,
        "ah": 1118,
        "svgX": 127,
        "svgY": 0,
        "svgW": 610,
        "svgH": 1118
      },
      "lowStem": {
        "ax": 618,
        "ay": 4,
        "aw": 396,
        "ah": 507,
        "svgX": 296,
        "svgY": 198,
        "svgW": 396,
        "svgH": 507
      },
      "lowInner": {
        "ax": 4,
        "ay": 1126,
        "aw": 281,
        "ah": 268,
        "svgX": 153,
        "svgY": 224,
        "svgW": 281,
        "svgH": 268
      },
      "lowOuter": {
        "ax": 289,
        "ay": 1126,
        "aw": 280,
        "ah": 223,
        "svgX": 155,
        "svgY": 224,
        "svgW": 280,
        "svgH": 223
      },
      "topInner": {
        "ax": 573,
        "ay": 1126,
        "aw": 206,
        "ah": 202,
        "svgX": 0,
        "svgY": 66,
        "svgW": 206,
        "svgH": 202
      },
      "topOuter": {
        "ax": 783,
        "ay": 1126,
        "aw": 215,
        "ah": 185,
        "svgX": 0,
        "svgY": 63,
        "svgW": 215,
        "svgH": 185
      }
    }
  },
  "tulip-large": {
    "src": "/assets/images/hero/webp/tulip_v1.webp",
    "width": 1174,
    "height": 842,
    "sprites": {
      "stem": {
        "ax": 4,
        "ay": 4,
        "aw": 316,
        "ah": 652,
        "svgX": 233,
        "svgY": 214,
        "svgW": 316,
        "svgH": 652
      },
      "petal0": {
        "ax": 324,
        "ay": 4,
        "aw": 293,
        "ah": 323,
        "svgX": 0,
        "svgY": 0,
        "svgW": 293,
        "svgH": 323
      },
      "petal4": {
        "ax": 621,
        "ay": 4,
        "aw": 134,
        "ah": 261,
        "svgX": 167,
        "svgY": 0,
        "svgW": 134,
        "svgH": 261
      },
      "petal1": {
        "ax": 759,
        "ay": 4,
        "aw": 164,
        "ah": 209,
        "svgX": 98,
        "svgY": 43,
        "svgW": 164,
        "svgH": 209
      },
      "petal3": {
        "ax": 927,
        "ay": 4,
        "aw": 243,
        "ah": 183,
        "svgX": 29,
        "svgY": 88,
        "svgW": 243,
        "svgH": 183
      },
      "leafLeft": {
        "ax": 4,
        "ay": 660,
        "aw": 227,
        "ah": 178,
        "svgX": 321,
        "svgY": 604,
        "svgW": 227,
        "svgH": 178
      },
      "leafRight": {
        "ax": 235,
        "ay": 660,
        "aw": 122,
        "ah": 162,
        "svgX": 490,
        "svgY": 618,
        "svgW": 122,
        "svgH": 162
      },
      "petal2": {
        "ax": 361,
        "ay": 660,
        "aw": 240,
        "ah": 148,
        "svgX": 11,
        "svgY": 143,
        "svgW": 240,
        "svgH": 148
      },
      "petal5": {
        "ax": 605,
        "ay": 660,
        "aw": 266,
        "ah": 126,
        "svgX": 0,
        "svgY": 219,
        "svgW": 266,
        "svgH": 126
      }
    }
  },
  "tulip-small": {
    "src": "/assets/images/hero/webp/tulip_v2.webp",
    "width": 845,
    "height": 528,
    "sprites": {
      "stem": {
        "ax": 4,
        "ay": 4,
        "aw": 81,
        "ah": 520,
        "svgX": 87,
        "svgY": 116,
        "svgW": 81,
        "svgH": 520
      },
      "petal3": {
        "ax": 89,
        "ay": 4,
        "aw": 91,
        "ah": 153,
        "svgX": 50,
        "svgY": 0,
        "svgW": 91,
        "svgH": 153
      },
      "petal0": {
        "ax": 184,
        "ay": 4,
        "aw": 189,
        "ah": 139,
        "svgX": 0,
        "svgY": 15,
        "svgW": 189,
        "svgH": 139
      },
      "petal1": {
        "ax": 377,
        "ay": 4,
        "aw": 83,
        "ah": 139,
        "svgX": 80,
        "svgY": 5,
        "svgW": 83,
        "svgH": 139
      },
      "petal4": {
        "ax": 464,
        "ay": 4,
        "aw": 85,
        "ah": 138,
        "svgX": 107,
        "svgY": 15,
        "svgW": 85,
        "svgH": 138
      },
      "petal2": {
        "ax": 553,
        "ay": 4,
        "aw": 90,
        "ah": 124,
        "svgX": 30,
        "svgY": 19,
        "svgW": 90,
        "svgH": 124
      },
      "leaf": {
        "ax": 647,
        "ay": 4,
        "aw": 75,
        "ah": 111,
        "svgX": 87,
        "svgY": 317,
        "svgW": 75,
        "svgH": 111
      },
      "petal5": {
        "ax": 726,
        "ay": 4,
        "aw": 115,
        "ah": 107,
        "svgX": 0,
        "svgY": 50,
        "svgW": 115,
        "svgH": 107
      }
    }
  },
  "daisy-center": {
    "src": "/assets/images/hero/webp/asset9.webp",
    "width": 1149,
    "height": 429,
    "sprites": {
      "stem": {
        "ax": 4,
        "ay": 4,
        "aw": 99,
        "ah": 421,
        "svgX": 153,
        "svgY": 185,
        "svgW": 99,
        "svgH": 421
      },
      "headBack": {
        "ax": 107,
        "ay": 4,
        "aw": 350,
        "ah": 188,
        "svgX": 0,
        "svgY": 0,
        "svgW": 350,
        "svgH": 188
      },
      "headFront": {
        "ax": 461,
        "ay": 4,
        "aw": 341,
        "ah": 151,
        "svgX": 4,
        "svgY": 78,
        "svgW": 341,
        "svgH": 151
      },
      "leaf": {
        "ax": 806,
        "ay": 4,
        "aw": 131,
        "ah": 110,
        "svgX": 116,
        "svgY": 405,
        "svgW": 131,
        "svgH": 110
      },
      "headCenter": {
        "ax": 941,
        "ay": 4,
        "aw": 204,
        "ah": 110,
        "svgX": 74,
        "svgY": 51,
        "svgW": 204,
        "svgH": 110
      }
    }
  }
} as const;

/**
 * Pre-baked Hero sprite atlases with paper-grain, color grading, depth blur,
 * and pre-clipped/aligned bell-flower bone segments so runtime rendering uses
 * zero ctx.filter, zero CSS filter, and zero ctx.clip() calls.
 */
export const HERO_BAKED_ATLASES: Record<keyof typeof PLANT_ATLASES, PlantAtlas> = {
  "bell-flower-left": {
    "src": "/assets/images/hero/baked/bell-flower_v1.webp",
    "width": 1007,
    "height": 811,
    "sprites": {
      "bone3": { "ax": 4, "ay": 4, "aw": 74, "ah": 435, "svgX": 109, "svgY": 435, "svgW": 74, "svgH": 435 },
      "bone0": { "ax": 82, "ay": 4, "aw": 34, "ah": 282, "svgX": 100, "svgY": 840, "svgW": 34, "svgH": 282 },
      "leaf": { "ax": 120, "ay": 4, "aw": 130, "ah": 274, "svgX": 0, "svgY": 595, "svgW": 130, "svgH": 274 },
      "midInner": { "ax": 254, "ay": 4, "aw": 264, "ah": 257, "svgX": 372, "svgY": 219, "svgW": 264, "svgH": 257 },
      "bone6": { "ax": 522, "ay": 4, "aw": 89, "ah": 255, "svgX": 156, "svgY": 210, "svgW": 89, "svgH": 255 },
      "midOuter": { "ax": 615, "ay": 4, "aw": 274, "ah": 235, "svgX": 360, "svgY": 216, "svgW": 274, "svgH": 235 },
      "bone1": { "ax": 893, "ay": 4, "aw": 89, "ah": 226, "svgX": 107, "svgY": 650, "svgW": 89, "svgH": 226 },
      "bone7": { "ax": 4, "ay": 443, "aw": 146, "ah": 209, "svgX": 215, "svgY": 31, "svgW": 146, "svgH": 209 },
      "botInner": { "ax": 154, "ay": 443, "aw": 206, "ah": 197, "svgX": 435, "svgY": 514, "svgW": 206, "svgH": 197 },
      "bone4": { "ax": 364, "ay": 443, "aw": 92, "ah": 183, "svgX": 155, "svgY": 278, "svgW": 92, "svgH": 183 },
      "botOuter": { "ax": 460, "ay": 443, "aw": 210, "ah": 175, "svgX": 429, "svgY": 512, "svgW": 210, "svgH": 175 },
      "topInner": { "ax": 674, "ay": 443, "aw": 173, "ah": 169, "svgX": 562, "svgY": 57, "svgW": 173, "svgH": 169 },
      "bone2": { "ax": 851, "ay": 443, "aw": 139, "ah": 161, "svgX": 165, "svgY": 522, "svgW": 139, "svgH": 161 },
      "topOuter": { "ax": 4, "ay": 656, "aw": 180, "ah": 151, "svgX": 555, "svgY": 56, "svgW": 180, "svgH": 151 },
      "bone5": { "ax": 188, "ay": 656, "aw": 264, "ah": 116, "svgX": 215, "svgY": 194, "svgW": 264, "svgH": 116 },
      "bone8": { "ax": 456, "ay": 656, "aw": 302, "ah": 91, "svgX": 329, "svgY": 0, "svgW": 302, "svgH": 91 },
      "bone9": { "ax": 762, "ay": 656, "aw": 241, "ah": 59, "svgX": 271, "svgY": 505, "svgW": 241, "svgH": 59 }
    }
  },
  "bell-flower-right": {
    "src": "/assets/images/hero/baked/bell-flower_v2.webp",
    "width": 909,
    "height": 734,
    "sprites": {
      "bone2": { "ax": 4, "ay": 4, "aw": 140, "ah": 398, "svgX": 550, "svgY": 305, "svgW": 140, "svgH": 398 },
      "bone5": { "ax": 148, "ay": 4, "aw": 121, "ah": 340, "svgX": 545, "svgY": 225, "svgW": 121, "svgH": 340 },
      "bone1": { "ax": 273, "ay": 4, "aw": 75, "ah": 320, "svgX": 637, "svgY": 535, "svgW": 75, "svgH": 320 },
      "bone0": { "ax": 352, "ay": 4, "aw": 53, "ah": 293, "svgX": 684, "svgY": 825, "svgW": 53, "svgH": 293 },
      "lowInner": { "ax": 409, "ay": 4, "aw": 281, "ah": 268, "svgX": 153, "svgY": 224, "svgW": 281, "svgH": 268 },
      "bone6": { "ax": 694, "ay": 4, "aw": 177, "ah": 232, "svgX": 399, "svgY": 23, "svgW": 177, "svgH": 232 },
      "lowOuter": { "ax": 4, "ay": 406, "aw": 280, "ah": 223, "svgX": 155, "svgY": 224, "svgW": 280, "svgH": 223 },
      "topInner": { "ax": 288, "ay": 406, "aw": 206, "ah": 202, "svgX": 0, "svgY": 66, "svgW": 206, "svgH": 202 },
      "topOuter": { "ax": 498, "ay": 406, "aw": 215, "ah": 185, "svgX": 0, "svgY": 63, "svgW": 215, "svgH": 185 },
      "bone3": { "ax": 717, "ay": 406, "aw": 188, "ah": 135, "svgX": 395, "svgY": 200, "svgW": 188, "svgH": 135 },
      "bone8": { "ax": 4, "ay": 633, "aw": 147, "ah": 97, "svgX": 129, "svgY": 7, "svgW": 147, "svgH": 97 },
      "bone4": { "ax": 155, "ay": 633, "aw": 127, "ah": 90, "svgX": 298, "svgY": 200, "svgW": 127, "svgH": 90 },
      "bone7": { "ax": 286, "ay": 633, "aw": 187, "ah": 57, "svgX": 244, "svgY": 0, "svgW": 187, "svgH": 57 }
    }
  },
  "tulip-large": {
    ...PLANT_ATLASES["tulip-large"],
    src: "/assets/images/hero/baked/tulip_v1.webp",
  },
  "tulip-small": {
    ...PLANT_ATLASES["tulip-small"],
    src: "/assets/images/hero/baked/tulip_v2.webp",
  },
  "daisy-center": {
    ...PLANT_ATLASES["daisy-center"],
    src: "/assets/images/hero/baked/asset9.webp",
  },
};
