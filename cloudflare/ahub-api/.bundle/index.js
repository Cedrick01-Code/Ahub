var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
  get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
}) : x)(function(x) {
  if (typeof require !== "undefined") return require.apply(this, arguments);
  throw Error('Dynamic require of "' + x + '" is not supported');
});
var __commonJS = (cb, mod) => function __require2() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// node-built-in-modules:crypto
import libDefault from "crypto";
var require_crypto = __commonJS({
  "node-built-in-modules:crypto"(exports, module) {
    module.exports = libDefault;
  }
});

// node_modules/bcryptjs/dist/bcrypt.js
var require_bcrypt = __commonJS({
  "node_modules/bcryptjs/dist/bcrypt.js"(exports, module) {
    (function(global, factory) {
      if (typeof define === "function" && define["amd"])
        define([], factory);
      else if (typeof __require === "function" && typeof module === "object" && module && module["exports"])
        module["exports"] = factory();
      else
        (global["dcodeIO"] = global["dcodeIO"] || {})["bcrypt"] = factory();
    })(exports, function() {
      "use strict";
      var bcrypt2 = {};
      var randomFallback = null;
      function random(len) {
        if (typeof module !== "undefined" && module && module["exports"])
          try {
            return require_crypto()["randomBytes"](len);
          } catch (e) {
          }
        try {
          var a;
          (self["crypto"] || self["msCrypto"])["getRandomValues"](a = new Uint32Array(len));
          return Array.prototype.slice.call(a);
        } catch (e) {
        }
        if (!randomFallback)
          throw Error("Neither WebCryptoAPI nor a crypto module is available. Use bcrypt.setRandomFallback to set an alternative");
        return randomFallback(len);
      }
      __name(random, "random");
      var randomAvailable = false;
      try {
        random(1);
        randomAvailable = true;
      } catch (e) {
      }
      randomFallback = null;
      bcrypt2.setRandomFallback = function(random2) {
        randomFallback = random2;
      };
      bcrypt2.genSaltSync = function(rounds, seed_length) {
        rounds = rounds || GENSALT_DEFAULT_LOG2_ROUNDS;
        if (typeof rounds !== "number")
          throw Error("Illegal arguments: " + typeof rounds + ", " + typeof seed_length);
        if (rounds < 4)
          rounds = 4;
        else if (rounds > 31)
          rounds = 31;
        var salt = [];
        salt.push("$2a$");
        if (rounds < 10)
          salt.push("0");
        salt.push(rounds.toString());
        salt.push("$");
        salt.push(base64_encode(random(BCRYPT_SALT_LEN), BCRYPT_SALT_LEN));
        return salt.join("");
      };
      bcrypt2.genSalt = function(rounds, seed_length, callback) {
        if (typeof seed_length === "function")
          callback = seed_length, seed_length = void 0;
        if (typeof rounds === "function")
          callback = rounds, rounds = void 0;
        if (typeof rounds === "undefined")
          rounds = GENSALT_DEFAULT_LOG2_ROUNDS;
        else if (typeof rounds !== "number")
          throw Error("illegal arguments: " + typeof rounds);
        function _async(callback2) {
          nextTick(function() {
            try {
              callback2(null, bcrypt2.genSaltSync(rounds));
            } catch (err) {
              callback2(err);
            }
          });
        }
        __name(_async, "_async");
        if (callback) {
          if (typeof callback !== "function")
            throw Error("Illegal callback: " + typeof callback);
          _async(callback);
        } else
          return new Promise(function(resolve, reject) {
            _async(function(err, res) {
              if (err) {
                reject(err);
                return;
              }
              resolve(res);
            });
          });
      };
      bcrypt2.hashSync = function(s, salt) {
        if (typeof salt === "undefined")
          salt = GENSALT_DEFAULT_LOG2_ROUNDS;
        if (typeof salt === "number")
          salt = bcrypt2.genSaltSync(salt);
        if (typeof s !== "string" || typeof salt !== "string")
          throw Error("Illegal arguments: " + typeof s + ", " + typeof salt);
        return _hash(s, salt);
      };
      bcrypt2.hash = function(s, salt, callback, progressCallback) {
        function _async(callback2) {
          if (typeof s === "string" && typeof salt === "number")
            bcrypt2.genSalt(salt, function(err, salt2) {
              _hash(s, salt2, callback2, progressCallback);
            });
          else if (typeof s === "string" && typeof salt === "string")
            _hash(s, salt, callback2, progressCallback);
          else
            nextTick(callback2.bind(this, Error("Illegal arguments: " + typeof s + ", " + typeof salt)));
        }
        __name(_async, "_async");
        if (callback) {
          if (typeof callback !== "function")
            throw Error("Illegal callback: " + typeof callback);
          _async(callback);
        } else
          return new Promise(function(resolve, reject) {
            _async(function(err, res) {
              if (err) {
                reject(err);
                return;
              }
              resolve(res);
            });
          });
      };
      function safeStringCompare(known, unknown) {
        var right = 0, wrong = 0;
        for (var i = 0, k = known.length; i < k; ++i) {
          if (known.charCodeAt(i) === unknown.charCodeAt(i))
            ++right;
          else
            ++wrong;
        }
        if (right < 0)
          return false;
        return wrong === 0;
      }
      __name(safeStringCompare, "safeStringCompare");
      bcrypt2.compareSync = function(s, hash) {
        if (typeof s !== "string" || typeof hash !== "string")
          throw Error("Illegal arguments: " + typeof s + ", " + typeof hash);
        if (hash.length !== 60)
          return false;
        return safeStringCompare(bcrypt2.hashSync(s, hash.substr(0, hash.length - 31)), hash);
      };
      bcrypt2.compare = function(s, hash, callback, progressCallback) {
        function _async(callback2) {
          if (typeof s !== "string" || typeof hash !== "string") {
            nextTick(callback2.bind(this, Error("Illegal arguments: " + typeof s + ", " + typeof hash)));
            return;
          }
          if (hash.length !== 60) {
            nextTick(callback2.bind(this, null, false));
            return;
          }
          bcrypt2.hash(s, hash.substr(0, 29), function(err, comp) {
            if (err)
              callback2(err);
            else
              callback2(null, safeStringCompare(comp, hash));
          }, progressCallback);
        }
        __name(_async, "_async");
        if (callback) {
          if (typeof callback !== "function")
            throw Error("Illegal callback: " + typeof callback);
          _async(callback);
        } else
          return new Promise(function(resolve, reject) {
            _async(function(err, res) {
              if (err) {
                reject(err);
                return;
              }
              resolve(res);
            });
          });
      };
      bcrypt2.getRounds = function(hash) {
        if (typeof hash !== "string")
          throw Error("Illegal arguments: " + typeof hash);
        return parseInt(hash.split("$")[2], 10);
      };
      bcrypt2.getSalt = function(hash) {
        if (typeof hash !== "string")
          throw Error("Illegal arguments: " + typeof hash);
        if (hash.length !== 60)
          throw Error("Illegal hash length: " + hash.length + " != 60");
        return hash.substring(0, 29);
      };
      var nextTick = typeof process !== "undefined" && process && typeof process.nextTick === "function" ? typeof setImmediate === "function" ? setImmediate : process.nextTick : setTimeout;
      function stringToBytes(str) {
        var out = [], i = 0;
        utfx.encodeUTF16toUTF8(function() {
          if (i >= str.length) return null;
          return str.charCodeAt(i++);
        }, function(b) {
          out.push(b);
        });
        return out;
      }
      __name(stringToBytes, "stringToBytes");
      var BASE64_CODE = "./ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789".split("");
      var BASE64_INDEX = [
        -1,
        -1,
        -1,
        -1,
        -1,
        -1,
        -1,
        -1,
        -1,
        -1,
        -1,
        -1,
        -1,
        -1,
        -1,
        -1,
        -1,
        -1,
        -1,
        -1,
        -1,
        -1,
        -1,
        -1,
        -1,
        -1,
        -1,
        -1,
        -1,
        -1,
        -1,
        -1,
        -1,
        -1,
        -1,
        -1,
        -1,
        -1,
        -1,
        -1,
        -1,
        -1,
        -1,
        -1,
        -1,
        -1,
        0,
        1,
        54,
        55,
        56,
        57,
        58,
        59,
        60,
        61,
        62,
        63,
        -1,
        -1,
        -1,
        -1,
        -1,
        -1,
        -1,
        2,
        3,
        4,
        5,
        6,
        7,
        8,
        9,
        10,
        11,
        12,
        13,
        14,
        15,
        16,
        17,
        18,
        19,
        20,
        21,
        22,
        23,
        24,
        25,
        26,
        27,
        -1,
        -1,
        -1,
        -1,
        -1,
        -1,
        28,
        29,
        30,
        31,
        32,
        33,
        34,
        35,
        36,
        37,
        38,
        39,
        40,
        41,
        42,
        43,
        44,
        45,
        46,
        47,
        48,
        49,
        50,
        51,
        52,
        53,
        -1,
        -1,
        -1,
        -1,
        -1
      ];
      var stringFromCharCode = String.fromCharCode;
      function base64_encode(b, len) {
        var off = 0, rs = [], c1, c2;
        if (len <= 0 || len > b.length)
          throw Error("Illegal len: " + len);
        while (off < len) {
          c1 = b[off++] & 255;
          rs.push(BASE64_CODE[c1 >> 2 & 63]);
          c1 = (c1 & 3) << 4;
          if (off >= len) {
            rs.push(BASE64_CODE[c1 & 63]);
            break;
          }
          c2 = b[off++] & 255;
          c1 |= c2 >> 4 & 15;
          rs.push(BASE64_CODE[c1 & 63]);
          c1 = (c2 & 15) << 2;
          if (off >= len) {
            rs.push(BASE64_CODE[c1 & 63]);
            break;
          }
          c2 = b[off++] & 255;
          c1 |= c2 >> 6 & 3;
          rs.push(BASE64_CODE[c1 & 63]);
          rs.push(BASE64_CODE[c2 & 63]);
        }
        return rs.join("");
      }
      __name(base64_encode, "base64_encode");
      function base64_decode(s, len) {
        var off = 0, slen = s.length, olen = 0, rs = [], c1, c2, c3, c4, o, code;
        if (len <= 0)
          throw Error("Illegal len: " + len);
        while (off < slen - 1 && olen < len) {
          code = s.charCodeAt(off++);
          c1 = code < BASE64_INDEX.length ? BASE64_INDEX[code] : -1;
          code = s.charCodeAt(off++);
          c2 = code < BASE64_INDEX.length ? BASE64_INDEX[code] : -1;
          if (c1 == -1 || c2 == -1)
            break;
          o = c1 << 2 >>> 0;
          o |= (c2 & 48) >> 4;
          rs.push(stringFromCharCode(o));
          if (++olen >= len || off >= slen)
            break;
          code = s.charCodeAt(off++);
          c3 = code < BASE64_INDEX.length ? BASE64_INDEX[code] : -1;
          if (c3 == -1)
            break;
          o = (c2 & 15) << 4 >>> 0;
          o |= (c3 & 60) >> 2;
          rs.push(stringFromCharCode(o));
          if (++olen >= len || off >= slen)
            break;
          code = s.charCodeAt(off++);
          c4 = code < BASE64_INDEX.length ? BASE64_INDEX[code] : -1;
          o = (c3 & 3) << 6 >>> 0;
          o |= c4;
          rs.push(stringFromCharCode(o));
          ++olen;
        }
        var res = [];
        for (off = 0; off < olen; off++)
          res.push(rs[off].charCodeAt(0));
        return res;
      }
      __name(base64_decode, "base64_decode");
      var utfx = (function() {
        "use strict";
        var utfx2 = {};
        utfx2.MAX_CODEPOINT = 1114111;
        utfx2.encodeUTF8 = function(src, dst) {
          var cp = null;
          if (typeof src === "number")
            cp = src, src = /* @__PURE__ */ __name(function() {
              return null;
            }, "src");
          while (cp !== null || (cp = src()) !== null) {
            if (cp < 128)
              dst(cp & 127);
            else if (cp < 2048)
              dst(cp >> 6 & 31 | 192), dst(cp & 63 | 128);
            else if (cp < 65536)
              dst(cp >> 12 & 15 | 224), dst(cp >> 6 & 63 | 128), dst(cp & 63 | 128);
            else
              dst(cp >> 18 & 7 | 240), dst(cp >> 12 & 63 | 128), dst(cp >> 6 & 63 | 128), dst(cp & 63 | 128);
            cp = null;
          }
        };
        utfx2.decodeUTF8 = function(src, dst) {
          var a, b, c, d, fail2 = /* @__PURE__ */ __name(function(b2) {
            b2 = b2.slice(0, b2.indexOf(null));
            var err = Error(b2.toString());
            err.name = "TruncatedError";
            err["bytes"] = b2;
            throw err;
          }, "fail");
          while ((a = src()) !== null) {
            if ((a & 128) === 0)
              dst(a);
            else if ((a & 224) === 192)
              (b = src()) === null && fail2([a, b]), dst((a & 31) << 6 | b & 63);
            else if ((a & 240) === 224)
              ((b = src()) === null || (c = src()) === null) && fail2([a, b, c]), dst((a & 15) << 12 | (b & 63) << 6 | c & 63);
            else if ((a & 248) === 240)
              ((b = src()) === null || (c = src()) === null || (d = src()) === null) && fail2([a, b, c, d]), dst((a & 7) << 18 | (b & 63) << 12 | (c & 63) << 6 | d & 63);
            else throw RangeError("Illegal starting byte: " + a);
          }
        };
        utfx2.UTF16toUTF8 = function(src, dst) {
          var c1, c2 = null;
          while (true) {
            if ((c1 = c2 !== null ? c2 : src()) === null)
              break;
            if (c1 >= 55296 && c1 <= 57343) {
              if ((c2 = src()) !== null) {
                if (c2 >= 56320 && c2 <= 57343) {
                  dst((c1 - 55296) * 1024 + c2 - 56320 + 65536);
                  c2 = null;
                  continue;
                }
              }
            }
            dst(c1);
          }
          if (c2 !== null) dst(c2);
        };
        utfx2.UTF8toUTF16 = function(src, dst) {
          var cp = null;
          if (typeof src === "number")
            cp = src, src = /* @__PURE__ */ __name(function() {
              return null;
            }, "src");
          while (cp !== null || (cp = src()) !== null) {
            if (cp <= 65535)
              dst(cp);
            else
              cp -= 65536, dst((cp >> 10) + 55296), dst(cp % 1024 + 56320);
            cp = null;
          }
        };
        utfx2.encodeUTF16toUTF8 = function(src, dst) {
          utfx2.UTF16toUTF8(src, function(cp) {
            utfx2.encodeUTF8(cp, dst);
          });
        };
        utfx2.decodeUTF8toUTF16 = function(src, dst) {
          utfx2.decodeUTF8(src, function(cp) {
            utfx2.UTF8toUTF16(cp, dst);
          });
        };
        utfx2.calculateCodePoint = function(cp) {
          return cp < 128 ? 1 : cp < 2048 ? 2 : cp < 65536 ? 3 : 4;
        };
        utfx2.calculateUTF8 = function(src) {
          var cp, l = 0;
          while ((cp = src()) !== null)
            l += utfx2.calculateCodePoint(cp);
          return l;
        };
        utfx2.calculateUTF16asUTF8 = function(src) {
          var n = 0, l = 0;
          utfx2.UTF16toUTF8(src, function(cp) {
            ++n;
            l += utfx2.calculateCodePoint(cp);
          });
          return [n, l];
        };
        return utfx2;
      })();
      Date.now = Date.now || function() {
        return +/* @__PURE__ */ new Date();
      };
      var BCRYPT_SALT_LEN = 16;
      var GENSALT_DEFAULT_LOG2_ROUNDS = 10;
      var BLOWFISH_NUM_ROUNDS = 16;
      var MAX_EXECUTION_TIME = 100;
      var P_ORIG = [
        608135816,
        2242054355,
        320440878,
        57701188,
        2752067618,
        698298832,
        137296536,
        3964562569,
        1160258022,
        953160567,
        3193202383,
        887688300,
        3232508343,
        3380367581,
        1065670069,
        3041331479,
        2450970073,
        2306472731
      ];
      var S_ORIG = [
        3509652390,
        2564797868,
        805139163,
        3491422135,
        3101798381,
        1780907670,
        3128725573,
        4046225305,
        614570311,
        3012652279,
        134345442,
        2240740374,
        1667834072,
        1901547113,
        2757295779,
        4103290238,
        227898511,
        1921955416,
        1904987480,
        2182433518,
        2069144605,
        3260701109,
        2620446009,
        720527379,
        3318853667,
        677414384,
        3393288472,
        3101374703,
        2390351024,
        1614419982,
        1822297739,
        2954791486,
        3608508353,
        3174124327,
        2024746970,
        1432378464,
        3864339955,
        2857741204,
        1464375394,
        1676153920,
        1439316330,
        715854006,
        3033291828,
        289532110,
        2706671279,
        2087905683,
        3018724369,
        1668267050,
        732546397,
        1947742710,
        3462151702,
        2609353502,
        2950085171,
        1814351708,
        2050118529,
        680887927,
        999245976,
        1800124847,
        3300911131,
        1713906067,
        1641548236,
        4213287313,
        1216130144,
        1575780402,
        4018429277,
        3917837745,
        3693486850,
        3949271944,
        596196993,
        3549867205,
        258830323,
        2213823033,
        772490370,
        2760122372,
        1774776394,
        2652871518,
        566650946,
        4142492826,
        1728879713,
        2882767088,
        1783734482,
        3629395816,
        2517608232,
        2874225571,
        1861159788,
        326777828,
        3124490320,
        2130389656,
        2716951837,
        967770486,
        1724537150,
        2185432712,
        2364442137,
        1164943284,
        2105845187,
        998989502,
        3765401048,
        2244026483,
        1075463327,
        1455516326,
        1322494562,
        910128902,
        469688178,
        1117454909,
        936433444,
        3490320968,
        3675253459,
        1240580251,
        122909385,
        2157517691,
        634681816,
        4142456567,
        3825094682,
        3061402683,
        2540495037,
        79693498,
        3249098678,
        1084186820,
        1583128258,
        426386531,
        1761308591,
        1047286709,
        322548459,
        995290223,
        1845252383,
        2603652396,
        3431023940,
        2942221577,
        3202600964,
        3727903485,
        1712269319,
        422464435,
        3234572375,
        1170764815,
        3523960633,
        3117677531,
        1434042557,
        442511882,
        3600875718,
        1076654713,
        1738483198,
        4213154764,
        2393238008,
        3677496056,
        1014306527,
        4251020053,
        793779912,
        2902807211,
        842905082,
        4246964064,
        1395751752,
        1040244610,
        2656851899,
        3396308128,
        445077038,
        3742853595,
        3577915638,
        679411651,
        2892444358,
        2354009459,
        1767581616,
        3150600392,
        3791627101,
        3102740896,
        284835224,
        4246832056,
        1258075500,
        768725851,
        2589189241,
        3069724005,
        3532540348,
        1274779536,
        3789419226,
        2764799539,
        1660621633,
        3471099624,
        4011903706,
        913787905,
        3497959166,
        737222580,
        2514213453,
        2928710040,
        3937242737,
        1804850592,
        3499020752,
        2949064160,
        2386320175,
        2390070455,
        2415321851,
        4061277028,
        2290661394,
        2416832540,
        1336762016,
        1754252060,
        3520065937,
        3014181293,
        791618072,
        3188594551,
        3933548030,
        2332172193,
        3852520463,
        3043980520,
        413987798,
        3465142937,
        3030929376,
        4245938359,
        2093235073,
        3534596313,
        375366246,
        2157278981,
        2479649556,
        555357303,
        3870105701,
        2008414854,
        3344188149,
        4221384143,
        3956125452,
        2067696032,
        3594591187,
        2921233993,
        2428461,
        544322398,
        577241275,
        1471733935,
        610547355,
        4027169054,
        1432588573,
        1507829418,
        2025931657,
        3646575487,
        545086370,
        48609733,
        2200306550,
        1653985193,
        298326376,
        1316178497,
        3007786442,
        2064951626,
        458293330,
        2589141269,
        3591329599,
        3164325604,
        727753846,
        2179363840,
        146436021,
        1461446943,
        4069977195,
        705550613,
        3059967265,
        3887724982,
        4281599278,
        3313849956,
        1404054877,
        2845806497,
        146425753,
        1854211946,
        1266315497,
        3048417604,
        3681880366,
        3289982499,
        290971e4,
        1235738493,
        2632868024,
        2414719590,
        3970600049,
        1771706367,
        1449415276,
        3266420449,
        422970021,
        1963543593,
        2690192192,
        3826793022,
        1062508698,
        1531092325,
        1804592342,
        2583117782,
        2714934279,
        4024971509,
        1294809318,
        4028980673,
        1289560198,
        2221992742,
        1669523910,
        35572830,
        157838143,
        1052438473,
        1016535060,
        1802137761,
        1753167236,
        1386275462,
        3080475397,
        2857371447,
        1040679964,
        2145300060,
        2390574316,
        1461121720,
        2956646967,
        4031777805,
        4028374788,
        33600511,
        2920084762,
        1018524850,
        629373528,
        3691585981,
        3515945977,
        2091462646,
        2486323059,
        586499841,
        988145025,
        935516892,
        3367335476,
        2599673255,
        2839830854,
        265290510,
        3972581182,
        2759138881,
        3795373465,
        1005194799,
        847297441,
        406762289,
        1314163512,
        1332590856,
        1866599683,
        4127851711,
        750260880,
        613907577,
        1450815602,
        3165620655,
        3734664991,
        3650291728,
        3012275730,
        3704569646,
        1427272223,
        778793252,
        1343938022,
        2676280711,
        2052605720,
        1946737175,
        3164576444,
        3914038668,
        3967478842,
        3682934266,
        1661551462,
        3294938066,
        4011595847,
        840292616,
        3712170807,
        616741398,
        312560963,
        711312465,
        1351876610,
        322626781,
        1910503582,
        271666773,
        2175563734,
        1594956187,
        70604529,
        3617834859,
        1007753275,
        1495573769,
        4069517037,
        2549218298,
        2663038764,
        504708206,
        2263041392,
        3941167025,
        2249088522,
        1514023603,
        1998579484,
        1312622330,
        694541497,
        2582060303,
        2151582166,
        1382467621,
        776784248,
        2618340202,
        3323268794,
        2497899128,
        2784771155,
        503983604,
        4076293799,
        907881277,
        423175695,
        432175456,
        1378068232,
        4145222326,
        3954048622,
        3938656102,
        3820766613,
        2793130115,
        2977904593,
        26017576,
        3274890735,
        3194772133,
        1700274565,
        1756076034,
        4006520079,
        3677328699,
        720338349,
        1533947780,
        354530856,
        688349552,
        3973924725,
        1637815568,
        332179504,
        3949051286,
        53804574,
        2852348879,
        3044236432,
        1282449977,
        3583942155,
        3416972820,
        4006381244,
        1617046695,
        2628476075,
        3002303598,
        1686838959,
        431878346,
        2686675385,
        1700445008,
        1080580658,
        1009431731,
        832498133,
        3223435511,
        2605976345,
        2271191193,
        2516031870,
        1648197032,
        4164389018,
        2548247927,
        300782431,
        375919233,
        238389289,
        3353747414,
        2531188641,
        2019080857,
        1475708069,
        455242339,
        2609103871,
        448939670,
        3451063019,
        1395535956,
        2413381860,
        1841049896,
        1491858159,
        885456874,
        4264095073,
        4001119347,
        1565136089,
        3898914787,
        1108368660,
        540939232,
        1173283510,
        2745871338,
        3681308437,
        4207628240,
        3343053890,
        4016749493,
        1699691293,
        1103962373,
        3625875870,
        2256883143,
        3830138730,
        1031889488,
        3479347698,
        1535977030,
        4236805024,
        3251091107,
        2132092099,
        1774941330,
        1199868427,
        1452454533,
        157007616,
        2904115357,
        342012276,
        595725824,
        1480756522,
        206960106,
        497939518,
        591360097,
        863170706,
        2375253569,
        3596610801,
        1814182875,
        2094937945,
        3421402208,
        1082520231,
        3463918190,
        2785509508,
        435703966,
        3908032597,
        1641649973,
        2842273706,
        3305899714,
        1510255612,
        2148256476,
        2655287854,
        3276092548,
        4258621189,
        236887753,
        3681803219,
        274041037,
        1734335097,
        3815195456,
        3317970021,
        1899903192,
        1026095262,
        4050517792,
        356393447,
        2410691914,
        3873677099,
        3682840055,
        3913112168,
        2491498743,
        4132185628,
        2489919796,
        1091903735,
        1979897079,
        3170134830,
        3567386728,
        3557303409,
        857797738,
        1136121015,
        1342202287,
        507115054,
        2535736646,
        337727348,
        3213592640,
        1301675037,
        2528481711,
        1895095763,
        1721773893,
        3216771564,
        62756741,
        2142006736,
        835421444,
        2531993523,
        1442658625,
        3659876326,
        2882144922,
        676362277,
        1392781812,
        170690266,
        3921047035,
        1759253602,
        3611846912,
        1745797284,
        664899054,
        1329594018,
        3901205900,
        3045908486,
        2062866102,
        2865634940,
        3543621612,
        3464012697,
        1080764994,
        553557557,
        3656615353,
        3996768171,
        991055499,
        499776247,
        1265440854,
        648242737,
        3940784050,
        980351604,
        3713745714,
        1749149687,
        3396870395,
        4211799374,
        3640570775,
        1161844396,
        3125318951,
        1431517754,
        545492359,
        4268468663,
        3499529547,
        1437099964,
        2702547544,
        3433638243,
        2581715763,
        2787789398,
        1060185593,
        1593081372,
        2418618748,
        4260947970,
        69676912,
        2159744348,
        86519011,
        2512459080,
        3838209314,
        1220612927,
        3339683548,
        133810670,
        1090789135,
        1078426020,
        1569222167,
        845107691,
        3583754449,
        4072456591,
        1091646820,
        628848692,
        1613405280,
        3757631651,
        526609435,
        236106946,
        48312990,
        2942717905,
        3402727701,
        1797494240,
        859738849,
        992217954,
        4005476642,
        2243076622,
        3870952857,
        3732016268,
        765654824,
        3490871365,
        2511836413,
        1685915746,
        3888969200,
        1414112111,
        2273134842,
        3281911079,
        4080962846,
        172450625,
        2569994100,
        980381355,
        4109958455,
        2819808352,
        2716589560,
        2568741196,
        3681446669,
        3329971472,
        1835478071,
        660984891,
        3704678404,
        4045999559,
        3422617507,
        3040415634,
        1762651403,
        1719377915,
        3470491036,
        2693910283,
        3642056355,
        3138596744,
        1364962596,
        2073328063,
        1983633131,
        926494387,
        3423689081,
        2150032023,
        4096667949,
        1749200295,
        3328846651,
        309677260,
        2016342300,
        1779581495,
        3079819751,
        111262694,
        1274766160,
        443224088,
        298511866,
        1025883608,
        3806446537,
        1145181785,
        168956806,
        3641502830,
        3584813610,
        1689216846,
        3666258015,
        3200248200,
        1692713982,
        2646376535,
        4042768518,
        1618508792,
        1610833997,
        3523052358,
        4130873264,
        2001055236,
        3610705100,
        2202168115,
        4028541809,
        2961195399,
        1006657119,
        2006996926,
        3186142756,
        1430667929,
        3210227297,
        1314452623,
        4074634658,
        4101304120,
        2273951170,
        1399257539,
        3367210612,
        3027628629,
        1190975929,
        2062231137,
        2333990788,
        2221543033,
        2438960610,
        1181637006,
        548689776,
        2362791313,
        3372408396,
        3104550113,
        3145860560,
        296247880,
        1970579870,
        3078560182,
        3769228297,
        1714227617,
        3291629107,
        3898220290,
        166772364,
        1251581989,
        493813264,
        448347421,
        195405023,
        2709975567,
        677966185,
        3703036547,
        1463355134,
        2715995803,
        1338867538,
        1343315457,
        2802222074,
        2684532164,
        233230375,
        2599980071,
        2000651841,
        3277868038,
        1638401717,
        4028070440,
        3237316320,
        6314154,
        819756386,
        300326615,
        590932579,
        1405279636,
        3267499572,
        3150704214,
        2428286686,
        3959192993,
        3461946742,
        1862657033,
        1266418056,
        963775037,
        2089974820,
        2263052895,
        1917689273,
        448879540,
        3550394620,
        3981727096,
        150775221,
        3627908307,
        1303187396,
        508620638,
        2975983352,
        2726630617,
        1817252668,
        1876281319,
        1457606340,
        908771278,
        3720792119,
        3617206836,
        2455994898,
        1729034894,
        1080033504,
        976866871,
        3556439503,
        2881648439,
        1522871579,
        1555064734,
        1336096578,
        3548522304,
        2579274686,
        3574697629,
        3205460757,
        3593280638,
        3338716283,
        3079412587,
        564236357,
        2993598910,
        1781952180,
        1464380207,
        3163844217,
        3332601554,
        1699332808,
        1393555694,
        1183702653,
        3581086237,
        1288719814,
        691649499,
        2847557200,
        2895455976,
        3193889540,
        2717570544,
        1781354906,
        1676643554,
        2592534050,
        3230253752,
        1126444790,
        2770207658,
        2633158820,
        2210423226,
        2615765581,
        2414155088,
        3127139286,
        673620729,
        2805611233,
        1269405062,
        4015350505,
        3341807571,
        4149409754,
        1057255273,
        2012875353,
        2162469141,
        2276492801,
        2601117357,
        993977747,
        3918593370,
        2654263191,
        753973209,
        36408145,
        2530585658,
        25011837,
        3520020182,
        2088578344,
        530523599,
        2918365339,
        1524020338,
        1518925132,
        3760827505,
        3759777254,
        1202760957,
        3985898139,
        3906192525,
        674977740,
        4174734889,
        2031300136,
        2019492241,
        3983892565,
        4153806404,
        3822280332,
        352677332,
        2297720250,
        60907813,
        90501309,
        3286998549,
        1016092578,
        2535922412,
        2839152426,
        457141659,
        509813237,
        4120667899,
        652014361,
        1966332200,
        2975202805,
        55981186,
        2327461051,
        676427537,
        3255491064,
        2882294119,
        3433927263,
        1307055953,
        942726286,
        933058658,
        2468411793,
        3933900994,
        4215176142,
        1361170020,
        2001714738,
        2830558078,
        3274259782,
        1222529897,
        1679025792,
        2729314320,
        3714953764,
        1770335741,
        151462246,
        3013232138,
        1682292957,
        1483529935,
        471910574,
        1539241949,
        458788160,
        3436315007,
        1807016891,
        3718408830,
        978976581,
        1043663428,
        3165965781,
        1927990952,
        4200891579,
        2372276910,
        3208408903,
        3533431907,
        1412390302,
        2931980059,
        4132332400,
        1947078029,
        3881505623,
        4168226417,
        2941484381,
        1077988104,
        1320477388,
        886195818,
        18198404,
        3786409e3,
        2509781533,
        112762804,
        3463356488,
        1866414978,
        891333506,
        18488651,
        661792760,
        1628790961,
        3885187036,
        3141171499,
        876946877,
        2693282273,
        1372485963,
        791857591,
        2686433993,
        3759982718,
        3167212022,
        3472953795,
        2716379847,
        445679433,
        3561995674,
        3504004811,
        3574258232,
        54117162,
        3331405415,
        2381918588,
        3769707343,
        4154350007,
        1140177722,
        4074052095,
        668550556,
        3214352940,
        367459370,
        261225585,
        2610173221,
        4209349473,
        3468074219,
        3265815641,
        314222801,
        3066103646,
        3808782860,
        282218597,
        3406013506,
        3773591054,
        379116347,
        1285071038,
        846784868,
        2669647154,
        3771962079,
        3550491691,
        2305946142,
        453669953,
        1268987020,
        3317592352,
        3279303384,
        3744833421,
        2610507566,
        3859509063,
        266596637,
        3847019092,
        517658769,
        3462560207,
        3443424879,
        370717030,
        4247526661,
        2224018117,
        4143653529,
        4112773975,
        2788324899,
        2477274417,
        1456262402,
        2901442914,
        1517677493,
        1846949527,
        2295493580,
        3734397586,
        2176403920,
        1280348187,
        1908823572,
        3871786941,
        846861322,
        1172426758,
        3287448474,
        3383383037,
        1655181056,
        3139813346,
        901632758,
        1897031941,
        2986607138,
        3066810236,
        3447102507,
        1393639104,
        373351379,
        950779232,
        625454576,
        3124240540,
        4148612726,
        2007998917,
        544563296,
        2244738638,
        2330496472,
        2058025392,
        1291430526,
        424198748,
        50039436,
        29584100,
        3605783033,
        2429876329,
        2791104160,
        1057563949,
        3255363231,
        3075367218,
        3463963227,
        1469046755,
        985887462
      ];
      var C_ORIG = [
        1332899944,
        1700884034,
        1701343084,
        1684370003,
        1668446532,
        1869963892
      ];
      function _encipher(lr, off, P, S) {
        var n, l = lr[off], r = lr[off + 1];
        l ^= P[0];
        n = S[l >>> 24];
        n += S[256 | l >> 16 & 255];
        n ^= S[512 | l >> 8 & 255];
        n += S[768 | l & 255];
        r ^= n ^ P[1];
        n = S[r >>> 24];
        n += S[256 | r >> 16 & 255];
        n ^= S[512 | r >> 8 & 255];
        n += S[768 | r & 255];
        l ^= n ^ P[2];
        n = S[l >>> 24];
        n += S[256 | l >> 16 & 255];
        n ^= S[512 | l >> 8 & 255];
        n += S[768 | l & 255];
        r ^= n ^ P[3];
        n = S[r >>> 24];
        n += S[256 | r >> 16 & 255];
        n ^= S[512 | r >> 8 & 255];
        n += S[768 | r & 255];
        l ^= n ^ P[4];
        n = S[l >>> 24];
        n += S[256 | l >> 16 & 255];
        n ^= S[512 | l >> 8 & 255];
        n += S[768 | l & 255];
        r ^= n ^ P[5];
        n = S[r >>> 24];
        n += S[256 | r >> 16 & 255];
        n ^= S[512 | r >> 8 & 255];
        n += S[768 | r & 255];
        l ^= n ^ P[6];
        n = S[l >>> 24];
        n += S[256 | l >> 16 & 255];
        n ^= S[512 | l >> 8 & 255];
        n += S[768 | l & 255];
        r ^= n ^ P[7];
        n = S[r >>> 24];
        n += S[256 | r >> 16 & 255];
        n ^= S[512 | r >> 8 & 255];
        n += S[768 | r & 255];
        l ^= n ^ P[8];
        n = S[l >>> 24];
        n += S[256 | l >> 16 & 255];
        n ^= S[512 | l >> 8 & 255];
        n += S[768 | l & 255];
        r ^= n ^ P[9];
        n = S[r >>> 24];
        n += S[256 | r >> 16 & 255];
        n ^= S[512 | r >> 8 & 255];
        n += S[768 | r & 255];
        l ^= n ^ P[10];
        n = S[l >>> 24];
        n += S[256 | l >> 16 & 255];
        n ^= S[512 | l >> 8 & 255];
        n += S[768 | l & 255];
        r ^= n ^ P[11];
        n = S[r >>> 24];
        n += S[256 | r >> 16 & 255];
        n ^= S[512 | r >> 8 & 255];
        n += S[768 | r & 255];
        l ^= n ^ P[12];
        n = S[l >>> 24];
        n += S[256 | l >> 16 & 255];
        n ^= S[512 | l >> 8 & 255];
        n += S[768 | l & 255];
        r ^= n ^ P[13];
        n = S[r >>> 24];
        n += S[256 | r >> 16 & 255];
        n ^= S[512 | r >> 8 & 255];
        n += S[768 | r & 255];
        l ^= n ^ P[14];
        n = S[l >>> 24];
        n += S[256 | l >> 16 & 255];
        n ^= S[512 | l >> 8 & 255];
        n += S[768 | l & 255];
        r ^= n ^ P[15];
        n = S[r >>> 24];
        n += S[256 | r >> 16 & 255];
        n ^= S[512 | r >> 8 & 255];
        n += S[768 | r & 255];
        l ^= n ^ P[16];
        lr[off] = r ^ P[BLOWFISH_NUM_ROUNDS + 1];
        lr[off + 1] = l;
        return lr;
      }
      __name(_encipher, "_encipher");
      function _streamtoword(data, offp) {
        for (var i = 0, word = 0; i < 4; ++i)
          word = word << 8 | data[offp] & 255, offp = (offp + 1) % data.length;
        return { key: word, offp };
      }
      __name(_streamtoword, "_streamtoword");
      function _key(key, P, S) {
        var offset = 0, lr = [0, 0], plen = P.length, slen = S.length, sw;
        for (var i = 0; i < plen; i++)
          sw = _streamtoword(key, offset), offset = sw.offp, P[i] = P[i] ^ sw.key;
        for (i = 0; i < plen; i += 2)
          lr = _encipher(lr, 0, P, S), P[i] = lr[0], P[i + 1] = lr[1];
        for (i = 0; i < slen; i += 2)
          lr = _encipher(lr, 0, P, S), S[i] = lr[0], S[i + 1] = lr[1];
      }
      __name(_key, "_key");
      function _ekskey(data, key, P, S) {
        var offp = 0, lr = [0, 0], plen = P.length, slen = S.length, sw;
        for (var i = 0; i < plen; i++)
          sw = _streamtoword(key, offp), offp = sw.offp, P[i] = P[i] ^ sw.key;
        offp = 0;
        for (i = 0; i < plen; i += 2)
          sw = _streamtoword(data, offp), offp = sw.offp, lr[0] ^= sw.key, sw = _streamtoword(data, offp), offp = sw.offp, lr[1] ^= sw.key, lr = _encipher(lr, 0, P, S), P[i] = lr[0], P[i + 1] = lr[1];
        for (i = 0; i < slen; i += 2)
          sw = _streamtoword(data, offp), offp = sw.offp, lr[0] ^= sw.key, sw = _streamtoword(data, offp), offp = sw.offp, lr[1] ^= sw.key, lr = _encipher(lr, 0, P, S), S[i] = lr[0], S[i + 1] = lr[1];
      }
      __name(_ekskey, "_ekskey");
      function _crypt(b, salt, rounds, callback, progressCallback) {
        var cdata = C_ORIG.slice(), clen = cdata.length, err;
        if (rounds < 4 || rounds > 31) {
          err = Error("Illegal number of rounds (4-31): " + rounds);
          if (callback) {
            nextTick(callback.bind(this, err));
            return;
          } else
            throw err;
        }
        if (salt.length !== BCRYPT_SALT_LEN) {
          err = Error("Illegal salt length: " + salt.length + " != " + BCRYPT_SALT_LEN);
          if (callback) {
            nextTick(callback.bind(this, err));
            return;
          } else
            throw err;
        }
        rounds = 1 << rounds >>> 0;
        var P, S, i = 0, j;
        if (Int32Array) {
          P = new Int32Array(P_ORIG);
          S = new Int32Array(S_ORIG);
        } else {
          P = P_ORIG.slice();
          S = S_ORIG.slice();
        }
        _ekskey(salt, b, P, S);
        function next() {
          if (progressCallback)
            progressCallback(i / rounds);
          if (i < rounds) {
            var start = Date.now();
            for (; i < rounds; ) {
              i = i + 1;
              _key(b, P, S);
              _key(salt, P, S);
              if (Date.now() - start > MAX_EXECUTION_TIME)
                break;
            }
          } else {
            for (i = 0; i < 64; i++)
              for (j = 0; j < clen >> 1; j++)
                _encipher(cdata, j << 1, P, S);
            var ret = [];
            for (i = 0; i < clen; i++)
              ret.push((cdata[i] >> 24 & 255) >>> 0), ret.push((cdata[i] >> 16 & 255) >>> 0), ret.push((cdata[i] >> 8 & 255) >>> 0), ret.push((cdata[i] & 255) >>> 0);
            if (callback) {
              callback(null, ret);
              return;
            } else
              return ret;
          }
          if (callback)
            nextTick(next);
        }
        __name(next, "next");
        if (typeof callback !== "undefined") {
          next();
        } else {
          var res;
          while (true)
            if (typeof (res = next()) !== "undefined")
              return res || [];
        }
      }
      __name(_crypt, "_crypt");
      function _hash(s, salt, callback, progressCallback) {
        var err;
        if (typeof s !== "string" || typeof salt !== "string") {
          err = Error("Invalid string / salt: Not a string");
          if (callback) {
            nextTick(callback.bind(this, err));
            return;
          } else
            throw err;
        }
        var minor, offset;
        if (salt.charAt(0) !== "$" || salt.charAt(1) !== "2") {
          err = Error("Invalid salt version: " + salt.substring(0, 2));
          if (callback) {
            nextTick(callback.bind(this, err));
            return;
          } else
            throw err;
        }
        if (salt.charAt(2) === "$")
          minor = String.fromCharCode(0), offset = 3;
        else {
          minor = salt.charAt(2);
          if (minor !== "a" && minor !== "b" && minor !== "y" || salt.charAt(3) !== "$") {
            err = Error("Invalid salt revision: " + salt.substring(2, 4));
            if (callback) {
              nextTick(callback.bind(this, err));
              return;
            } else
              throw err;
          }
          offset = 4;
        }
        if (salt.charAt(offset + 2) > "$") {
          err = Error("Missing salt rounds");
          if (callback) {
            nextTick(callback.bind(this, err));
            return;
          } else
            throw err;
        }
        var r1 = parseInt(salt.substring(offset, offset + 1), 10) * 10, r2 = parseInt(salt.substring(offset + 1, offset + 2), 10), rounds = r1 + r2, real_salt = salt.substring(offset + 3, offset + 25);
        s += minor >= "a" ? "\0" : "";
        var passwordb = stringToBytes(s), saltb = base64_decode(real_salt, BCRYPT_SALT_LEN);
        function finish(bytes) {
          var res = [];
          res.push("$2");
          if (minor >= "a")
            res.push(minor);
          res.push("$");
          if (rounds < 10)
            res.push("0");
          res.push(rounds.toString());
          res.push("$");
          res.push(base64_encode(saltb, saltb.length));
          res.push(base64_encode(bytes, C_ORIG.length * 4 - 1));
          return res.join("");
        }
        __name(finish, "finish");
        if (typeof callback == "undefined")
          return finish(_crypt(passwordb, saltb, rounds));
        else {
          _crypt(passwordb, saltb, rounds, function(err2, bytes) {
            if (err2)
              callback(err2, null);
            else
              callback(null, finish(bytes));
          }, progressCallback);
        }
      }
      __name(_hash, "_hash");
      bcrypt2.encodeBase64 = base64_encode;
      bcrypt2.decodeBase64 = base64_decode;
      return bcrypt2;
    });
  }
});

// src/auth.js
var import_bcryptjs = __toESM(require_bcrypt(), 1);

// node_modules/jose/dist/browser/runtime/webcrypto.js
var webcrypto_default = crypto;
var isCryptoKey = /* @__PURE__ */ __name((key) => key instanceof CryptoKey, "isCryptoKey");

// node_modules/jose/dist/browser/lib/buffer_utils.js
var encoder = new TextEncoder();
var decoder = new TextDecoder();
var MAX_INT32 = 2 ** 32;
function concat(...buffers) {
  const size = buffers.reduce((acc, { length }) => acc + length, 0);
  const buf = new Uint8Array(size);
  let i = 0;
  for (const buffer of buffers) {
    buf.set(buffer, i);
    i += buffer.length;
  }
  return buf;
}
__name(concat, "concat");

// node_modules/jose/dist/browser/runtime/base64url.js
var encodeBase64 = /* @__PURE__ */ __name((input) => {
  let unencoded = input;
  if (typeof unencoded === "string") {
    unencoded = encoder.encode(unencoded);
  }
  const CHUNK_SIZE = 32768;
  const arr = [];
  for (let i = 0; i < unencoded.length; i += CHUNK_SIZE) {
    arr.push(String.fromCharCode.apply(null, unencoded.subarray(i, i + CHUNK_SIZE)));
  }
  return btoa(arr.join(""));
}, "encodeBase64");
var encode = /* @__PURE__ */ __name((input) => {
  return encodeBase64(input).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}, "encode");
var decodeBase64 = /* @__PURE__ */ __name((encoded) => {
  const binary = atob(encoded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}, "decodeBase64");
var decode = /* @__PURE__ */ __name((input) => {
  let encoded = input;
  if (encoded instanceof Uint8Array) {
    encoded = decoder.decode(encoded);
  }
  encoded = encoded.replace(/-/g, "+").replace(/_/g, "/").replace(/\s/g, "");
  try {
    return decodeBase64(encoded);
  } catch {
    throw new TypeError("The input to be decoded is not correctly encoded.");
  }
}, "decode");

// node_modules/jose/dist/browser/util/errors.js
var JOSEError = class extends Error {
  static {
    __name(this, "JOSEError");
  }
  constructor(message2, options) {
    super(message2, options);
    this.code = "ERR_JOSE_GENERIC";
    this.name = this.constructor.name;
    Error.captureStackTrace?.(this, this.constructor);
  }
};
JOSEError.code = "ERR_JOSE_GENERIC";
var JWTClaimValidationFailed = class extends JOSEError {
  static {
    __name(this, "JWTClaimValidationFailed");
  }
  constructor(message2, payload, claim = "unspecified", reason = "unspecified") {
    super(message2, { cause: { claim, reason, payload } });
    this.code = "ERR_JWT_CLAIM_VALIDATION_FAILED";
    this.claim = claim;
    this.reason = reason;
    this.payload = payload;
  }
};
JWTClaimValidationFailed.code = "ERR_JWT_CLAIM_VALIDATION_FAILED";
var JWTExpired = class extends JOSEError {
  static {
    __name(this, "JWTExpired");
  }
  constructor(message2, payload, claim = "unspecified", reason = "unspecified") {
    super(message2, { cause: { claim, reason, payload } });
    this.code = "ERR_JWT_EXPIRED";
    this.claim = claim;
    this.reason = reason;
    this.payload = payload;
  }
};
JWTExpired.code = "ERR_JWT_EXPIRED";
var JOSEAlgNotAllowed = class extends JOSEError {
  static {
    __name(this, "JOSEAlgNotAllowed");
  }
  constructor() {
    super(...arguments);
    this.code = "ERR_JOSE_ALG_NOT_ALLOWED";
  }
};
JOSEAlgNotAllowed.code = "ERR_JOSE_ALG_NOT_ALLOWED";
var JOSENotSupported = class extends JOSEError {
  static {
    __name(this, "JOSENotSupported");
  }
  constructor() {
    super(...arguments);
    this.code = "ERR_JOSE_NOT_SUPPORTED";
  }
};
JOSENotSupported.code = "ERR_JOSE_NOT_SUPPORTED";
var JWEDecryptionFailed = class extends JOSEError {
  static {
    __name(this, "JWEDecryptionFailed");
  }
  constructor(message2 = "decryption operation failed", options) {
    super(message2, options);
    this.code = "ERR_JWE_DECRYPTION_FAILED";
  }
};
JWEDecryptionFailed.code = "ERR_JWE_DECRYPTION_FAILED";
var JWEInvalid = class extends JOSEError {
  static {
    __name(this, "JWEInvalid");
  }
  constructor() {
    super(...arguments);
    this.code = "ERR_JWE_INVALID";
  }
};
JWEInvalid.code = "ERR_JWE_INVALID";
var JWSInvalid = class extends JOSEError {
  static {
    __name(this, "JWSInvalid");
  }
  constructor() {
    super(...arguments);
    this.code = "ERR_JWS_INVALID";
  }
};
JWSInvalid.code = "ERR_JWS_INVALID";
var JWTInvalid = class extends JOSEError {
  static {
    __name(this, "JWTInvalid");
  }
  constructor() {
    super(...arguments);
    this.code = "ERR_JWT_INVALID";
  }
};
JWTInvalid.code = "ERR_JWT_INVALID";
var JWKInvalid = class extends JOSEError {
  static {
    __name(this, "JWKInvalid");
  }
  constructor() {
    super(...arguments);
    this.code = "ERR_JWK_INVALID";
  }
};
JWKInvalid.code = "ERR_JWK_INVALID";
var JWKSInvalid = class extends JOSEError {
  static {
    __name(this, "JWKSInvalid");
  }
  constructor() {
    super(...arguments);
    this.code = "ERR_JWKS_INVALID";
  }
};
JWKSInvalid.code = "ERR_JWKS_INVALID";
var JWKSNoMatchingKey = class extends JOSEError {
  static {
    __name(this, "JWKSNoMatchingKey");
  }
  constructor(message2 = "no applicable key found in the JSON Web Key Set", options) {
    super(message2, options);
    this.code = "ERR_JWKS_NO_MATCHING_KEY";
  }
};
JWKSNoMatchingKey.code = "ERR_JWKS_NO_MATCHING_KEY";
var JWKSMultipleMatchingKeys = class extends JOSEError {
  static {
    __name(this, "JWKSMultipleMatchingKeys");
  }
  constructor(message2 = "multiple matching keys found in the JSON Web Key Set", options) {
    super(message2, options);
    this.code = "ERR_JWKS_MULTIPLE_MATCHING_KEYS";
  }
};
JWKSMultipleMatchingKeys.code = "ERR_JWKS_MULTIPLE_MATCHING_KEYS";
var JWKSTimeout = class extends JOSEError {
  static {
    __name(this, "JWKSTimeout");
  }
  constructor(message2 = "request timed out", options) {
    super(message2, options);
    this.code = "ERR_JWKS_TIMEOUT";
  }
};
JWKSTimeout.code = "ERR_JWKS_TIMEOUT";
var JWSSignatureVerificationFailed = class extends JOSEError {
  static {
    __name(this, "JWSSignatureVerificationFailed");
  }
  constructor(message2 = "signature verification failed", options) {
    super(message2, options);
    this.code = "ERR_JWS_SIGNATURE_VERIFICATION_FAILED";
  }
};
JWSSignatureVerificationFailed.code = "ERR_JWS_SIGNATURE_VERIFICATION_FAILED";

// node_modules/jose/dist/browser/lib/crypto_key.js
function unusable(name, prop = "algorithm.name") {
  return new TypeError(`CryptoKey does not support this operation, its ${prop} must be ${name}`);
}
__name(unusable, "unusable");
function isAlgorithm(algorithm, name) {
  return algorithm.name === name;
}
__name(isAlgorithm, "isAlgorithm");
function getHashLength(hash) {
  return parseInt(hash.name.slice(4), 10);
}
__name(getHashLength, "getHashLength");
function getNamedCurve(alg) {
  switch (alg) {
    case "ES256":
      return "P-256";
    case "ES384":
      return "P-384";
    case "ES512":
      return "P-521";
    default:
      throw new Error("unreachable");
  }
}
__name(getNamedCurve, "getNamedCurve");
function checkUsage(key, usages) {
  if (usages.length && !usages.some((expected) => key.usages.includes(expected))) {
    let msg = "CryptoKey does not support this operation, its usages must include ";
    if (usages.length > 2) {
      const last = usages.pop();
      msg += `one of ${usages.join(", ")}, or ${last}.`;
    } else if (usages.length === 2) {
      msg += `one of ${usages[0]} or ${usages[1]}.`;
    } else {
      msg += `${usages[0]}.`;
    }
    throw new TypeError(msg);
  }
}
__name(checkUsage, "checkUsage");
function checkSigCryptoKey(key, alg, ...usages) {
  switch (alg) {
    case "HS256":
    case "HS384":
    case "HS512": {
      if (!isAlgorithm(key.algorithm, "HMAC"))
        throw unusable("HMAC");
      const expected = parseInt(alg.slice(2), 10);
      const actual = getHashLength(key.algorithm.hash);
      if (actual !== expected)
        throw unusable(`SHA-${expected}`, "algorithm.hash");
      break;
    }
    case "RS256":
    case "RS384":
    case "RS512": {
      if (!isAlgorithm(key.algorithm, "RSASSA-PKCS1-v1_5"))
        throw unusable("RSASSA-PKCS1-v1_5");
      const expected = parseInt(alg.slice(2), 10);
      const actual = getHashLength(key.algorithm.hash);
      if (actual !== expected)
        throw unusable(`SHA-${expected}`, "algorithm.hash");
      break;
    }
    case "PS256":
    case "PS384":
    case "PS512": {
      if (!isAlgorithm(key.algorithm, "RSA-PSS"))
        throw unusable("RSA-PSS");
      const expected = parseInt(alg.slice(2), 10);
      const actual = getHashLength(key.algorithm.hash);
      if (actual !== expected)
        throw unusable(`SHA-${expected}`, "algorithm.hash");
      break;
    }
    case "EdDSA": {
      if (key.algorithm.name !== "Ed25519" && key.algorithm.name !== "Ed448") {
        throw unusable("Ed25519 or Ed448");
      }
      break;
    }
    case "Ed25519": {
      if (!isAlgorithm(key.algorithm, "Ed25519"))
        throw unusable("Ed25519");
      break;
    }
    case "ES256":
    case "ES384":
    case "ES512": {
      if (!isAlgorithm(key.algorithm, "ECDSA"))
        throw unusable("ECDSA");
      const expected = getNamedCurve(alg);
      const actual = key.algorithm.namedCurve;
      if (actual !== expected)
        throw unusable(expected, "algorithm.namedCurve");
      break;
    }
    default:
      throw new TypeError("CryptoKey does not support this operation");
  }
  checkUsage(key, usages);
}
__name(checkSigCryptoKey, "checkSigCryptoKey");

// node_modules/jose/dist/browser/lib/invalid_key_input.js
function message(msg, actual, ...types2) {
  types2 = types2.filter(Boolean);
  if (types2.length > 2) {
    const last = types2.pop();
    msg += `one of type ${types2.join(", ")}, or ${last}.`;
  } else if (types2.length === 2) {
    msg += `one of type ${types2[0]} or ${types2[1]}.`;
  } else {
    msg += `of type ${types2[0]}.`;
  }
  if (actual == null) {
    msg += ` Received ${actual}`;
  } else if (typeof actual === "function" && actual.name) {
    msg += ` Received function ${actual.name}`;
  } else if (typeof actual === "object" && actual != null) {
    if (actual.constructor?.name) {
      msg += ` Received an instance of ${actual.constructor.name}`;
    }
  }
  return msg;
}
__name(message, "message");
var invalid_key_input_default = /* @__PURE__ */ __name((actual, ...types2) => {
  return message("Key must be ", actual, ...types2);
}, "default");
function withAlg(alg, actual, ...types2) {
  return message(`Key for the ${alg} algorithm must be `, actual, ...types2);
}
__name(withAlg, "withAlg");

// node_modules/jose/dist/browser/runtime/is_key_like.js
var is_key_like_default = /* @__PURE__ */ __name((key) => {
  if (isCryptoKey(key)) {
    return true;
  }
  return key?.[Symbol.toStringTag] === "KeyObject";
}, "default");
var types = ["CryptoKey"];

// node_modules/jose/dist/browser/lib/is_disjoint.js
var isDisjoint = /* @__PURE__ */ __name((...headers) => {
  const sources = headers.filter(Boolean);
  if (sources.length === 0 || sources.length === 1) {
    return true;
  }
  let acc;
  for (const header of sources) {
    const parameters = Object.keys(header);
    if (!acc || acc.size === 0) {
      acc = new Set(parameters);
      continue;
    }
    for (const parameter of parameters) {
      if (acc.has(parameter)) {
        return false;
      }
      acc.add(parameter);
    }
  }
  return true;
}, "isDisjoint");
var is_disjoint_default = isDisjoint;

// node_modules/jose/dist/browser/lib/is_object.js
function isObjectLike(value) {
  return typeof value === "object" && value !== null;
}
__name(isObjectLike, "isObjectLike");
function isObject(input) {
  if (!isObjectLike(input) || Object.prototype.toString.call(input) !== "[object Object]") {
    return false;
  }
  if (Object.getPrototypeOf(input) === null) {
    return true;
  }
  let proto = input;
  while (Object.getPrototypeOf(proto) !== null) {
    proto = Object.getPrototypeOf(proto);
  }
  return Object.getPrototypeOf(input) === proto;
}
__name(isObject, "isObject");

// node_modules/jose/dist/browser/runtime/check_key_length.js
var check_key_length_default = /* @__PURE__ */ __name((alg, key) => {
  if (alg.startsWith("RS") || alg.startsWith("PS")) {
    const { modulusLength } = key.algorithm;
    if (typeof modulusLength !== "number" || modulusLength < 2048) {
      throw new TypeError(`${alg} requires key modulusLength to be 2048 bits or larger`);
    }
  }
}, "default");

// node_modules/jose/dist/browser/lib/is_jwk.js
function isJWK(key) {
  return isObject(key) && typeof key.kty === "string";
}
__name(isJWK, "isJWK");
function isPrivateJWK(key) {
  return key.kty !== "oct" && typeof key.d === "string";
}
__name(isPrivateJWK, "isPrivateJWK");
function isPublicJWK(key) {
  return key.kty !== "oct" && typeof key.d === "undefined";
}
__name(isPublicJWK, "isPublicJWK");
function isSecretJWK(key) {
  return isJWK(key) && key.kty === "oct" && typeof key.k === "string";
}
__name(isSecretJWK, "isSecretJWK");

// node_modules/jose/dist/browser/runtime/jwk_to_key.js
function subtleMapping(jwk) {
  let algorithm;
  let keyUsages;
  switch (jwk.kty) {
    case "RSA": {
      switch (jwk.alg) {
        case "PS256":
        case "PS384":
        case "PS512":
          algorithm = { name: "RSA-PSS", hash: `SHA-${jwk.alg.slice(-3)}` };
          keyUsages = jwk.d ? ["sign"] : ["verify"];
          break;
        case "RS256":
        case "RS384":
        case "RS512":
          algorithm = { name: "RSASSA-PKCS1-v1_5", hash: `SHA-${jwk.alg.slice(-3)}` };
          keyUsages = jwk.d ? ["sign"] : ["verify"];
          break;
        case "RSA-OAEP":
        case "RSA-OAEP-256":
        case "RSA-OAEP-384":
        case "RSA-OAEP-512":
          algorithm = {
            name: "RSA-OAEP",
            hash: `SHA-${parseInt(jwk.alg.slice(-3), 10) || 1}`
          };
          keyUsages = jwk.d ? ["decrypt", "unwrapKey"] : ["encrypt", "wrapKey"];
          break;
        default:
          throw new JOSENotSupported('Invalid or unsupported JWK "alg" (Algorithm) Parameter value');
      }
      break;
    }
    case "EC": {
      switch (jwk.alg) {
        case "ES256":
          algorithm = { name: "ECDSA", namedCurve: "P-256" };
          keyUsages = jwk.d ? ["sign"] : ["verify"];
          break;
        case "ES384":
          algorithm = { name: "ECDSA", namedCurve: "P-384" };
          keyUsages = jwk.d ? ["sign"] : ["verify"];
          break;
        case "ES512":
          algorithm = { name: "ECDSA", namedCurve: "P-521" };
          keyUsages = jwk.d ? ["sign"] : ["verify"];
          break;
        case "ECDH-ES":
        case "ECDH-ES+A128KW":
        case "ECDH-ES+A192KW":
        case "ECDH-ES+A256KW":
          algorithm = { name: "ECDH", namedCurve: jwk.crv };
          keyUsages = jwk.d ? ["deriveBits"] : [];
          break;
        default:
          throw new JOSENotSupported('Invalid or unsupported JWK "alg" (Algorithm) Parameter value');
      }
      break;
    }
    case "OKP": {
      switch (jwk.alg) {
        case "Ed25519":
          algorithm = { name: "Ed25519" };
          keyUsages = jwk.d ? ["sign"] : ["verify"];
          break;
        case "EdDSA":
          algorithm = { name: jwk.crv };
          keyUsages = jwk.d ? ["sign"] : ["verify"];
          break;
        case "ECDH-ES":
        case "ECDH-ES+A128KW":
        case "ECDH-ES+A192KW":
        case "ECDH-ES+A256KW":
          algorithm = { name: jwk.crv };
          keyUsages = jwk.d ? ["deriveBits"] : [];
          break;
        default:
          throw new JOSENotSupported('Invalid or unsupported JWK "alg" (Algorithm) Parameter value');
      }
      break;
    }
    default:
      throw new JOSENotSupported('Invalid or unsupported JWK "kty" (Key Type) Parameter value');
  }
  return { algorithm, keyUsages };
}
__name(subtleMapping, "subtleMapping");
var parse = /* @__PURE__ */ __name(async (jwk) => {
  if (!jwk.alg) {
    throw new TypeError('"alg" argument is required when "jwk.alg" is not present');
  }
  const { algorithm, keyUsages } = subtleMapping(jwk);
  const rest = [
    algorithm,
    jwk.ext ?? false,
    jwk.key_ops ?? keyUsages
  ];
  const keyData = { ...jwk };
  delete keyData.alg;
  delete keyData.use;
  return webcrypto_default.subtle.importKey("jwk", keyData, ...rest);
}, "parse");
var jwk_to_key_default = parse;

// node_modules/jose/dist/browser/runtime/normalize_key.js
var exportKeyValue = /* @__PURE__ */ __name((k) => decode(k), "exportKeyValue");
var privCache;
var pubCache;
var isKeyObject = /* @__PURE__ */ __name((key) => {
  return key?.[Symbol.toStringTag] === "KeyObject";
}, "isKeyObject");
var importAndCache = /* @__PURE__ */ __name(async (cache, key, jwk, alg, freeze = false) => {
  let cached = cache.get(key);
  if (cached?.[alg]) {
    return cached[alg];
  }
  const cryptoKey = await jwk_to_key_default({ ...jwk, alg });
  if (freeze)
    Object.freeze(key);
  if (!cached) {
    cache.set(key, { [alg]: cryptoKey });
  } else {
    cached[alg] = cryptoKey;
  }
  return cryptoKey;
}, "importAndCache");
var normalizePublicKey = /* @__PURE__ */ __name((key, alg) => {
  if (isKeyObject(key)) {
    let jwk = key.export({ format: "jwk" });
    delete jwk.d;
    delete jwk.dp;
    delete jwk.dq;
    delete jwk.p;
    delete jwk.q;
    delete jwk.qi;
    if (jwk.k) {
      return exportKeyValue(jwk.k);
    }
    pubCache || (pubCache = /* @__PURE__ */ new WeakMap());
    return importAndCache(pubCache, key, jwk, alg);
  }
  if (isJWK(key)) {
    if (key.k)
      return decode(key.k);
    pubCache || (pubCache = /* @__PURE__ */ new WeakMap());
    const cryptoKey = importAndCache(pubCache, key, key, alg, true);
    return cryptoKey;
  }
  return key;
}, "normalizePublicKey");
var normalizePrivateKey = /* @__PURE__ */ __name((key, alg) => {
  if (isKeyObject(key)) {
    let jwk = key.export({ format: "jwk" });
    if (jwk.k) {
      return exportKeyValue(jwk.k);
    }
    privCache || (privCache = /* @__PURE__ */ new WeakMap());
    return importAndCache(privCache, key, jwk, alg);
  }
  if (isJWK(key)) {
    if (key.k)
      return decode(key.k);
    privCache || (privCache = /* @__PURE__ */ new WeakMap());
    const cryptoKey = importAndCache(privCache, key, key, alg, true);
    return cryptoKey;
  }
  return key;
}, "normalizePrivateKey");
var normalize_key_default = { normalizePublicKey, normalizePrivateKey };

// node_modules/jose/dist/browser/key/import.js
async function importJWK(jwk, alg) {
  if (!isObject(jwk)) {
    throw new TypeError("JWK must be an object");
  }
  alg || (alg = jwk.alg);
  switch (jwk.kty) {
    case "oct":
      if (typeof jwk.k !== "string" || !jwk.k) {
        throw new TypeError('missing "k" (Key Value) Parameter value');
      }
      return decode(jwk.k);
    case "RSA":
      if ("oth" in jwk && jwk.oth !== void 0) {
        throw new JOSENotSupported('RSA JWK "oth" (Other Primes Info) Parameter value is not supported');
      }
    case "EC":
    case "OKP":
      return jwk_to_key_default({ ...jwk, alg });
    default:
      throw new JOSENotSupported('Unsupported "kty" (Key Type) Parameter value');
  }
}
__name(importJWK, "importJWK");

// node_modules/jose/dist/browser/lib/check_key_type.js
var tag = /* @__PURE__ */ __name((key) => key?.[Symbol.toStringTag], "tag");
var jwkMatchesOp = /* @__PURE__ */ __name((alg, key, usage) => {
  if (key.use !== void 0 && key.use !== "sig") {
    throw new TypeError("Invalid key for this operation, when present its use must be sig");
  }
  if (key.key_ops !== void 0 && key.key_ops.includes?.(usage) !== true) {
    throw new TypeError(`Invalid key for this operation, when present its key_ops must include ${usage}`);
  }
  if (key.alg !== void 0 && key.alg !== alg) {
    throw new TypeError(`Invalid key for this operation, when present its alg must be ${alg}`);
  }
  return true;
}, "jwkMatchesOp");
var symmetricTypeCheck = /* @__PURE__ */ __name((alg, key, usage, allowJwk) => {
  if (key instanceof Uint8Array)
    return;
  if (allowJwk && isJWK(key)) {
    if (isSecretJWK(key) && jwkMatchesOp(alg, key, usage))
      return;
    throw new TypeError(`JSON Web Key for symmetric algorithms must have JWK "kty" (Key Type) equal to "oct" and the JWK "k" (Key Value) present`);
  }
  if (!is_key_like_default(key)) {
    throw new TypeError(withAlg(alg, key, ...types, "Uint8Array", allowJwk ? "JSON Web Key" : null));
  }
  if (key.type !== "secret") {
    throw new TypeError(`${tag(key)} instances for symmetric algorithms must be of type "secret"`);
  }
}, "symmetricTypeCheck");
var asymmetricTypeCheck = /* @__PURE__ */ __name((alg, key, usage, allowJwk) => {
  if (allowJwk && isJWK(key)) {
    switch (usage) {
      case "sign":
        if (isPrivateJWK(key) && jwkMatchesOp(alg, key, usage))
          return;
        throw new TypeError(`JSON Web Key for this operation be a private JWK`);
      case "verify":
        if (isPublicJWK(key) && jwkMatchesOp(alg, key, usage))
          return;
        throw new TypeError(`JSON Web Key for this operation be a public JWK`);
    }
  }
  if (!is_key_like_default(key)) {
    throw new TypeError(withAlg(alg, key, ...types, allowJwk ? "JSON Web Key" : null));
  }
  if (key.type === "secret") {
    throw new TypeError(`${tag(key)} instances for asymmetric algorithms must not be of type "secret"`);
  }
  if (usage === "sign" && key.type === "public") {
    throw new TypeError(`${tag(key)} instances for asymmetric algorithm signing must be of type "private"`);
  }
  if (usage === "decrypt" && key.type === "public") {
    throw new TypeError(`${tag(key)} instances for asymmetric algorithm decryption must be of type "private"`);
  }
  if (key.algorithm && usage === "verify" && key.type === "private") {
    throw new TypeError(`${tag(key)} instances for asymmetric algorithm verifying must be of type "public"`);
  }
  if (key.algorithm && usage === "encrypt" && key.type === "private") {
    throw new TypeError(`${tag(key)} instances for asymmetric algorithm encryption must be of type "public"`);
  }
}, "asymmetricTypeCheck");
function checkKeyType(allowJwk, alg, key, usage) {
  const symmetric = alg.startsWith("HS") || alg === "dir" || alg.startsWith("PBES2") || /^A\d{3}(?:GCM)?KW$/.test(alg);
  if (symmetric) {
    symmetricTypeCheck(alg, key, usage, allowJwk);
  } else {
    asymmetricTypeCheck(alg, key, usage, allowJwk);
  }
}
__name(checkKeyType, "checkKeyType");
var check_key_type_default = checkKeyType.bind(void 0, false);
var checkKeyTypeWithJwk = checkKeyType.bind(void 0, true);

// node_modules/jose/dist/browser/lib/validate_crit.js
function validateCrit(Err, recognizedDefault, recognizedOption, protectedHeader, joseHeader) {
  if (joseHeader.crit !== void 0 && protectedHeader?.crit === void 0) {
    throw new Err('"crit" (Critical) Header Parameter MUST be integrity protected');
  }
  if (!protectedHeader || protectedHeader.crit === void 0) {
    return /* @__PURE__ */ new Set();
  }
  if (!Array.isArray(protectedHeader.crit) || protectedHeader.crit.length === 0 || protectedHeader.crit.some((input) => typeof input !== "string" || input.length === 0)) {
    throw new Err('"crit" (Critical) Header Parameter MUST be an array of non-empty strings when present');
  }
  let recognized;
  if (recognizedOption !== void 0) {
    recognized = new Map([...Object.entries(recognizedOption), ...recognizedDefault.entries()]);
  } else {
    recognized = recognizedDefault;
  }
  for (const parameter of protectedHeader.crit) {
    if (!recognized.has(parameter)) {
      throw new JOSENotSupported(`Extension Header Parameter "${parameter}" is not recognized`);
    }
    if (joseHeader[parameter] === void 0) {
      throw new Err(`Extension Header Parameter "${parameter}" is missing`);
    }
    if (recognized.get(parameter) && protectedHeader[parameter] === void 0) {
      throw new Err(`Extension Header Parameter "${parameter}" MUST be integrity protected`);
    }
  }
  return new Set(protectedHeader.crit);
}
__name(validateCrit, "validateCrit");
var validate_crit_default = validateCrit;

// node_modules/jose/dist/browser/lib/validate_algorithms.js
var validateAlgorithms = /* @__PURE__ */ __name((option, algorithms) => {
  if (algorithms !== void 0 && (!Array.isArray(algorithms) || algorithms.some((s) => typeof s !== "string"))) {
    throw new TypeError(`"${option}" option must be an array of strings`);
  }
  if (!algorithms) {
    return void 0;
  }
  return new Set(algorithms);
}, "validateAlgorithms");
var validate_algorithms_default = validateAlgorithms;

// node_modules/jose/dist/browser/runtime/subtle_dsa.js
function subtleDsa(alg, algorithm) {
  const hash = `SHA-${alg.slice(-3)}`;
  switch (alg) {
    case "HS256":
    case "HS384":
    case "HS512":
      return { hash, name: "HMAC" };
    case "PS256":
    case "PS384":
    case "PS512":
      return { hash, name: "RSA-PSS", saltLength: alg.slice(-3) >> 3 };
    case "RS256":
    case "RS384":
    case "RS512":
      return { hash, name: "RSASSA-PKCS1-v1_5" };
    case "ES256":
    case "ES384":
    case "ES512":
      return { hash, name: "ECDSA", namedCurve: algorithm.namedCurve };
    case "Ed25519":
      return { name: "Ed25519" };
    case "EdDSA":
      return { name: algorithm.name };
    default:
      throw new JOSENotSupported(`alg ${alg} is not supported either by JOSE or your javascript runtime`);
  }
}
__name(subtleDsa, "subtleDsa");

// node_modules/jose/dist/browser/runtime/get_sign_verify_key.js
async function getCryptoKey(alg, key, usage) {
  if (usage === "sign") {
    key = await normalize_key_default.normalizePrivateKey(key, alg);
  }
  if (usage === "verify") {
    key = await normalize_key_default.normalizePublicKey(key, alg);
  }
  if (isCryptoKey(key)) {
    checkSigCryptoKey(key, alg, usage);
    return key;
  }
  if (key instanceof Uint8Array) {
    if (!alg.startsWith("HS")) {
      throw new TypeError(invalid_key_input_default(key, ...types));
    }
    return webcrypto_default.subtle.importKey("raw", key, { hash: `SHA-${alg.slice(-3)}`, name: "HMAC" }, false, [usage]);
  }
  throw new TypeError(invalid_key_input_default(key, ...types, "Uint8Array", "JSON Web Key"));
}
__name(getCryptoKey, "getCryptoKey");

// node_modules/jose/dist/browser/runtime/verify.js
var verify = /* @__PURE__ */ __name(async (alg, key, signature, data) => {
  const cryptoKey = await getCryptoKey(alg, key, "verify");
  check_key_length_default(alg, cryptoKey);
  const algorithm = subtleDsa(alg, cryptoKey.algorithm);
  try {
    return await webcrypto_default.subtle.verify(algorithm, cryptoKey, signature, data);
  } catch {
    return false;
  }
}, "verify");
var verify_default = verify;

// node_modules/jose/dist/browser/jws/flattened/verify.js
async function flattenedVerify(jws, key, options) {
  if (!isObject(jws)) {
    throw new JWSInvalid("Flattened JWS must be an object");
  }
  if (jws.protected === void 0 && jws.header === void 0) {
    throw new JWSInvalid('Flattened JWS must have either of the "protected" or "header" members');
  }
  if (jws.protected !== void 0 && typeof jws.protected !== "string") {
    throw new JWSInvalid("JWS Protected Header incorrect type");
  }
  if (jws.payload === void 0) {
    throw new JWSInvalid("JWS Payload missing");
  }
  if (typeof jws.signature !== "string") {
    throw new JWSInvalid("JWS Signature missing or incorrect type");
  }
  if (jws.header !== void 0 && !isObject(jws.header)) {
    throw new JWSInvalid("JWS Unprotected Header incorrect type");
  }
  let parsedProt = {};
  if (jws.protected) {
    try {
      const protectedHeader = decode(jws.protected);
      parsedProt = JSON.parse(decoder.decode(protectedHeader));
    } catch {
      throw new JWSInvalid("JWS Protected Header is invalid");
    }
  }
  if (!is_disjoint_default(parsedProt, jws.header)) {
    throw new JWSInvalid("JWS Protected and JWS Unprotected Header Parameter names must be disjoint");
  }
  const joseHeader = {
    ...parsedProt,
    ...jws.header
  };
  const extensions = validate_crit_default(JWSInvalid, /* @__PURE__ */ new Map([["b64", true]]), options?.crit, parsedProt, joseHeader);
  let b64 = true;
  if (extensions.has("b64")) {
    b64 = parsedProt.b64;
    if (typeof b64 !== "boolean") {
      throw new JWSInvalid('The "b64" (base64url-encode payload) Header Parameter must be a boolean');
    }
  }
  const { alg } = joseHeader;
  if (typeof alg !== "string" || !alg) {
    throw new JWSInvalid('JWS "alg" (Algorithm) Header Parameter missing or invalid');
  }
  const algorithms = options && validate_algorithms_default("algorithms", options.algorithms);
  if (algorithms && !algorithms.has(alg)) {
    throw new JOSEAlgNotAllowed('"alg" (Algorithm) Header Parameter value not allowed');
  }
  if (b64) {
    if (typeof jws.payload !== "string") {
      throw new JWSInvalid("JWS Payload must be a string");
    }
  } else if (typeof jws.payload !== "string" && !(jws.payload instanceof Uint8Array)) {
    throw new JWSInvalid("JWS Payload must be a string or an Uint8Array instance");
  }
  let resolvedKey = false;
  if (typeof key === "function") {
    key = await key(parsedProt, jws);
    resolvedKey = true;
    checkKeyTypeWithJwk(alg, key, "verify");
    if (isJWK(key)) {
      key = await importJWK(key, alg);
    }
  } else {
    checkKeyTypeWithJwk(alg, key, "verify");
  }
  const data = concat(encoder.encode(jws.protected ?? ""), encoder.encode("."), typeof jws.payload === "string" ? encoder.encode(jws.payload) : jws.payload);
  let signature;
  try {
    signature = decode(jws.signature);
  } catch {
    throw new JWSInvalid("Failed to base64url decode the signature");
  }
  const verified = await verify_default(alg, key, signature, data);
  if (!verified) {
    throw new JWSSignatureVerificationFailed();
  }
  let payload;
  if (b64) {
    try {
      payload = decode(jws.payload);
    } catch {
      throw new JWSInvalid("Failed to base64url decode the payload");
    }
  } else if (typeof jws.payload === "string") {
    payload = encoder.encode(jws.payload);
  } else {
    payload = jws.payload;
  }
  const result = { payload };
  if (jws.protected !== void 0) {
    result.protectedHeader = parsedProt;
  }
  if (jws.header !== void 0) {
    result.unprotectedHeader = jws.header;
  }
  if (resolvedKey) {
    return { ...result, key };
  }
  return result;
}
__name(flattenedVerify, "flattenedVerify");

// node_modules/jose/dist/browser/jws/compact/verify.js
async function compactVerify(jws, key, options) {
  if (jws instanceof Uint8Array) {
    jws = decoder.decode(jws);
  }
  if (typeof jws !== "string") {
    throw new JWSInvalid("Compact JWS must be a string or Uint8Array");
  }
  const { 0: protectedHeader, 1: payload, 2: signature, length } = jws.split(".");
  if (length !== 3) {
    throw new JWSInvalid("Invalid Compact JWS");
  }
  const verified = await flattenedVerify({ payload, protected: protectedHeader, signature }, key, options);
  const result = { payload: verified.payload, protectedHeader: verified.protectedHeader };
  if (typeof key === "function") {
    return { ...result, key: verified.key };
  }
  return result;
}
__name(compactVerify, "compactVerify");

// node_modules/jose/dist/browser/lib/epoch.js
var epoch_default = /* @__PURE__ */ __name((date) => Math.floor(date.getTime() / 1e3), "default");

// node_modules/jose/dist/browser/lib/secs.js
var minute = 60;
var hour = minute * 60;
var day = hour * 24;
var week = day * 7;
var year = day * 365.25;
var REGEX = /^(\+|\-)? ?(\d+|\d+\.\d+) ?(seconds?|secs?|s|minutes?|mins?|m|hours?|hrs?|h|days?|d|weeks?|w|years?|yrs?|y)(?: (ago|from now))?$/i;
var secs_default = /* @__PURE__ */ __name((str) => {
  const matched = REGEX.exec(str);
  if (!matched || matched[4] && matched[1]) {
    throw new TypeError("Invalid time period format");
  }
  const value = parseFloat(matched[2]);
  const unit = matched[3].toLowerCase();
  let numericDate;
  switch (unit) {
    case "sec":
    case "secs":
    case "second":
    case "seconds":
    case "s":
      numericDate = Math.round(value);
      break;
    case "minute":
    case "minutes":
    case "min":
    case "mins":
    case "m":
      numericDate = Math.round(value * minute);
      break;
    case "hour":
    case "hours":
    case "hr":
    case "hrs":
    case "h":
      numericDate = Math.round(value * hour);
      break;
    case "day":
    case "days":
    case "d":
      numericDate = Math.round(value * day);
      break;
    case "week":
    case "weeks":
    case "w":
      numericDate = Math.round(value * week);
      break;
    default:
      numericDate = Math.round(value * year);
      break;
  }
  if (matched[1] === "-" || matched[4] === "ago") {
    return -numericDate;
  }
  return numericDate;
}, "default");

// node_modules/jose/dist/browser/lib/jwt_claims_set.js
var normalizeTyp = /* @__PURE__ */ __name((value) => value.toLowerCase().replace(/^application\//, ""), "normalizeTyp");
var checkAudiencePresence = /* @__PURE__ */ __name((audPayload, audOption) => {
  if (typeof audPayload === "string") {
    return audOption.includes(audPayload);
  }
  if (Array.isArray(audPayload)) {
    return audOption.some(Set.prototype.has.bind(new Set(audPayload)));
  }
  return false;
}, "checkAudiencePresence");
var jwt_claims_set_default = /* @__PURE__ */ __name((protectedHeader, encodedPayload, options = {}) => {
  let payload;
  try {
    payload = JSON.parse(decoder.decode(encodedPayload));
  } catch {
  }
  if (!isObject(payload)) {
    throw new JWTInvalid("JWT Claims Set must be a top-level JSON object");
  }
  const { typ } = options;
  if (typ && (typeof protectedHeader.typ !== "string" || normalizeTyp(protectedHeader.typ) !== normalizeTyp(typ))) {
    throw new JWTClaimValidationFailed('unexpected "typ" JWT header value', payload, "typ", "check_failed");
  }
  const { requiredClaims = [], issuer, subject, audience, maxTokenAge } = options;
  const presenceCheck = [...requiredClaims];
  if (maxTokenAge !== void 0)
    presenceCheck.push("iat");
  if (audience !== void 0)
    presenceCheck.push("aud");
  if (subject !== void 0)
    presenceCheck.push("sub");
  if (issuer !== void 0)
    presenceCheck.push("iss");
  for (const claim of new Set(presenceCheck.reverse())) {
    if (!(claim in payload)) {
      throw new JWTClaimValidationFailed(`missing required "${claim}" claim`, payload, claim, "missing");
    }
  }
  if (issuer && !(Array.isArray(issuer) ? issuer : [issuer]).includes(payload.iss)) {
    throw new JWTClaimValidationFailed('unexpected "iss" claim value', payload, "iss", "check_failed");
  }
  if (subject && payload.sub !== subject) {
    throw new JWTClaimValidationFailed('unexpected "sub" claim value', payload, "sub", "check_failed");
  }
  if (audience && !checkAudiencePresence(payload.aud, typeof audience === "string" ? [audience] : audience)) {
    throw new JWTClaimValidationFailed('unexpected "aud" claim value', payload, "aud", "check_failed");
  }
  let tolerance;
  switch (typeof options.clockTolerance) {
    case "string":
      tolerance = secs_default(options.clockTolerance);
      break;
    case "number":
      tolerance = options.clockTolerance;
      break;
    case "undefined":
      tolerance = 0;
      break;
    default:
      throw new TypeError("Invalid clockTolerance option type");
  }
  const { currentDate } = options;
  const now2 = epoch_default(currentDate || /* @__PURE__ */ new Date());
  if ((payload.iat !== void 0 || maxTokenAge) && typeof payload.iat !== "number") {
    throw new JWTClaimValidationFailed('"iat" claim must be a number', payload, "iat", "invalid");
  }
  if (payload.nbf !== void 0) {
    if (typeof payload.nbf !== "number") {
      throw new JWTClaimValidationFailed('"nbf" claim must be a number', payload, "nbf", "invalid");
    }
    if (payload.nbf > now2 + tolerance) {
      throw new JWTClaimValidationFailed('"nbf" claim timestamp check failed', payload, "nbf", "check_failed");
    }
  }
  if (payload.exp !== void 0) {
    if (typeof payload.exp !== "number") {
      throw new JWTClaimValidationFailed('"exp" claim must be a number', payload, "exp", "invalid");
    }
    if (payload.exp <= now2 - tolerance) {
      throw new JWTExpired('"exp" claim timestamp check failed', payload, "exp", "check_failed");
    }
  }
  if (maxTokenAge) {
    const age = now2 - payload.iat;
    const max = typeof maxTokenAge === "number" ? maxTokenAge : secs_default(maxTokenAge);
    if (age - tolerance > max) {
      throw new JWTExpired('"iat" claim timestamp check failed (too far in the past)', payload, "iat", "check_failed");
    }
    if (age < 0 - tolerance) {
      throw new JWTClaimValidationFailed('"iat" claim timestamp check failed (it should be in the past)', payload, "iat", "check_failed");
    }
  }
  return payload;
}, "default");

// node_modules/jose/dist/browser/jwt/verify.js
async function jwtVerify(jwt, key, options) {
  const verified = await compactVerify(jwt, key, options);
  if (verified.protectedHeader.crit?.includes("b64") && verified.protectedHeader.b64 === false) {
    throw new JWTInvalid("JWTs MUST NOT use unencoded payload");
  }
  const payload = jwt_claims_set_default(verified.protectedHeader, verified.payload, options);
  const result = { payload, protectedHeader: verified.protectedHeader };
  if (typeof key === "function") {
    return { ...result, key: verified.key };
  }
  return result;
}
__name(jwtVerify, "jwtVerify");

// node_modules/jose/dist/browser/runtime/sign.js
var sign = /* @__PURE__ */ __name(async (alg, key, data) => {
  const cryptoKey = await getCryptoKey(alg, key, "sign");
  check_key_length_default(alg, cryptoKey);
  const signature = await webcrypto_default.subtle.sign(subtleDsa(alg, cryptoKey.algorithm), cryptoKey, data);
  return new Uint8Array(signature);
}, "sign");
var sign_default = sign;

// node_modules/jose/dist/browser/jws/flattened/sign.js
var FlattenedSign = class {
  static {
    __name(this, "FlattenedSign");
  }
  constructor(payload) {
    if (!(payload instanceof Uint8Array)) {
      throw new TypeError("payload must be an instance of Uint8Array");
    }
    this._payload = payload;
  }
  setProtectedHeader(protectedHeader) {
    if (this._protectedHeader) {
      throw new TypeError("setProtectedHeader can only be called once");
    }
    this._protectedHeader = protectedHeader;
    return this;
  }
  setUnprotectedHeader(unprotectedHeader) {
    if (this._unprotectedHeader) {
      throw new TypeError("setUnprotectedHeader can only be called once");
    }
    this._unprotectedHeader = unprotectedHeader;
    return this;
  }
  async sign(key, options) {
    if (!this._protectedHeader && !this._unprotectedHeader) {
      throw new JWSInvalid("either setProtectedHeader or setUnprotectedHeader must be called before #sign()");
    }
    if (!is_disjoint_default(this._protectedHeader, this._unprotectedHeader)) {
      throw new JWSInvalid("JWS Protected and JWS Unprotected Header Parameter names must be disjoint");
    }
    const joseHeader = {
      ...this._protectedHeader,
      ...this._unprotectedHeader
    };
    const extensions = validate_crit_default(JWSInvalid, /* @__PURE__ */ new Map([["b64", true]]), options?.crit, this._protectedHeader, joseHeader);
    let b64 = true;
    if (extensions.has("b64")) {
      b64 = this._protectedHeader.b64;
      if (typeof b64 !== "boolean") {
        throw new JWSInvalid('The "b64" (base64url-encode payload) Header Parameter must be a boolean');
      }
    }
    const { alg } = joseHeader;
    if (typeof alg !== "string" || !alg) {
      throw new JWSInvalid('JWS "alg" (Algorithm) Header Parameter missing or invalid');
    }
    checkKeyTypeWithJwk(alg, key, "sign");
    let payload = this._payload;
    if (b64) {
      payload = encoder.encode(encode(payload));
    }
    let protectedHeader;
    if (this._protectedHeader) {
      protectedHeader = encoder.encode(encode(JSON.stringify(this._protectedHeader)));
    } else {
      protectedHeader = encoder.encode("");
    }
    const data = concat(protectedHeader, encoder.encode("."), payload);
    const signature = await sign_default(alg, key, data);
    const jws = {
      signature: encode(signature),
      payload: ""
    };
    if (b64) {
      jws.payload = decoder.decode(payload);
    }
    if (this._unprotectedHeader) {
      jws.header = this._unprotectedHeader;
    }
    if (this._protectedHeader) {
      jws.protected = decoder.decode(protectedHeader);
    }
    return jws;
  }
};

// node_modules/jose/dist/browser/jws/compact/sign.js
var CompactSign = class {
  static {
    __name(this, "CompactSign");
  }
  constructor(payload) {
    this._flattened = new FlattenedSign(payload);
  }
  setProtectedHeader(protectedHeader) {
    this._flattened.setProtectedHeader(protectedHeader);
    return this;
  }
  async sign(key, options) {
    const jws = await this._flattened.sign(key, options);
    if (jws.payload === void 0) {
      throw new TypeError("use the flattened module for creating JWS with b64: false");
    }
    return `${jws.protected}.${jws.payload}.${jws.signature}`;
  }
};

// node_modules/jose/dist/browser/jwt/produce.js
function validateInput(label, input) {
  if (!Number.isFinite(input)) {
    throw new TypeError(`Invalid ${label} input`);
  }
  return input;
}
__name(validateInput, "validateInput");
var ProduceJWT = class {
  static {
    __name(this, "ProduceJWT");
  }
  constructor(payload = {}) {
    if (!isObject(payload)) {
      throw new TypeError("JWT Claims Set MUST be an object");
    }
    this._payload = payload;
  }
  setIssuer(issuer) {
    this._payload = { ...this._payload, iss: issuer };
    return this;
  }
  setSubject(subject) {
    this._payload = { ...this._payload, sub: subject };
    return this;
  }
  setAudience(audience) {
    this._payload = { ...this._payload, aud: audience };
    return this;
  }
  setJti(jwtId) {
    this._payload = { ...this._payload, jti: jwtId };
    return this;
  }
  setNotBefore(input) {
    if (typeof input === "number") {
      this._payload = { ...this._payload, nbf: validateInput("setNotBefore", input) };
    } else if (input instanceof Date) {
      this._payload = { ...this._payload, nbf: validateInput("setNotBefore", epoch_default(input)) };
    } else {
      this._payload = { ...this._payload, nbf: epoch_default(/* @__PURE__ */ new Date()) + secs_default(input) };
    }
    return this;
  }
  setExpirationTime(input) {
    if (typeof input === "number") {
      this._payload = { ...this._payload, exp: validateInput("setExpirationTime", input) };
    } else if (input instanceof Date) {
      this._payload = { ...this._payload, exp: validateInput("setExpirationTime", epoch_default(input)) };
    } else {
      this._payload = { ...this._payload, exp: epoch_default(/* @__PURE__ */ new Date()) + secs_default(input) };
    }
    return this;
  }
  setIssuedAt(input) {
    if (typeof input === "undefined") {
      this._payload = { ...this._payload, iat: epoch_default(/* @__PURE__ */ new Date()) };
    } else if (input instanceof Date) {
      this._payload = { ...this._payload, iat: validateInput("setIssuedAt", epoch_default(input)) };
    } else if (typeof input === "string") {
      this._payload = {
        ...this._payload,
        iat: validateInput("setIssuedAt", epoch_default(/* @__PURE__ */ new Date()) + secs_default(input))
      };
    } else {
      this._payload = { ...this._payload, iat: validateInput("setIssuedAt", input) };
    }
    return this;
  }
};

// node_modules/jose/dist/browser/jwt/sign.js
var SignJWT = class extends ProduceJWT {
  static {
    __name(this, "SignJWT");
  }
  setProtectedHeader(protectedHeader) {
    this._protectedHeader = protectedHeader;
    return this;
  }
  async sign(key, options) {
    const sig = new CompactSign(encoder.encode(JSON.stringify(this._payload)));
    sig.setProtectedHeader(this._protectedHeader);
    if (Array.isArray(this._protectedHeader?.crit) && this._protectedHeader.crit.includes("b64") && this._protectedHeader.b64 === false) {
      throw new JWTInvalid("JWTs MUST NOT use unencoded payload");
    }
    return sig.sign(key, options);
  }
};

// src/auth.js
var PORTALS = {
  rab: { label: "RAB Admin", parent: "nsg", approval: false, mfa: false, official: true },
  province: { label: "Province Veterinary", parent: "rab", approval: false, mfa: false, official: true },
  district: { label: "District Veterinary", parent: "province", approval: false, mfa: false, official: true },
  sector: { label: "Sector Veterinary", parent: "district", approval: false, mfa: false, official: true },
  farmer: { label: "Farmer", parent: null, approval: false, mfa: false, official: false },
  customer: { label: "Customer", parent: null, approval: false, mfa: false, official: false },
  nsg: { label: "NSG Security Admin", parent: "nsg", approval: false, mfa: false, official: true }
};
var encoder2 = new TextEncoder();
var now = /* @__PURE__ */ __name(() => (/* @__PURE__ */ new Date()).toISOString(), "now");
var id = /* @__PURE__ */ __name(() => crypto.randomUUID(), "id");
var clean = /* @__PURE__ */ __name((value) => typeof value === "string" ? value.trim() : "", "clean");
var sha256 = /* @__PURE__ */ __name(async (value) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder2.encode(value)))).map((x) => x.toString(16).padStart(2, "0")).join(""), "sha256");
var secret = /* @__PURE__ */ __name((env) => {
  if (!env.JWT_SECRET || env.JWT_SECRET.length < 32) throw new Error("JWT_SECRET must contain at least 32 characters.");
  return encoder2.encode(env.JWT_SECRET);
}, "secret");
var response = /* @__PURE__ */ __name((data, status = 200) => new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } }), "response");
var bad = /* @__PURE__ */ __name((message2, status = 400) => response({ message: message2 }, status), "bad");
var jsonBody = /* @__PURE__ */ __name(async (request) => {
  try {
    return await request.json();
  } catch {
    return null;
  }
}, "jsonBody");
async function issueSession(user, request, env) {
  const sid = id();
  const persistentPortal = user.portal === "farmer" || user.portal === "customer";
  const sessionDays = persistentPortal ? 365 : 7;
  const expires = new Date(Date.now() + sessionDays * 864e5);
  const token = await new SignJWT({ portal: user.portal, role: user.role, tokenVersion: user.token_version || 0, sid }).setProtectedHeader({ alg: "HS256" }).setSubject(user.id).setIssuedAt().setExpirationTime(persistentPortal ? "365d" : "7d").sign(secret(env));
  await env.DB.prepare("INSERT INTO sessions (id,user_id,refresh_token_hash,status,expires_at) VALUES (?,?,?,'active',?)").bind(sid, user.id, await sha256(token), expires.toISOString()).run();
  await env.DB.prepare("UPDATE users SET last_login_at=?,failed_login_attempts=0,locked_until=NULL,updated_at=? WHERE id=?").bind(now(), now(), user.id).run();
  return { token, user: { id: user.id, fullName: user.full_name, email: user.email, portal: user.portal, role: user.role } };
}
__name(issueSession, "issueSession");
async function authenticated(request, env) {
  const token = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(env));
    if (!payload.sub || !payload.sid) return null;
    const row = await env.DB.prepare(`SELECT u.id,u.full_name,u.email,u.phone,u.portal,u.role,u.status,u.region_scope,u.organization,u.position,u.province,u.district,u.sector,u.customer_type,u.token_version,s.id AS session_id
      FROM users u JOIN sessions s ON s.user_id=u.id
      WHERE u.id=? AND s.id=? AND s.status='active' AND s.expires_at>? LIMIT 1`).bind(payload.sub, payload.sid, now()).first();
    if (!row || row.status !== "active" || Number(row.token_version || 0) !== Number(payload.tokenVersion || 0)) return null;
    return row;
  } catch {
    return null;
  }
}
__name(authenticated, "authenticated");
async function sendEmail(env, { to, subject, text, html }) {
  if (env.ENVIRONMENT === "test" && env.EMAIL_TEST_MODE === "true") return;
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM) throw new Error("Email delivery is not configured. Set RESEND_API_KEY and EMAIL_FROM.");
  const mail = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: "Bearer " + env.RESEND_API_KEY, "content-type": "application/json" },
    body: JSON.stringify({ from: env.EMAIL_FROM, to: [to], subject, text, ...html ? { html } : {} })
  });
  if (!mail.ok) {
    const detail = await mail.text().catch(() => "");
    console.error("Resend delivery failed:", mail.status, detail.slice(0, 300));
    throw new Error("Unable to deliver the email. Check the Resend sender domain and Worker email settings.");
  }
}
__name(sendEmail, "sendEmail");
async function issueEmailToken(env, { type, subjectId, email, subject, intro, path: linkPath, ttlMs = 30 * 6e4 }) {
  const raw = Array.from(crypto.getRandomValues(new Uint8Array(32))).map((x) => x.toString(16).padStart(2, "0")).join("");
  const expires = new Date(Date.now() + ttlMs).toISOString();
  await env.DB.prepare("INSERT INTO email_auth_tokens(id,subject_type,subject_id,email,token_hash,expires_at) VALUES(?,?,?,?,?,?)").bind(id(), type, subjectId, email, await sha256(raw), expires).run();
  const base = (env.APP_URL || "https://ahub-e0257.web.app").replace(/\/$/, "");
  const link = base + linkPath + "?token=" + encodeURIComponent(raw);
  await sendEmail(env, {
    to: email,
    subject,
    text: intro + "\n\nOpen this secure link (expires " + expires + "): " + link + "\n\nIf you did not request this, ignore this email.",
    html: "<p>" + intro + '</p><p><a href="' + link + '">Continue to AHub</a></p><p>This link expires in 30 minutes. If you did not request this, ignore this email.</p>'
  });
}
__name(issueEmailToken, "issueEmailToken");
async function handleAuth(request, env, pathname) {
  if (!env.DB) return bad("D1 database binding is unavailable.", 503);
  const method = request.method;
  if (method === "GET" && pathname === "/api/auth/roles") {
    return response({ portals: Object.entries(PORTALS).map(([key, value]) => ({ key, label: value.label, requiresApproval: value.approval, requiresMfa: value.mfa, isOfficial: value.official })) });
  }
  if (method === "POST" && pathname === "/api/auth/register") {
    const body = await jsonBody(request);
    if (!body) return bad("A valid JSON request body is required.");
    const portal = clean(body.role).toLowerCase();
    const fullName = clean(body.fullName);
    const email = clean(body.email).toLowerCase();
    const phone = clean(body.phone);
    const password = typeof body.password === "string" ? body.password : "";
    if (!PORTALS[portal]) return bad("Unsupported portal role.");
    if (portal === "nsg") {
      const actor = await authenticated(request, env);
      if (actor?.portal !== "nsg") return bad("Only an active NSG administrator can request another NSG account.", 403);
    }
    if (!fullName || !email || !phone) return bad("Full name, email and phone are required.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return bad("Enter a valid email address.");
    if (phone.length < 7 || phone.length > 24) return bad("Enter a valid phone number.");
    if (password.length < 8) return bad("Password must be at least 8 characters.");
    const province = clean(body.province), district = clean(body.district), sector = clean(body.sector);
    const region = clean(body.regionScope), parentRegion = clean(body.parentRegionScope);
    if (["rab", "province", "district", "sector", "nsg"].includes(portal) && !clean(body.position)) return bad("Position / Role Title is required for official accounts.");
    if (portal === "province" && !province) return bad("Select a province.");
    if (portal === "district" && (!province || !district)) return bad("Select a province and district.");
    if (portal === "sector" && (!province || !district || !sector)) return bad("Select a province, district and sector.");
    if (portal === "farmer" && (!district || !sector)) return bad("Select a district and sector.");
    const existing = await env.DB.prepare("SELECT id FROM users WHERE email=? OR phone=? LIMIT 1").bind(email, phone).first();
    if (existing) return bad("A user with this email or phone already exists.", 409);
    const pending = await env.DB.prepare("SELECT id FROM account_requests WHERE email=? AND portal=? AND status='pending_approval' LIMIT 1").bind(email, portal).first();
    if (pending) return bad("A pending account request already exists for this user.", 409);
    const userId = id(), timestamp = now(), passwordHash = await import_bcryptjs.default.hash(password, 10);
    await env.DB.prepare(`INSERT INTO users
      (id,full_name,email,phone,password_hash,portal,role,status,region_scope,organization,position,province,district,sector,customer_type,mfa_enabled,email_verified,token_version,created_at,updated_at)
      VALUES (?,?,?,?,?,?,?,'active',?,?,?,?,?,?,?,0,1,0,?,?)`).bind(userId, fullName, email, phone, passwordHash, portal, portal, region, clean(body.organization), clean(body.position), province, district, sector, clean(body.customerType), timestamp, timestamp).run();
    return response({
      message: "Account created successfully. You can now sign in.",
      userId,
      portal,
      status: "active",
      verificationRequired: false,
      approvalRequired: false,
      mfaRequired: false
    }, 201);
  }
  if (method === "POST" && pathname === "/api/auth/login") {
    const body = await jsonBody(request);
    if (!body) return bad("A valid JSON request body is required.");
    const portal = clean(body.role).toLowerCase();
    const contact = clean(body.email || body.phone || body.username);
    const password = typeof body.password === "string" ? body.password : "";
    if (!PORTALS[portal]) return bad("Portal role is required.");
    if (!contact || !password) return bad("Email/phone and password are required.");
    const identifier = contact.includes("@") ? contact.toLowerCase() : contact;
    const user = await env.DB.prepare("SELECT * FROM users WHERE portal=? AND (email=? OR phone=?) LIMIT 1").bind(portal, identifier, identifier).first();
    if (!user) return bad("Invalid credentials or your account is not active.", 401);
    if (user.locked_until && new Date(user.locked_until).getTime() > Date.now()) return bad("This account is temporarily locked. Try again later.", 423);
    if (user.status !== "active") return bad("This account is not active yet. Please complete its approval process.", 403);
    if (!await import_bcryptjs.default.compare(password, user.password_hash)) {
      const attempts = Number(user.failed_login_attempts || 0) + 1;
      const lockedUntil = attempts >= 5 ? new Date(Date.now() + 15 * 6e4).toISOString() : null;
      await env.DB.prepare("UPDATE users SET failed_login_attempts=?,locked_until=?,updated_at=? WHERE id=?").bind(attempts, lockedUntil, now(), user.id).run();
      return bad(lockedUntil ? "This account is temporarily locked after five failed sign-in attempts. Try again in 15 minutes." : "Invalid credentials or your account is not active.", lockedUntil ? 423 : 401);
    }
    return response(await issueSession(user, request, env));
  }
  if (method === "POST" && pathname === "/api/auth/login/verify-mfa") {
    const body = await jsonBody(request);
    if (!body) return bad("A valid JSON request body is required.");
    try {
      const { payload } = await jwtVerify(clean(body.challengeToken), secret(env));
      if (payload.purpose !== "mfa_login" || !payload.challengeId || !payload.sub) return bad("Invalid sign-in challenge.", 401);
      const challenge = await env.DB.prepare("SELECT * FROM mfa_challenges WHERE id=? AND user_id=? AND consumed_at IS NULL AND expires_at>? AND attempts<5").bind(payload.challengeId, payload.sub, now()).first();
      if (!challenge) return bad("The sign-in challenge expired. Enter your password again.", 401);
      const supplied = await sha256(payload.challengeId + ":" + clean(body.code));
      if (supplied !== challenge.code_hash) {
        await env.DB.prepare("UPDATE mfa_challenges SET attempts=attempts+1 WHERE id=?").bind(challenge.id).run();
        return bad("Invalid or expired email verification code.", 401);
      }
      const user = await env.DB.prepare("SELECT * FROM users WHERE id=? AND status='active'").bind(payload.sub).first();
      if (!user) return bad("The account is not active.", 401);
      await env.DB.prepare("UPDATE mfa_challenges SET consumed_at=? WHERE id=? AND consumed_at IS NULL").bind(now(), challenge.id).run();
      return response(await issueSession(user, request, env));
    } catch {
      return bad("The sign-in challenge expired. Enter your password again.", 401);
    }
  }
  if (method === "POST" && pathname === "/api/auth/email/verify") {
    const body = await jsonBody(request);
    const raw = clean(body?.token);
    if (!raw || raw.length > 256) return bad("A valid verification token is required.");
    const tokenHash = await sha256(raw);
    const token = await env.DB.prepare("SELECT * FROM email_auth_tokens WHERE token_hash=? AND consumed_at IS NULL AND expires_at>?").bind(tokenHash, now()).first();
    if (!token || !["user", "account_request"].includes(token.subject_type)) return bad("This verification link is invalid or expired.", 401);
    const table = token.subject_type === "user" ? "users" : "account_requests";
    const result = await env.DB.prepare("UPDATE " + table + " SET email_verified=1,updated_at=? WHERE id=? AND lower(email)=lower(?)").bind(now(), token.subject_id, token.email).run();
    if (!result.meta?.changes) return bad("The account associated with this link no longer exists.", 404);
    await env.DB.prepare("UPDATE email_auth_tokens SET consumed_at=? WHERE id=?").bind(now(), token.id).run();
    return response({ verified: true, message: "Email verified successfully. You can now continue with AHub." });
  }
  if (method === "POST" && pathname === "/api/auth/password/forgot") {
    const body = await jsonBody(request);
    const email = clean(body?.email).toLowerCase();
    if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)) return bad("Enter a valid email address.");
    const user = await env.DB.prepare("SELECT id,email FROM users WHERE email=? AND status='active' LIMIT 1").bind(email).first();
    if (user) {
      await env.DB.prepare("UPDATE email_auth_tokens SET consumed_at=? WHERE subject_type='password_reset' AND subject_id=? AND consumed_at IS NULL").bind(now(), user.id).run();
      await issueEmailToken(env, { type: "password_reset", subjectId: user.id, email, subject: "Reset your AHub password", intro: "We received a request to reset your AHub password.", path: "/reset-password", ttlMs: 30 * 6e4 });
    }
    return response({ message: "If an eligible AHub account exists for that email, a password-reset link has been sent." });
  }
  if (method === "POST" && pathname === "/api/auth/password/reset") {
    const body = await jsonBody(request);
    const raw = clean(body?.token);
    const password = typeof body?.password === "string" ? body.password : "";
    if (!raw || raw.length > 256 || password.length < 8) return bad("A valid reset token and password of at least 8 characters are required.");
    const token = await env.DB.prepare("SELECT * FROM email_auth_tokens WHERE token_hash=? AND subject_type='password_reset' AND consumed_at IS NULL AND expires_at>?").bind(await sha256(raw), now()).first();
    if (!token) return bad("This password-reset link is invalid or expired.", 401);
    const user = await env.DB.prepare("SELECT id,email FROM users WHERE id=? AND email=? AND status='active'").bind(token.subject_id, token.email).first();
    if (!user) return bad("The account associated with this link is unavailable.", 404);
    await env.DB.prepare("UPDATE users SET password_hash=?,token_version=token_version+1,updated_at=? WHERE id=?").bind(await import_bcryptjs.default.hash(password, 10), now(), user.id).run();
    await env.DB.prepare("UPDATE sessions SET status='revoked',revoked_at=? WHERE user_id=? AND status='active'").bind(now(), user.id).run();
    await env.DB.prepare("UPDATE email_auth_tokens SET consumed_at=? WHERE subject_id=? AND subject_type='password_reset' AND consumed_at IS NULL").bind(now(), user.id).run();
    return response({ message: "Password reset successfully. Sign in with your new password." });
  }
  if (method === "POST" && pathname === "/api/auth/email/resend-verification") {
    const body = await jsonBody(request);
    const email = clean(body?.email).toLowerCase();
    if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)) return bad("Enter a valid email address.");
    const user = await env.DB.prepare("SELECT id,email FROM users WHERE email=? AND email_verified=0 LIMIT 1").bind(email).first();
    const requestRow = user ? null : await env.DB.prepare("SELECT id,email FROM account_requests WHERE email=? AND email_verified=0 AND status='pending_approval' ORDER BY created_at DESC LIMIT 1").bind(email).first();
    const target = user || requestRow;
    if (target) await issueEmailToken(env, { type: user ? "user" : "account_request", subjectId: target.id, email, subject: "Verify your AHub email", intro: "Use this link to verify your AHub email address.", path: "/verify-email" });
    return response({ message: "If an unverified AHub registration exists, a new verification link has been sent." });
  }
  if (method === "GET" && pathname === "/api/auth/me") {
    const user = await authenticated(request, env);
    if (!user) return bad("A valid active session is required.", 401);
    return response({ user: { id: user.id, fullName: user.full_name, email: user.email, portal: user.portal, role: user.role, status: user.status, regionScope: user.region_scope } });
  }
  if (method === "POST" && pathname === "/api/auth/logout") {
    const user = await authenticated(request, env);
    if (!user) return bad("Session is already inactive.", 401);
    await env.DB.prepare("UPDATE sessions SET status='revoked',revoked_at=? WHERE id=? AND user_id=? AND status='active'").bind(now(), user.session_id, user.id).run();
    return response({ message: "Signed out successfully." });
  }
  if (method === "GET" && pathname === "/api/auth/email/status") {
    return response({ configured: false, enabled: false, paused: true, provider: null, delivery: null });
  }
  const suspendRoute = pathname.match(new RegExp("^/api/auth/users/([^/]+)/suspend$"));
  if (method === "POST" && suspendRoute) {
    const actor = await authenticated(request, env);
    if (!actor) return bad("A valid active session is required.", 401);
    const userId = suspendRoute[1];
    if (!userId) return bad("User ID is required.");
    if (actor.id !== userId && actor.portal !== "nsg") return bad("Only NSG or the user can suspend this account.", 403);
    const result = await env.DB.prepare("UPDATE users SET status='suspended',token_version=token_version+1,updated_at=? WHERE id=?").bind(now(), userId).run();
    if (!result.meta?.changes) return bad("User not found.", 404);
    await env.DB.prepare("UPDATE sessions SET status='revoked',revoked_at=? WHERE user_id=? AND status='active'").bind(now(), userId).run();
    return response({ message: "User account suspended and all active sessions were invalidated.", userId, status: "suspended" });
  }
  if (method === "GET" && pathname === "/api/auth/requests") {
    const actor = await authenticated(request, env);
    if (!actor) return bad("A valid active session is required.", 401);
    const records = actor.portal === "nsg" ? await env.DB.prepare("SELECT id,full_name,email,phone,organization,position,province,district,sector,portal,role,region_scope,parent_region_scope,parent_portal,status,approver_name,rejection_reason,created_at,updated_at FROM account_requests ORDER BY created_at ASC").all() : await env.DB.prepare("SELECT id,full_name,email,phone,organization,position,province,district,sector,portal,role,region_scope,parent_region_scope,parent_portal,status,approver_name,rejection_reason,created_at,updated_at FROM account_requests WHERE parent_portal=? AND parent_region_scope=? AND status IN ('pending_approval','approved') ORDER BY created_at ASC").bind(actor.portal, actor.region_scope || "").all();
    const requests = (records.results || []).map((item) => ({
      ...item,
      canApprove: item.parent_portal === actor.portal && item.status === "pending_approval" && (!item.parent_region_scope || item.parent_region_scope === actor.region_scope),
      canIssueCode: item.parent_portal === actor.portal && item.status === "approved" && (!item.parent_region_scope || item.parent_region_scope === actor.region_scope)
    }));
    return response({ requests });
  }
  if (method === "POST" && pathname === "/api/auth/approve-request") {
    const actor = await authenticated(request, env);
    if (!actor) return bad("A valid active session is required.", 401);
    const body = await jsonBody(request);
    const requestId = clean(body?.requestId);
    if (!requestId || typeof body?.approved !== "boolean") return bad("Request ID and approval decision are required.");
    const item = await env.DB.prepare("SELECT * FROM account_requests WHERE id=?").bind(requestId).first();
    if (!item) return bad("Account request not found.", 404);
    if (actor.portal !== item.parent_portal && actor.portal !== "nsg") return bad("Only the assigned parent authority or NSG can process this request.", 403);
    if (actor.portal !== "nsg" && item.parent_region_scope && actor.region_scope !== item.parent_region_scope) return bad("This request is outside your assigned region.", 403);
    if (Number(item.email_verified || 0) !== 1) return bad("The applicant must verify their email before this request can be approved.", 403);
    if (item.status !== "pending_approval") return bad("This account request has already been processed.", 409);
    if (!body.approved) {
      const reason = clean(body.reason) || "Rejected by parent authority.";
      await env.DB.prepare("UPDATE account_requests SET status='rejected',rejection_reason=?,approver_name=?,approver_user_id=?,updated_at=? WHERE id=? AND status='pending_approval'").bind(reason, actor.full_name, actor.id, now(), requestId).run();
      return response({ message: "Account request rejected.", status: "rejected" });
    }
    const accessCode = "AHUB-" + Array.from(crypto.getRandomValues(new Uint8Array(4))).map((x) => x.toString(16).padStart(2, "0")).join("").toUpperCase();
    const accessCodeHash = await import_bcryptjs.default.hash(accessCode, 10);
    const expiresAt = new Date(Date.now() + 72 * 36e5).toISOString();
    await env.DB.prepare("UPDATE account_requests SET status='approved',access_code_hash=?,access_code_expires_at=?,approver_name=?,approver_user_id=?,updated_at=? WHERE id=? AND status='pending_approval'").bind(accessCodeHash, expiresAt, actor.full_name, actor.id, now(), requestId).run();
    return response({ message: "Request approved. Share the access code securely with the user.", status: "approved", accessCode, expiresAt });
  }
  const codeRoute = pathname.match(/^\/api\/auth\/requests\/([^/]+)\/access-code$/);
  if (method === "POST" && codeRoute) {
    const actor = await authenticated(request, env);
    if (!actor) return bad("A valid active session is required.", 401);
    const item = await env.DB.prepare("SELECT * FROM account_requests WHERE id=?").bind(codeRoute[1]).first();
    if (!item) return bad("Account request not found.", 404);
    if (item.parent_portal !== actor.portal && actor.portal !== "nsg") return bad("Only the assigned parent authority or NSG can issue this code.", 403);
    if (actor.portal !== "nsg" && item.parent_region_scope && item.parent_region_scope !== actor.region_scope) return bad("This request is outside your assigned region.", 403);
    if (item.status !== "approved") return bad("Only approved requests can receive an activation code.", 409);
    const accessCode = "AHUB-" + Array.from(crypto.getRandomValues(new Uint8Array(4))).map((x) => x.toString(16).padStart(2, "0")).join("").toUpperCase();
    const expiresAt = new Date(Date.now() + 72 * 36e5).toISOString();
    await env.DB.prepare("UPDATE account_requests SET access_code_hash=?,access_code_expires_at=?,approver_name=?,approver_user_id=?,updated_at=? WHERE id=?").bind(await import_bcryptjs.default.hash(accessCode, 10), expiresAt, actor.full_name, actor.id, now(), item.id).run();
    return response({ message: "New activation code issued. The previous code is invalid.", accessCode, expiresAt });
  }
  if (method === "POST" && pathname === "/api/auth/activate") {
    const body = await jsonBody(request);
    if (!body) return bad("A valid JSON request body is required.");
    const portal = clean(body.role).toLowerCase();
    const contact = clean(body.email || body.phone);
    const accessCode = clean(body.accessCode);
    const password = typeof body.password === "string" ? body.password : "";
    if (!PORTALS[portal]) return bad("Portal role is required.");
    if (!contact || !accessCode || password.length < 8) return bad("Email/phone, password (at least 8 characters), and access code are required.");
    const item = await env.DB.prepare("SELECT * FROM account_requests WHERE portal=? AND status='approved' AND (email=? OR phone=?) ORDER BY created_at DESC LIMIT 1").bind(portal, contact.includes("@") ? contact.toLowerCase() : contact, contact).first();
    if (!item) return bad("No approved request was found for this user.", 404);
    if (Number(item.email_verified || 0) !== 1) return bad("Verify the registered email address before activating this account.", 403);
    if (!item.access_code_expires_at || new Date(item.access_code_expires_at).getTime() <= Date.now()) return bad("The access code has expired. Ask the parent authority for a new code.", 401);
    if (!item.access_code_hash || !await import_bcryptjs.default.compare(accessCode, item.access_code_hash)) return bad("Invalid or expired access code.", 401);
    const passwordHash = await import_bcryptjs.default.hash(password, 10);
    const existing = await env.DB.prepare("SELECT id FROM users WHERE portal=? AND (email=? OR phone=?) LIMIT 1").bind(portal, item.email, item.phone).first();
    const userId = existing?.id || id(), timestamp = now();
    if (existing) {
      await env.DB.prepare("UPDATE users SET full_name=?,email=?,phone=?,password_hash=?,role=?,status='active',region_scope=?,organization=?,position=?,province=?,district=?,sector=?,mfa_enabled=?,token_version=token_version+1,updated_at=? WHERE id=?").bind(item.full_name, item.email, item.phone, passwordHash, portal, item.region_scope, item.organization, item.position, item.province, item.district, item.sector, PORTALS[portal].mfa ? 1 : 0, timestamp, userId).run();
    } else {
      await env.DB.prepare("INSERT INTO users (id,full_name,email,phone,password_hash,portal,role,status,region_scope,organization,position,province,district,sector,mfa_enabled,token_version,created_at,updated_at) VALUES (?,?,?,?,?,?,?,'active',?,?,?,?,?,?,?,?,?,?)").bind(userId, item.full_name, item.email, item.phone, passwordHash, portal, portal, item.region_scope, item.organization, item.position, item.province, item.district, item.sector, PORTALS[portal].mfa ? 1 : 0, 0, timestamp, timestamp).run();
    }
    await env.DB.prepare("UPDATE account_requests SET status='activated',access_code_hash='',updated_at=? WHERE id=? AND status='approved'").bind(timestamp, item.id).run();
    return response({ message: "Account activated. Sign in with your password and verify the email one-time code if required.", portal, user: { id: userId, fullName: item.full_name, email: item.email, portal, status: "active" } });
  }
  return null;
}
__name(handleAuth, "handleAuth");

// src/push.js
var encoder3 = new TextEncoder();
var b64url = /* @__PURE__ */ __name((bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""), "b64url");
var fromB64url = /* @__PURE__ */ __name((value) => Uint8Array.from(atob(value.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - value.length % 4) % 4)), (c) => c.charCodeAt(0)), "fromB64url");
var concat2 = /* @__PURE__ */ __name((...parts) => {
  const size = parts.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(size);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}, "concat");
async function hkdf(ikm, salt, info, length) {
  const key = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, key, length * 8));
}
__name(hkdf, "hkdf");
async function vapidAuthorization(endpoint, env) {
  const privateJwk = JSON.parse(env.VAPID_PRIVATE_JWK);
  const publicKey = env.VAPID_PUBLIC_KEY;
  if (!privateJwk?.d || !publicKey) throw new Error("VAPID keys are not configured.");
  const audience = new URL(endpoint).origin;
  const header = b64url(encoder3.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const payload = b64url(encoder3.encode(JSON.stringify({ aud: audience, exp: Math.floor(Date.now() / 1e3) + 12 * 60 * 60, sub: env.VAPID_SUBJECT || "mailto:admin@ahub.rw" })));
  const unsigned = header + "." + payload;
  const key = await crypto.subtle.importKey("jwk", privateJwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, encoder3.encode(unsigned));
  return "vapid t=" + unsigned + "." + b64url(signature) + ", k=" + publicKey;
}
__name(vapidAuthorization, "vapidAuthorization");
async function encryptPayload(subscription, payload) {
  const uaPublic = fromB64url(subscription.p256dh);
  const authSecret = fromB64url(subscription.auth);
  const serverKeys = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const serverPublic = new Uint8Array(await crypto.subtle.exportKey("raw", serverKeys.publicKey));
  const uaKey = await crypto.subtle.importKey("raw", uaPublic, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, serverKeys.privateKey, 256));
  const info = concat2(encoder3.encode("WebPush: info\0"), uaPublic, serverPublic);
  const ikm = await hkdf(shared, authSecret, info, 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(ikm, salt, encoder3.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(ikm, salt, encoder3.encode("Content-Encoding: nonce\0"), 12);
  const key = await crypto.subtle.importKey("raw", cek, { name: "AES-GCM" }, false, ["encrypt"]);
  const plaintext = concat2(encoder3.encode(JSON.stringify(payload)), new Uint8Array([2]));
  const ciphertext = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce, tagLength: 128 }, key, plaintext));
  const header = concat2(salt, new Uint8Array([0, 0, 16, 0]), new Uint8Array([serverPublic.length]), serverPublic);
  return concat2(header, ciphertext);
}
__name(encryptPayload, "encryptPayload");
async function sendWebPush(env, subscription, payload) {
  const body = await encryptPayload(subscription, payload);
  const authorization = await vapidAuthorization(subscription.endpoint, env);
  return fetch(subscription.endpoint, { method: "POST", headers: {
    "Authorization": authorization,
    "TTL": "86400",
    "Urgency": "normal",
    "Content-Encoding": "aes128gcm",
    "Content-Type": "application/octet-stream"
  }, body });
}
__name(sendWebPush, "sendWebPush");
async function notifyUserDevices(env, userId, payload) {
  if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_JWK) return;
  const rows = await env.DB.prepare("SELECT id,endpoint,p256dh,auth FROM push_subscriptions WHERE user_id=?").bind(userId).all();
  await Promise.all((rows.results || []).map(async (sub) => {
    try {
      const result = await sendWebPush(env, sub, payload);
      if (result.status === 404 || result.status === 410) await env.DB.prepare("DELETE FROM push_subscriptions WHERE id=?").bind(sub.id).run();
      else if (!result.ok) console.warn("AHub push delivery failed:", result.status);
    } catch (error) {
      console.warn("AHub push delivery error:", String(error?.message || error));
    }
  }));
}
__name(notifyUserDevices, "notifyUserDevices");

// src/data.js
var json = /* @__PURE__ */ __name((data, status = 200) => new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } }), "json");
var fail = /* @__PURE__ */ __name((message2, status = 400) => json({ message: message2 }, status), "fail");
var stamp = /* @__PURE__ */ __name(() => (/* @__PURE__ */ new Date()).toISOString(), "stamp");
var uid = /* @__PURE__ */ __name(() => crypto.randomUUID(), "uid");
var parse2 = /* @__PURE__ */ __name((s) => {
  try {
    return JSON.parse(s || "{}");
  } catch {
    return {};
  }
}, "parse");
var assistantSystemPrompt = `You are AHub, the helpful AI assistant built into Rwanda's AHub agriculture, livestock, marketplace and public veterinary-support platform.
Answer the user's actual question directly, including general questions when relevant; do not force every question into farming.
For agriculture and livestock, give practical, locally relevant guidance for Rwanda. Use metric units and RWF when relevant. Explain steps, timing, risks and assumptions clearly.
Support English, Kinyarwanda and French. Reply in the language the user uses unless they ask otherwise.
Use conversation history to understand follow-up questions and avoid repeating generic greetings.
Never invent live weather, current market prices, official rules, government programmes, citations or facts about the user's account. If current information is unavailable, say so and explain how to verify it.
Do not claim to have performed an action in AHub unless the platform confirms it. For account, order, notification or portal issues, explain the steps and direct the user to the relevant AHub feature.
For animal illness, medication, pesticide safety or emergencies, do not diagnose or prescribe; recommend a qualified veterinary/agricultural officer and urgent local help when appropriate.
Be respectful, concise but sufficiently useful, structured when helpful, and ask one focused follow-up only when essential.`;
function cleanHistory(messages) {
  return (messages || []).filter((item) => item && typeof item.content === "string" && item.content.trim()).slice(-16).map((item) => ({ role: item.role === "assistant" || item.role === "model" ? "assistant" : "user", content: String(item.content).slice(0, 8e3) }));
}
__name(cleanHistory, "cleanHistory");
function geminiContents(messages) {
  const contents = [];
  for (const item of messages) {
    const role = item.role === "assistant" ? "model" : "user";
    const last = contents[contents.length - 1];
    if (last && last.role === role) last.parts[0].text += "\n\n" + item.content;
    else contents.push({ role, parts: [{ text: item.content }] });
  }
  while (contents.length && contents[0].role !== "user") contents.shift();
  return contents;
}
__name(geminiContents, "geminiContents");
function extractWorkersAIText(result) {
  if (typeof result === "string") return result.trim();
  return String(result?.response || result?.result?.response || result?.output_text || result?.text || "").trim();
}
__name(extractWorkersAIText, "extractWorkersAIText");
async function generateAHubAssistantResponse(env, messages) {
  const history = cleanHistory(messages);
  if (!history.length) throw new Error("Please enter a question for AHub.");
  const failures = [];
  if (env.GEMINI_API_KEY) {
    const model = String(env.GEMINI_MODEL || "gemini-2.5-flash").trim();
    const endpoint = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent?key=" + encodeURIComponent(env.GEMINI_API_KEY);
    try {
      const response2 = await fetch(endpoint, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ systemInstruction: { parts: [{ text: assistantSystemPrompt }] }, contents: geminiContents(history), generationConfig: { temperature: 0.45, maxOutputTokens: 1800, topP: 0.9 } }), signal: AbortSignal.timeout(22e3) });
      const result = await response2.json().catch(() => ({}));
      const answer = (result.candidates || []).flatMap((candidate) => candidate.content?.parts || []).map((part) => part.text || "").join("\n").trim();
      if (response2.ok && answer) return { text: answer, provider: "gemini" };
      failures.push("Gemini " + response2.status + ": " + String(result.error?.message || "empty response").slice(0, 180));
      console.error("AHub Gemini provider unavailable:", response2.status, result.error?.message || "No text response");
    } catch (error) {
      failures.push("Gemini: " + String(error?.message || error).slice(0, 180));
      console.error("AHub Gemini request failed:", String(error?.message || error));
    }
  } else failures.push("Gemini API key is not configured");
  if (env.AI) {
    const models = [String(env.AI_MODEL || "@cf/meta/llama-3.1-8b-instruct"), "@cf/mistral/mistral-7b-instruct-v0.2"];
    for (const model of [...new Set(models)]) {
      try {
        const result = await env.AI.run(model, { messages: [{ role: "system", content: assistantSystemPrompt }, ...history] });
        const answer = extractWorkersAIText(result);
        if (answer) return { text: answer, provider: "workers-ai" };
        failures.push(model + ": empty response");
      } catch (error) {
        failures.push(model + ": " + String(error?.message || error).slice(0, 180));
        console.error("AHub Workers AI model failed:", model, String(error?.message || error));
      }
    }
  } else failures.push("Workers AI binding is not configured");
  throw new Error("AHub AI providers are temporarily unavailable. " + failures.join(" | "));
}
__name(generateAHubAssistantResponse, "generateAHubAssistantResponse");
var officer = ["sector", "district", "province", "rab"];
function inScope(user, row) {
  if (user.portal === "nsg" || user.portal === "rab") return true;
  if (user.portal === "farmer" || user.portal === "customer") return row.owner_id === user.id || row.farmer_id === user.id || row.customer_id === user.id;
  if (user.portal === "province") return !!user.province && String(user.province) === String(row.province || "");
  if (user.portal === "district") return !!user.province && !!user.district && String(user.province) === String(row.province || "") && String(user.district) === String(row.district || "");
  if (user.portal === "sector") return !!user.province && !!user.district && !!user.sector && String(user.province) === String(row.province || "") && String(user.district) === String(row.district || "") && String(user.sector) === String(row.sector || "");
  return false;
}
__name(inScope, "inScope");
function regionScope(user, alias = "") {
  if (user.portal === "rab" || user.portal === "nsg") return { sql: "1=1", params: [] };
  const fields = user.portal === "province" ? ["province"] : user.portal === "district" ? ["province", "district"] : user.portal === "sector" ? ["province", "district", "sector"] : [];
  if (!fields.length || fields.some((key) => !String(user[key] || "").trim())) return { sql: "0=1", params: [] };
  return { sql: fields.map((key) => alias + key + "=?").join(" AND "), params: fields.map((key) => String(user[key])) };
}
__name(regionScope, "regionScope");
function announcementVisibleTo(user, row) {
  if (row.author_id === user.id) return true;
  if (row.status !== "published") return false;
  const audience = parse2(row.audience_json);
  const portals = Array.isArray(audience.portals) ? audience.portals : ["farmer"];
  if (!portals.includes(user.portal)) return false;
  for (const key of ["province", "district", "sector"]) {
    if (audience[key] && String(audience[key]) !== String(user[key] || "")) return false;
  }
  return true;
}
__name(announcementVisibleTo, "announcementVisibleTo");
function serializeOrder(row, messages = []) {
  const delivery = parse2(row.delivery_json), productMeta = parse2(row.product_metadata);
  const address = delivery.deliveryAddress;
  const deliveryAddress = address && typeof address === "object" ? address : address ? { instructions: String(address) } : {};
  const images = Array.isArray(productMeta.images) ? productMeta.images : [];
  const productId = { _id: row.product_id || "", title: row.title_snapshot || row.product_title || "Product", enterprise: productMeta.enterprise || "", price: Number(row.unit_price || 0), unit: row.product_unit || productMeta.priceUnit || "unit", images };
  const customerId = row.customer_id ? { _id: row.customer_id, fullName: row.customer_name || "", sector: row.customer_sector || "", district: row.customer_district || "", phone: row.customer_phone || "" } : void 0;
  const farmerId = row.farmer_id ? { _id: row.farmer_id, fullName: row.farmer_name || "", sector: row.farmer_sector || "", district: row.farmer_district || "", phone: row.farmer_phone || "" } : void 0;
  const events = (Array.isArray(delivery.events) ? delivery.events : []).map((event) => ({ _id: event.id || event._id || "", status: event.status || row.status, note: event.note || "", actorId: event.actorName ? { fullName: event.actorName } : void 0, createdAt: event.at || event.createdAt || row.created_at }));
  return { _id: row.id, id: row.id, productId, customerId, farmerId, quantity: Number(row.item_quantity || 0), unit: row.product_unit || productMeta.priceUnit || "unit", unitPrice: Number(row.unit_price || 0), totalAmount: Number(row.total_amount || 0), currency: row.currency || "RWF", deliveryMethod: ["pickup", "delivery", "meetup"].includes(delivery.deliveryMethod) ? delivery.deliveryMethod : "pickup", deliveryAddress, paymentMethod: ["cash_on_delivery", "mobile_money", "bank_transfer", "card"].includes(delivery.paymentMethod) ? delivery.paymentMethod : "cash_on_delivery", paymentStatus: row.payment_status || "pending", status: row.status || "requested", rejectionReason: delivery.rejectionReason || void 0, cancellationReason: delivery.cancellationReason || void 0, agreedAt: delivery.agreedAt || void 0, collectionAt: delivery.collectionAt || void 0, deliveredAt: delivery.deliveredAt || void 0, completedAt: delivery.completedAt || void 0, createdAt: row.created_at, messages, events, deliveryFee: Number(delivery.deliveryFee || 0) };
}
__name(serializeOrder, "serializeOrder");
var routes = [
  [/^\/api\/operations\/weather\/(agriculture)$/, "weather_agriculture", ["farmer"]],
  [/^\/api\/operations\/weather\/(history)$/, "weather_history", ["farmer"]],
  [/^\/api\/(production-units)(?:\/([^/]+))?(?:\/(activities|crop-monitoring|livestock-health|livestock-population|harvest|animal-production|expenses))?$/, "production_units", ["farmer"]],
  [/^\/api\/operations\/(plots|products|orders|favorites|issues|vet-visits|problems|visits|tasks|announcements|notifications|push-subscriptions|assistant|weather|dashboard)(?:\/([^/]+))?(?:\/(activities|messages|status|arrangement|soldout|read|unread|publish|archive|acknowledge|seen|acks|complete|snooze|review|history))?$/, "operations", ["farmer", "customer", "sector", "district", "province", "rab"]],
  [/^\/api\/(veterinary\/cases|audit-events)(?:\/([^/]+))?$/, "governance", ["farmer", "sector", "district", "province", "rab", "nsg"]],
  [/^\/api\/sector\/(overview|farmers|crop-plots|livestock-units|inspections|reports)(?:\/([^/]+))?(?:\/(.*))?$/, "sector", ["sector", "district", "province", "rab", "farmer"]],
  [/^\/api\/learning\/(courses|assignments|notifications|submissions|exams|attempts|practice-reports|review-queue)(?:\/([^/]+))?(?:\/(.*))?$/, "learning", ["farmer", "sector", "rab"]],
  [/^\/api\/nsg\/(overview|users|events|incidents|audit-logs|sessions|alerts|policies|authentication|system-health|backups|reports)(?:\/([^/]+))?(?:\/(.*))?$/, "nsg", ["nsg"]],
  [/^\/api\/workflows\/(market\/demand|contacts|conversations|veterinary\/cases|veterinary\/visits|prices|audit\/events)(?:\/([^/]+))?(?:\/(.*))?$/, "workflows", ["farmer", "customer", "sector", "district", "province", "rab", "nsg"]]
];
var domainMap = { plots: "plots", products: "products", orders: "orders", favorites: "favorites", issues: "issues", "vet-visits": "vet_visits", problems: "problems", visits: "visits", tasks: "field_tasks", announcements: "announcements", notifications: "notifications", "push-subscriptions": "push_subscriptions", assistant: "assistant_turns", courses: "learning_courses", assignments: "learning_assignments", submissions: "learning_submissions", exams: "learning_exams", attempts: "learning_attempts", "practice-reports": "practice_reports", incidents: "incidents", alerts: "security_alerts", policies: "security_policies", backups: "security_backups", conversations: "conversations", contacts: "users", prices: "official_prices", "market/demand": "demand_requests", "veterinary/cases": "veterinary_cases", "veterinary/visits": "vet_visit_requests", "audit/events": "audit_logs" };
function dataObject(body) {
  return body && typeof body === "object" && !Array.isArray(body) ? body : {};
}
__name(dataObject, "dataObject");
async function handleData(request, env, user, path) {
  const url = new URL(request.url), method = request.method;
  const match = routes.map(([re, group, allowed]) => ({ m: path.match(re), group, allowed })).find((x) => x.m);
  if (!match) return null;
  if (!match.allowed.includes(user.portal)) return fail("This portal cannot access this resource.", 403);
  const [, resource, id2, action] = match.m;
  const key = resource.replaceAll("-", "_");
  const domain = domainMap[resource] || domainMap[key] || key;
  let body = {};
  if (method !== "GET") {
    const contentType = request.headers.get("content-type") || "";
    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      body = {};
      for (const [key2, value] of form.entries()) {
        if (typeof value === "string") {
          body[key2] = value;
          continue;
        }
        if (value && typeof value.arrayBuffer === "function" && value.size > 0 && value.size <= 3 * 1024 * 1024) {
          const bytes = new Uint8Array(await value.arrayBuffer());
          let binary = "";
          for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
          const dataUrl = "data:" + (value.type || "application/octet-stream") + ";base64," + btoa(binary);
          body.images = body.images || [];
          body.images.push({ name: value.name, type: value.type, url: dataUrl });
          if (!body.imageUrl) body.imageUrl = dataUrl;
        }
      }
    } else body = await request.json().catch(() => ({}));
  }
  const payload = dataObject(body);
  if (match.group === "production_units") {
    if (user.portal !== "farmer") return fail("Only farmer accounts can manage their production units.", 403);
    const unitId = id2 || null;
    const unit = unitId ? await env.DB.prepare("SELECT * FROM production_units WHERE id=? AND farmer_id=?").bind(unitId, user.id).first() : null;
    if (unitId && !unit) return fail("Production unit not found.", 404);
    if (!unitId) {
      if (method === "GET") {
        const rows = await env.DB.prepare("SELECT * FROM production_units WHERE farmer_id=? ORDER BY created_at DESC").bind(user.id).all();
        return json({ data: (rows.results || []).map((x) => ({ ...x, location: parse2(x.location_json), metadata: parse2(x.metadata_json) })) });
      }
      if (method === "POST") {
        if (!payload.name || !payload.unitType) return fail("Production unit name and type are required.");
        const unitKey = uid(), time = stamp();
        await env.DB.prepare("INSERT INTO production_units(id,farmer_id,name,unit_type,area,area_unit,location_json,status,metadata_json,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)").bind(unitKey, user.id, String(payload.name).trim(), String(payload.unitType), Number(payload.area) || null, payload.areaUnit || null, JSON.stringify(payload.location || {}), payload.status || "active", JSON.stringify(payload.metadata || {}), time, time).run();
        return json({ data: { id: unitKey, farmerId: user.id, ...payload, status: payload.status || "active", createdAt: time } }, 201);
      }
    }
    if (unitId && !action) {
      if (method === "GET") return json({ data: { ...unit, location: parse2(unit.location_json), metadata: parse2(unit.metadata_json) } });
      if (method === "PATCH" || method === "PUT") {
        const next = { ...parse2(unit.metadata_json), ...payload.metadata || {} };
        await env.DB.prepare("UPDATE production_units SET name=?,unit_type=?,area=?,area_unit=?,location_json=?,status=?,metadata_json=?,updated_at=? WHERE id=? AND farmer_id=?").bind(payload.name ?? unit.name, payload.unitType ?? unit.unit_type, payload.area === void 0 ? unit.area : Number(payload.area) || null, payload.areaUnit ?? unit.area_unit, JSON.stringify(payload.location ?? parse2(unit.location_json)), payload.status ?? unit.status, JSON.stringify(next), stamp(), unitId, user.id).run();
        const fresh = await env.DB.prepare("SELECT * FROM production_units WHERE id=?").bind(unitId).first();
        return json({ data: { ...fresh, location: parse2(fresh.location_json), metadata: parse2(fresh.metadata_json) } });
      }
      if (method === "DELETE") {
        await env.DB.prepare("DELETE FROM production_units WHERE id=? AND farmer_id=?").bind(unitId, user.id).run();
        return json({ deleted: true, id: unitId });
      }
    }
    if (unitId && action) {
      if (action === "crop-monitoring") {
        if (method === "GET") {
          const rows = await env.DB.prepare("SELECT * FROM crops WHERE production_unit_id=? ORDER BY planted_at DESC").bind(unitId).all();
          return json({ data: (rows.results || []).map((x) => ({ ...x, metadata: parse2(x.metadata_json) })) });
        }
        if (method === "POST") {
          if (!payload.cropType) return fail("Crop type is required.");
          const key2 = uid();
          await env.DB.prepare("INSERT INTO crops(id,production_unit_id,crop_type,variety,planted_at,expected_harvest_at,quantity,unit,status,metadata_json) VALUES(?,?,?,?,?,?,?,?,?,?)").bind(key2, unitId, payload.cropType, payload.variety || null, payload.plantedAt || null, payload.expectedHarvestAt || null, Number(payload.quantity) || null, payload.unit || null, payload.status || "growing", JSON.stringify(payload)).run();
          return json({ data: { id: key2, productionUnitId: unitId, ...payload } }, 201);
        }
      }
      if (action === "livestock-population") {
        if (method === "GET") {
          const rows = await env.DB.prepare("SELECT * FROM livestock WHERE production_unit_id=? ORDER BY acquired_at DESC").bind(unitId).all();
          return json({ data: (rows.results || []).map((x) => ({ ...x, metadata: parse2(x.metadata_json) })) });
        }
        if (method === "POST") {
          if (!payload.species) return fail("Livestock species is required.");
          const key2 = uid();
          await env.DB.prepare("INSERT INTO livestock(id,production_unit_id,species,breed,quantity,health_status,acquired_at,metadata_json) VALUES(?,?,?,?,?,?,?,?)").bind(key2, unitId, payload.species, payload.breed || null, Math.max(1, Number(payload.quantity) || 1), payload.healthStatus || "healthy", payload.acquiredAt || null, JSON.stringify(payload)).run();
          return json({ data: { id: key2, productionUnitId: unitId, ...payload } }, 201);
        }
      }
      const valid = ["activities", "livestock-health", "harvest", "animal-production", "expenses"];
      if (valid.includes(action)) {
        if (method === "GET") {
          const rows = await env.DB.prepare("SELECT * FROM plot_activities WHERE plot_id=? AND farmer_id=? ORDER BY occurred_at DESC LIMIT 200").bind(unitId, user.id).all();
          return json({ data: (rows.results || []).filter((x) => parse2(x.data_json).kind === action || action === "activities").map((x) => ({ ...x, ...parse2(x.data_json) })) });
        }
        if (method === "POST") {
          const key2 = uid(), time = payload.occurredAt || stamp();
          await env.DB.prepare("INSERT INTO plot_activities(id,plot_id,farmer_id,data_json,occurred_at) VALUES(?,?,?,?,?)").bind(key2, unitId, user.id, JSON.stringify({ ...payload, kind: action }), time).run();
          return json({ data: { id: key2, plotId: unitId, ...payload, kind: action, occurredAt: time } }, 201);
        }
      }
    }
    return fail("Unsupported production unit operation.", 405);
  }
  if (match.group === "operations" && resource === "weather" && method === "GET") {
    const requestedSector = ["district", "province", "rab"].includes(user.portal) ? String(url.searchParams.get("sector") || "").trim() : "";
    const candidates = [requestedSector, user.sector, user.district, user.province, "Kigali"].filter((value, index, array) => value && array.indexOf(value) === index);
    const normalize = /* @__PURE__ */ __name((value) => String(value || "").toLowerCase().replace(/\\b(district|province|sector|city of)\\b/g, "").replace(/[^a-z0-9]+/g, " ").trim(), "normalize");
    const contextNames = [user.province, user.district].filter(Boolean).map(normalize);
    let place = null;
    for (const candidate of candidates) {
      const geoUrl = new URL("https://geocoding-api.open-meteo.com/v1/search");
      geoUrl.searchParams.set("name", candidate);
      geoUrl.searchParams.set("count", "10");
      geoUrl.searchParams.set("language", "en");
      geoUrl.searchParams.set("format", "json");
      geoUrl.searchParams.set("countryCode", "RW");
      const geoResponse = await fetch(geoUrl.toString(), { cf: { cacheTtl: 86400 } });
      if (!geoResponse.ok) continue;
      const geo = await geoResponse.json();
      const matches = (geo.results || []).filter((item) => {
        if (item.country_code !== "RW") return false;
        const admin = [item.admin1, item.admin2, item.admin3, item.admin4, item.name].map(normalize);
        return contextNames.every((name) => admin.some((value) => value === name || value.includes(name) || name.includes(value)));
      });
      if (matches.length) {
        place = matches[0];
        break;
      }
    }
    if (!place) return fail("Could not resolve a weather location in your Rwanda region. Check the sector, district and province on your account.", 404);
    const forecastUrl = new URL("https://api.open-meteo.com/v1/forecast");
    forecastUrl.searchParams.set("latitude", String(place.latitude));
    forecastUrl.searchParams.set("longitude", String(place.longitude));
    forecastUrl.searchParams.set("timezone", "Africa/Kigali");
    forecastUrl.searchParams.set("forecast_days", "7");
    forecastUrl.searchParams.set("current", "temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m");
    forecastUrl.searchParams.set("daily", "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,et0_fao_evapotranspiration,wind_speed_10m_max,relative_humidity_2m_mean");
    const forecastResponse = await fetch(forecastUrl.toString(), { cf: { cacheTtl: 900 } });
    if (!forecastResponse.ok) return fail("Weather forecast is temporarily unavailable.", 502);
    const raw = await forecastResponse.json();
    const current = raw.current || {};
    const daily = raw.daily || {};
    const describe = /* @__PURE__ */ __name((code) => ({ 0: "Clear sky", 1: "Mainly clear", 2: "Partly cloudy", 3: "Overcast", 45: "Fog", 48: "Depositing rime fog", 51: "Light drizzle", 53: "Drizzle", 55: "Dense drizzle", 61: "Slight rain", 63: "Moderate rain", 65: "Heavy rain", 71: "Slight snow", 73: "Moderate snow", 75: "Heavy snow", 80: "Rain showers", 81: "Moderate rain showers", 82: "Violent rain showers", 95: "Thunderstorm", 96: "Thunderstorm with hail", 99: "Severe thunderstorm" })[Number(code)] || "Variable conditions", "describe");
    const dates = daily.time || [];
    const forecast = dates.map((date, index) => {
      const max = Number(daily.temperature_2m_max?.[index] ?? 0), min = Number(daily.temperature_2m_min?.[index] ?? 0);
      const rain = Number(daily.precipitation_probability_max?.[index] ?? 0), precip = Number(daily.precipitation_sum?.[index] ?? 0);
      const et0 = Number(daily.et0_fao_evapotranspiration?.[index] ?? 0), wind = Number(daily.wind_speed_10m_max?.[index] ?? 0);
      const humidity = Number(daily.relative_humidity_2m_mean?.[index] ?? 0);
      const gdd = Math.max(0, (max + min) / 2 - 10);
      const diseaseRisk = humidity >= 85 && precip >= 1 && max >= 18 && min <= 30 ? "elevated" : humidity >= 75 && precip > 0 ? "moderate" : "low";
      return { date, day: (/* @__PURE__ */ new Date(date + "T12:00:00+02:00")).toLocaleDateString("en", { weekday: "short", timeZone: "Africa/Kigali" }), temperatureMax: max, temperatureMin: min, precipitationProbability: rain, precipitation: precip, et0, windSpeedMax: wind, humidityMean: humidity, weatherCode: daily.weather_code?.[index], condition: describe(daily.weather_code?.[index]), gddBase10C: Number(gdd.toFixed(1)), climateWaterBalanceMm: Number((precip - et0).toFixed(1)), sprayWindow: rain < 20 && wind < 15 ? "potential" : "avoid", diseaseRisk };
    });
    return json({ data: {
      location: { name: place.name, admin1: place.admin1, admin2: place.admin2, country: place.country, latitude: place.latitude, longitude: place.longitude, resolvedName: [place.name, place.admin2, place.admin1].filter(Boolean).join(", ") },
      current: { ...current, condition: describe(current.weather_code) },
      currentTemp: current.temperature_2m,
      humidity: current.relative_humidity_2m,
      condition: describe(current.weather_code),
      forecast,
      daily,
      timezone: raw.timezone,
      source: "Open-Meteo",
      agriculture: { gddBaseTemperatureC: 10, referenceEvapotranspiration: "ET0", daily: forecast.map((day2) => ({ date: day2.date, gdd: day2.gddBase10C, et0Mm: day2.et0, rainfallMm: day2.precipitation, climateWaterBalanceMm: day2.climateWaterBalanceMm, sprayWindow: day2.sprayWindow, diseaseRisk: day2.diseaseRisk })), note: "GDD uses a 10\xB0C reference base. Crop-specific water use requires the crop coefficient (Kc); climate water balance is rainfall minus reference ET0, not measured soil moisture." }
    } });
  }
  if (match.group === "operations" && resource === "assistant") {
    if (method === "GET" && action === "history") {
      const rows = await env.DB.prepare("SELECT id,role,content,conversation_id,created_at AS createdAt FROM assistant_turns WHERE user_id=? ORDER BY created_at ASC LIMIT 200").bind(user.id).all();
      return json(rows.results || []);
    }
    if (method === "DELETE" && action === "history") {
      await env.DB.prepare("DELETE FROM assistant_turns WHERE user_id=?").bind(user.id).run();
      return json({ deleted: true });
    }
    if (method === "POST" && !action) {
      const prompt = String(payload.message || payload.prompt || payload.question || "").trim();
      if (!prompt) return fail("Message is required.");
      if (prompt.length > 8e3) return fail("Please keep each question under 8,000 characters.", 413);
      const conversationId = String(payload.conversationId || uid()).slice(0, 100);
      const history = await env.DB.prepare("SELECT role,content FROM assistant_turns WHERE user_id=? AND conversation_id=? ORDER BY created_at DESC LIMIT 15").bind(user.id, conversationId).all();
      const messages = [...(history.results || []).reverse().map((x) => ({ role: x.role, content: x.content })), { role: "user", content: prompt }];
      let generated;
      try {
        generated = await generateAHubAssistantResponse(env, messages);
      } catch (error) {
        console.error("AHub assistant generation failed:", String(error?.message || error));
        return fail("AHub AI is temporarily busy. Your question has not been lost; please wait a moment and try again.", 503);
      }
      const text = generated.text;
      await env.DB.batch([
        env.DB.prepare("INSERT INTO assistant_turns(id,user_id,role,content,conversation_id) VALUES(?,?,'user',?,?)").bind(uid(), user.id, prompt, conversationId),
        env.DB.prepare("INSERT INTO assistant_turns(id,user_id,role,content,conversation_id) VALUES(?,?,'assistant',?,?)").bind(uid(), user.id, text, conversationId)
      ]);
      return json({ message: text, reply: text, conversationId, provider: generated.provider });
    }
  }
  if (match.group === "nsg" && resource === "overview" && method === "GET") {
    const [users, cases, incidents, sessions] = await Promise.all([
      env.DB.prepare("SELECT COUNT(*) n FROM users").first(),
      env.DB.prepare("SELECT COUNT(*) n FROM veterinary_cases").first(),
      env.DB.prepare("SELECT COUNT(*) n FROM incidents WHERE status!='resolved'").first(),
      env.DB.prepare("SELECT COUNT(*) n FROM sessions WHERE status='active' AND expires_at>?").bind(stamp()).first()
    ]);
    return json({ users: users?.n || 0, openCases: cases?.n || 0, openIncidents: incidents?.n || 0, activeSessions: sessions?.n || 0 });
  }
  if (match.group === "nsg" && resource === "users") {
    if (method === "GET") {
      const rows = await env.DB.prepare("SELECT id,full_name AS fullName,email,phone,portal,role,status,region_scope AS regionScope,province,district,sector,created_at AS createdAt FROM users ORDER BY created_at DESC LIMIT 500").all();
      return json({ data: rows.results || [] });
    }
    if (method === "PATCH" && id2 && action === "status") {
      const status = String(payload.status || "");
      if (!["active", "suspended", "rejected"].includes(status)) return fail("Invalid account status.");
      await env.DB.prepare("UPDATE users SET status=?,token_version=token_version+1,updated_at=? WHERE id=?").bind(status, stamp(), id2).run();
      if (status !== "active") await env.DB.prepare("UPDATE sessions SET status='revoked',revoked_at=? WHERE user_id=? AND status='active'").bind(stamp(), id2).run();
      return json({ id: id2, status });
    }
  }
  if (match.group === "nsg" && resource === "sessions") {
    if (method === "GET") {
      const rows = await env.DB.prepare("SELECT s.id AS sessionId,s.user_id AS userId,s.status,s.expires_at AS expiresAt,u.email,u.full_name AS fullName,u.portal FROM sessions s JOIN users u ON u.id=s.user_id ORDER BY s.created_at DESC LIMIT 500").all();
      return json({ data: rows.results || [] });
    }
    if (method === "POST" && id2 && action === "revoke") {
      await env.DB.prepare("UPDATE sessions SET status='revoked',revoked_at=? WHERE id=?").bind(stamp(), id2).run();
      return json({ revoked: true });
    }
  }
  if (match.group === "nsg" && resource === "audit-logs" && method === "GET") {
    const rows = await env.DB.prepare("SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 500").all();
    return json({ data: rows.results || [] });
  }
  if ((match.group === "governance" || match.group === "workflows") && resource === "veterinary/cases") {
    if (method === "GET" && !id2) {
      const sql = user.portal === "farmer" ? "SELECT * FROM veterinary_cases WHERE farmer_id=? ORDER BY created_at DESC LIMIT 100" : "SELECT * FROM veterinary_cases WHERE (?='rab' OR (?='province' AND province=?) OR (?='district' AND province=? AND district=?) OR (?='sector' AND province=? AND district=? AND sector=?)) ORDER BY created_at DESC LIMIT 200";
      const stmt = user.portal === "farmer" ? env.DB.prepare(sql).bind(user.id) : env.DB.prepare(sql).bind(user.portal, user.portal, user.province, user.portal, user.province, user.district, user.portal, user.province, user.district, user.sector);
      const rows = await stmt.all();
      return json({ data: (rows.results || []).map((x) => ({ ...x, ...parse2(x.data_json) })) });
    }
    if (method === "POST" && !id2) {
      if (user.portal !== "farmer") return fail("Only farmers can open a veterinary case.", 403);
      if (!payload.title || !payload.description) return fail("Title and description are required.");
      const caseId = uid(), time = stamp();
      await env.DB.prepare("INSERT INTO veterinary_cases(id,farmer_id,production_unit_id,province,district,sector,status,severity,data_json,created_at,updated_at) VALUES(?,?,?,?,?,?,'open',?,?,?,?)").bind(caseId, user.id, payload.productionUnitId || null, user.province || "", user.district || "", user.sector || "", payload.severity || "normal", JSON.stringify({ ...payload, history: [{ action: "created", actorId: user.id, at: time }] }), time, time).run();
      return json({ data: { id: caseId, ...payload, status: "open", farmerId: user.id } }, 201);
    }
    if (method === "PATCH" && id2) {
      if (!officer.includes(user.portal)) return fail("Only veterinary officers can update cases.", 403);
      const current = await env.DB.prepare("SELECT * FROM veterinary_cases WHERE id=?").bind(id2).first();
      if (!current || !inScope(user, current)) return fail("Case not found.", 404);
      const data = parse2(current.data_json), next = { ...data, ...payload, history: [...data.history || [], { action: "updated", actorId: user.id, at: stamp(), note: payload.note || "" }] };
      await env.DB.prepare("UPDATE veterinary_cases SET status=?,assigned_officer_id=?,data_json=?,updated_at=? WHERE id=?").bind(payload.status || current.status, payload.assignedOfficerId || current.assigned_officer_id, JSON.stringify(next), stamp(), id2).run();
      return json({ data: { ...current, ...next, status: payload.status || current.status } });
    }
  }
  if (match.group === "learning" && resource === "courses" && method === "GET" && !id2) {
    const rows = await env.DB.prepare("SELECT * FROM learning_courses WHERE status='published' OR owner_id=? ORDER BY created_at DESC").bind(user.id).all();
    return json({ data: (rows.results || []).map((x) => ({ ...x, ...parse2(x.data_json) })) });
  }
  if (match.group === "learning" && resource === "courses" && method === "POST") {
    if (user.portal !== "sector") return fail("Only sector officers can create courses.", 403);
    const courseId = uid(), time = stamp();
    await env.DB.prepare("INSERT INTO learning_courses(id,owner_id,owner_sector_id,title,code,status,data_json,created_at,updated_at) VALUES(?,?,?,?,?,'draft',?,?,?)").bind(courseId, user.id, user.sector || user.region_scope, payload.title || "Untitled course", payload.code || courseId, JSON.stringify(payload), time, time).run();
    return json({ data: { id: courseId, ...payload, status: "draft" } }, 201);
  }
  if (method === "GET") {
    if (domain === "notifications") {
      const rows = await env.DB.prepare("SELECT * FROM notifications WHERE user_id=? ORDER BY created_at DESC LIMIT 100").bind(user.id).all();
      return json({ data: rows.results || [] });
    }
  }
  if (match.group === "workflows" && resource === "market/demand") {
    if (method === "POST" && !id2 && user.portal === "customer") {
      if (!String(payload.title || "").trim()) return fail("Demand title is required.");
      const key2 = uid(), time = stamp();
      await env.DB.prepare("INSERT INTO demand_requests(id,customer_id,status,data_json,created_at,updated_at) VALUES(?,?,'open',?,?,?)").bind(key2, user.id, JSON.stringify(payload), time, time).run();
      return json({ data: { id: key2, customerId: user.id, status: "open", ...payload, createdAt: time } }, 201);
    }
    if (method === "GET" && !id2) {
      const rows = user.portal === "customer" ? await env.DB.prepare("SELECT * FROM demand_requests WHERE customer_id=? ORDER BY created_at DESC").bind(user.id).all() : await env.DB.prepare("SELECT * FROM demand_requests WHERE status='open' ORDER BY created_at DESC LIMIT 200").all();
      return json({ data: (rows.results || []).map((x) => ({ ...x, ...parse2(x.data_json) })) });
    }
    if (id2 && action === "interest" && method === "POST" && user.portal === "farmer") {
      const row = await env.DB.prepare("SELECT * FROM demand_requests WHERE id=? AND status='open'").bind(id2).first();
      if (!row) return fail("Open demand request not found.", 404);
      await env.DB.prepare("INSERT INTO app_events(id,domain,record_id,actor_id,action,data_json) VALUES(?,'demand_interest',?,?,'interest',?)").bind(uid(), id2, user.id, JSON.stringify(payload)).run();
      return json({ data: { requestId: id2, farmerId: user.id, interested: true } }, 201);
    }
    if (id2 && action === "status" && method === "PATCH" && user.portal === "customer") {
      const row = await env.DB.prepare("SELECT * FROM demand_requests WHERE id=? AND customer_id=?").bind(id2, user.id).first();
      if (!row) return fail("Demand request not found.", 404);
      const status = String(payload.status || "");
      if (!["open", "closed", "fulfilled", "cancelled"].includes(status)) return fail("Invalid demand status.");
      await env.DB.prepare("UPDATE demand_requests SET status=?,updated_at=? WHERE id=?").bind(status, stamp(), id2).run();
      return json({ data: { id: id2, status } });
    }
  }
  if (match.group === "workflows" && resource === "prices") {
    if (method === "GET") {
      const rows = await env.DB.prepare("SELECT * FROM app_records WHERE domain='official_prices' AND deleted_at IS NULL ORDER BY created_at DESC LIMIT 300").all();
      return json({ data: (rows.results || []).map((x) => ({ id: x.id, ...parse2(x.data_json), status: x.status })) });
    }
    if (method === "POST" && user.portal === "rab") {
      const key2 = uid(), time = stamp();
      await env.DB.prepare("INSERT INTO app_records(id,domain,owner_id,status,data_json,created_at,updated_at) VALUES(?,'official_prices',?,'published',?,?,?)").bind(key2, user.id, JSON.stringify(payload), time, time).run();
      return json({ data: { id: key2, ...payload, status: "published" } }, 201);
    }
    if (id2 && method === "PATCH" && user.portal === "rab") {
      const row = await env.DB.prepare("SELECT * FROM app_records WHERE id=? AND domain='official_prices'").bind(id2).first();
      if (!row) return fail("Price record not found.", 404);
      const next = { ...parse2(row.data_json), ...payload };
      await env.DB.prepare("UPDATE app_records SET data_json=?,updated_at=? WHERE id=?").bind(JSON.stringify(next), stamp(), id2).run();
      return json({ data: { id: id2, ...next } });
    }
  }
  if (match.group === "workflows" && resource === "audit/events" && method === "GET") {
    if (!["nsg", "rab"].includes(user.portal)) return fail("Only NSG and RAB can view audit events.", 403);
    const rows = await env.DB.prepare("SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 500").all();
    return json({ data: rows.results || [] });
  }
  if (match.group === "nsg" && resource === "authentication" && method === "GET") {
    return json({ data: { emailMfaEnabled: false, emailVerificationEnabled: false, paused: true, provider: null, nsgMfaRequired: false, sessionDays: { farmer: 365, customer: 365, official: 7 }, failedLoginLimit: 5, lockoutMinutes: 15 } });
  }
  if (match.group === "nsg" && resource === "system-health" && method === "GET") {
    const db = await env.DB.prepare("SELECT 1 AS ok").first();
    const users = await env.DB.prepare("SELECT COUNT(*) AS n FROM users").first();
    return json({ data: { worker: "online", database: db?.ok === 1 ? "connected" : "disconnected", users: users?.n || 0, checkedAt: stamp() } });
  }
  if (match.group === "nsg" && resource === "reports" && method === "GET") {
    const [users, farms, products, orders, cases, incidents] = await Promise.all([
      env.DB.prepare("SELECT COUNT(*) n FROM users").first(),
      env.DB.prepare("SELECT COUNT(*) n FROM production_units").first(),
      env.DB.prepare("SELECT COUNT(*) n FROM products").first(),
      env.DB.prepare("SELECT COUNT(*) n FROM orders").first(),
      env.DB.prepare("SELECT COUNT(*) n FROM veterinary_cases").first(),
      env.DB.prepare("SELECT COUNT(*) n FROM incidents").first()
    ]);
    return json({ data: { users: users?.n || 0, productionUnits: farms?.n || 0, products: products?.n || 0, orders: orders?.n || 0, veterinaryCases: cases?.n || 0, incidents: incidents?.n || 0, generatedAt: stamp() } });
  }
  if (match.group === "nsg" && resource === "backups") {
    if (method === "GET") {
      const rows = await env.DB.prepare("SELECT * FROM app_records WHERE domain='security_backups' AND deleted_at IS NULL ORDER BY created_at DESC LIMIT 100").all();
      return json({ data: (rows.results || []).map((x) => ({ id: x.id, ...parse2(x.data_json), createdAt: x.created_at, status: x.status })) });
    }
    if (method === "POST") {
      const key2 = uid(), time = stamp();
      await env.DB.prepare("INSERT INTO app_records(id,domain,owner_id,status,data_json,created_at,updated_at) VALUES(?,'security_backups',?,'requested',?,?,?)").bind(key2, user.id, JSON.stringify({ type: payload.type || "metadata", note: payload.note || "", message: "Backup request recorded; database export is handled by Cloudflare D1 backup services." }), time, time).run();
      return json({ data: { id: key2, status: "requested", createdAt: time } }, 201);
    }
  }
  if (match.group === "learning" && resource === "notifications" && method === "GET" && user.portal === "farmer") {
    const rows = await env.DB.prepare("SELECT * FROM learning_notifications WHERE user_id=? ORDER BY created_at DESC LIMIT 100").bind(user.id).all();
    return json({ data: (rows.results || []).map((x) => ({ ...x, ...parse2(x.data_json) })) });
  }
  if (match.group === "sector") {
    if (resource === "overview" && method === "GET") {
      const usersScope = regionScope(user, "u."), casesScope = regionScope(user, "c.");
      const [farmers, units, cases, products, orders] = await Promise.all([
        env.DB.prepare("SELECT COUNT(*) AS n FROM users u WHERE u.portal='farmer' AND u.status='active' AND " + usersScope.sql).bind(...usersScope.params).first(),
        env.DB.prepare("SELECT COUNT(*) AS n FROM production_units p JOIN users u ON u.id=p.farmer_id WHERE " + usersScope.sql).bind(...usersScope.params).first(),
        env.DB.prepare("SELECT COUNT(*) AS n FROM veterinary_cases c WHERE " + casesScope.sql + " AND c.status NOT IN ('resolved','closed')").bind(...casesScope.params).first(),
        env.DB.prepare("SELECT COUNT(*) AS n FROM products p JOIN users u ON u.id=p.farmer_id WHERE " + usersScope.sql + " AND p.status IN ('active','available')").bind(...usersScope.params).first(),
        env.DB.prepare("SELECT COUNT(*) AS n FROM orders o JOIN users u ON u.id=o.farmer_id WHERE " + usersScope.sql + " AND o.status NOT IN ('completed','cancelled')").bind(...usersScope.params).first()
      ]);
      return json({ data: { farmers: farmers?.n || 0, productionUnits: units?.n || 0, openVeterinaryCases: cases?.n || 0, activeProducts: products?.n || 0, openOrders: orders?.n || 0, province: user.province || null, district: user.district || null, sector: user.sector || null, scope: user.portal } });
    }
    if (resource === "farmers" && method === "GET" && !id2) {
      const scoped = regionScope(user);
      const rows = await env.DB.prepare("SELECT id,full_name AS fullName,email,phone,province,district,sector,organization FROM users WHERE portal='farmer' AND status='active' AND " + scoped.sql + " ORDER BY full_name LIMIT 1000").bind(...scoped.params).all();
      return json({ data: rows.results || [] });
    }
    if (resource === "farmers" && id2 && action === "production-units" && method === "GET") {
      const scoped = regionScope(user);
      const farmer = await env.DB.prepare("SELECT id FROM users WHERE id=? AND portal='farmer' AND " + scoped.sql).bind(id2, ...scoped.params).first();
      if (!farmer) return fail("Farmer not found in your jurisdiction.", 404);
      const rows = await env.DB.prepare("SELECT * FROM production_units WHERE farmer_id=? ORDER BY created_at DESC").bind(id2).all();
      return json({ data: rows.results || [] });
    }
    if (resource === "crop-plots" && method === "GET") {
      const scoped = regionScope(user, "u.");
      const rows = await env.DB.prepare("SELECT c.*,p.name AS unit_name,p.farmer_id,u.full_name AS farmer_name FROM crops c JOIN production_units p ON p.id=c.production_unit_id JOIN users u ON u.id=p.farmer_id WHERE " + scoped.sql + " ORDER BY c.planted_at DESC LIMIT 1000").bind(...scoped.params).all();
      return json({ data: rows.results || [] });
    }
    if (resource === "livestock-units" && method === "GET") {
      const scoped = regionScope(user, "u.");
      const rows = await env.DB.prepare("SELECT l.*,p.name AS unit_name,p.farmer_id,u.full_name AS farmer_name FROM livestock l JOIN production_units p ON p.id=l.production_unit_id JOIN users u ON u.id=p.farmer_id WHERE " + scoped.sql + " ORDER BY l.acquired_at DESC LIMIT 1000").bind(...scoped.params).all();
      return json({ data: rows.results || [] });
    }
    if (resource === "reports" && method === "GET" && action === "crops") {
      const row = await env.DB.prepare("SELECT COUNT(*) AS total,COUNT(DISTINCT p.farmer_id) AS farmers FROM crops c JOIN production_units p ON p.id=c.production_unit_id JOIN users u ON u.id=p.farmer_id WHERE u.province=? AND u.district=? AND u.sector=?").bind(user.province || "", user.district || "", user.sector || "").first();
      return json({ data: row || { total: 0, farmers: 0 } });
    }
    if (resource === "reports" && method === "GET" && action === "livestock") {
      const row = await env.DB.prepare("SELECT COUNT(*) AS groups,COALESCE(SUM(l.quantity),0) AS animals FROM livestock l JOIN production_units p ON p.id=l.production_unit_id JOIN users u ON u.id=p.farmer_id WHERE u.province=? AND u.district=? AND u.sector=?").bind(user.province || "", user.district || "", user.sector || "").first();
      return json({ data: row || { groups: 0, animals: 0 } });
    }
    if (resource === "inspections") {
      if (method === "GET") {
        const rows = await env.DB.prepare("SELECT * FROM app_records WHERE domain='sector_inspections' AND province=? AND district=? AND sector=? AND deleted_at IS NULL ORDER BY created_at DESC").bind(user.province || "", user.district || "", user.sector || "").all();
        return json({ data: (rows.results || []).map((x) => ({ id: x.id, ...parse2(x.data_json), status: x.status })) });
      }
      if (method === "POST" && ["sector", "district", "province", "rab"].includes(user.portal)) {
        const key2 = uid(), time = stamp();
        await env.DB.prepare("INSERT INTO app_records(id,domain,owner_id,province,district,sector,status,data_json,created_at,updated_at) VALUES(?,'sector_inspections',?,?,?,?,?,?,?,?)").bind(key2, user.id, user.province || "", user.district || "", user.sector || "", payload.status || "scheduled", JSON.stringify(payload), time, time).run();
        return json({ data: { id: key2, ...payload } }, 201);
      }
      if (id2 && method === "PATCH") {
        const row = await env.DB.prepare("SELECT * FROM app_records WHERE id=? AND domain='sector_inspections'").bind(id2).first();
        if (!row || !inScope(user, row)) return fail("Inspection not found.", 404);
        const next = { ...parse2(row.data_json), ...payload };
        await env.DB.prepare("UPDATE app_records SET status=?,data_json=?,updated_at=? WHERE id=?").bind(payload.status || row.status, JSON.stringify(next), stamp(), id2).run();
        return json({ data: { id: id2, ...next } });
      }
    }
  }
  if ((match.group === "governance" || match.group === "workflows") && resource === "veterinary/cases" && id2 && action === "visits" && method === "POST" && user.portal === "farmer") {
    const row = await env.DB.prepare("SELECT * FROM veterinary_cases WHERE id=? AND farmer_id=?").bind(id2, user.id).first();
    if (!row) return fail("Veterinary case not found.", 404);
    const visitId = uid(), time = stamp();
    await env.DB.prepare("INSERT INTO vet_visit_requests(id,case_id,farmer_id,status,data_json,created_at,updated_at) VALUES(?,?,?,'pending',?,?,?)").bind(visitId, id2, user.id, JSON.stringify(payload), time, time).run();
    return json({ data: { id: visitId, caseId: id2, farmerId: user.id, status: "pending", ...payload } }, 201);
  }
  if (match.group === "workflows" && resource === "veterinary/visits") {
    if (method === "GET") {
      const rows = user.portal === "farmer" ? await env.DB.prepare("SELECT * FROM vet_visit_requests WHERE farmer_id=? ORDER BY created_at DESC").bind(user.id).all() : await env.DB.prepare("SELECT v.* FROM vet_visit_requests v JOIN veterinary_cases c ON c.id=v.case_id WHERE c.province=? AND c.district=? AND c.sector=? ORDER BY v.created_at DESC").bind(user.province || "", user.district || "", user.sector || "").all();
      return json({ data: (rows.results || []).map((x) => ({ ...x, ...parse2(x.data_json) })) });
    }
    if (id2 && method === "PATCH" && ["sector", "district", "province", "rab"].includes(user.portal)) {
      const row = await env.DB.prepare("SELECT v.*,c.province,c.district,c.sector FROM vet_visit_requests v JOIN veterinary_cases c ON c.id=v.case_id WHERE v.id=?").bind(id2).first();
      if (!row || !inScope(user, row)) return fail("Visit request not found.", 404);
      const next = { ...parse2(row.data_json), ...payload };
      await env.DB.prepare("UPDATE vet_visit_requests SET status=?,officer_id=?,data_json=?,updated_at=? WHERE id=?").bind(payload.status || row.status, user.id, JSON.stringify(next), stamp(), id2).run();
      return json({ data: { id: id2, status: payload.status || row.status, ...next } });
    }
  }
  if (match.group === "governance" && resource === "audit-events" && method === "GET") {
    const rows = await env.DB.prepare("SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 500").all();
    return json({ data: rows.results || [] });
  }
  if (match.group === "learning") {
    if (resource === "courses") {
      if (method === "GET" && !id2) {
        const rows = await env.DB.prepare("SELECT * FROM learning_courses WHERE status='published' OR owner_id=? ORDER BY created_at DESC LIMIT 200").bind(user.id).all();
        return json({ data: (rows.results || []).map((x) => ({ ...x, ...parse2(x.data_json) })) });
      }
      if (id2 && method === "GET") {
        const row = await env.DB.prepare("SELECT * FROM learning_courses WHERE id=?").bind(id2).first();
        if (!row) return fail("Course not found.", 404);
        if (row.status !== "published" && row.owner_id !== user.id && user.portal !== "rab") return fail("Course not found.", 404);
        return json({ data: { ...row, ...parse2(row.data_json) } });
      }
      if (method === "POST" && !id2 && user.portal === "sector") {
        if (!payload.title) return fail("Course title is required.");
        const courseId = uid(), time = stamp();
        await env.DB.prepare("INSERT INTO learning_courses(id,owner_id,owner_sector_id,title,code,status,data_json,created_at,updated_at) VALUES(?,?,?,?,?,'draft',?,?,?)").bind(courseId, user.id, user.sector || user.region_scope, payload.title, payload.code || courseId, JSON.stringify(payload), time, time).run();
        return json({ data: { id: courseId, ...payload, status: "draft" } }, 201);
      }
      if (id2 && method === "PATCH" && user.portal === "sector") {
        const row = await env.DB.prepare("SELECT * FROM learning_courses WHERE id=? AND owner_id=?").bind(id2, user.id).first();
        if (!row) return fail("Course not found.", 404);
        const next = { ...parse2(row.data_json), ...payload };
        await env.DB.prepare("UPDATE learning_courses SET title=?,code=?,data_json=?,updated_at=? WHERE id=?").bind(payload.title ?? row.title, payload.code ?? row.code, JSON.stringify(next), stamp(), id2).run();
        return json({ data: { id: id2, ...next } });
      }
      if (id2 && action === "submit-review" && method === "POST" && user.portal === "sector") {
        const result = await env.DB.prepare("UPDATE learning_courses SET status='pending_review',updated_at=? WHERE id=? AND owner_id=?").bind(stamp(), id2, user.id).run();
        if (!result.meta?.changes) return fail("Course not found.", 404);
        return json({ data: { id: id2, status: "pending_review" } });
      }
      if (id2 && action === "review" && method === "POST" && user.portal === "rab") {
        const status = payload.decision === "approved" ? "published" : "rejected";
        const result = await env.DB.prepare("UPDATE learning_courses SET status=?,updated_at=? WHERE id=? AND status='pending_review'").bind(status, stamp(), id2).run();
        if (!result.meta?.changes) return fail("Course review request not found.", 404);
        return json({ data: { id: id2, status, reviewNote: payload.note || "" } });
      }
    }
    if (resource === "review-queue" && method === "GET" && user.portal === "rab") {
      const rows = await env.DB.prepare("SELECT * FROM learning_courses WHERE status='pending_review' ORDER BY updated_at ASC").all();
      return json({ data: (rows.results || []).map((x) => ({ ...x, ...parse2(x.data_json) })) });
    }
    if (resource === "assignments") {
      if (method === "POST" && !id2 && user.portal === "sector") {
        if (!payload.title) return fail("Assignment title is required.");
        const key2 = uid(), time = stamp();
        await env.DB.prepare("INSERT INTO learning_assignments(id,owner_id,status,data_json,created_at,updated_at) VALUES(?,?,'published',?,?,?)").bind(key2, user.id, JSON.stringify(payload), time, time).run();
        return json({ data: { id: key2, ...payload, status: "published" } }, 201);
      }
      if (method === "GET" && !id2) {
        const rows = await env.DB.prepare("SELECT * FROM learning_assignments ORDER BY created_at DESC LIMIT 200").all();
        const list = (rows.results || []).filter((x) => user.portal === "sector" ? x.owner_id === user.id : (parse2(x.data_json).farmerIds || []).includes(user.id) || parse2(x.data_json).audience === "all");
        return json({ data: list.map((x) => ({ ...x, ...parse2(x.data_json) })) });
      }
      if (id2 && action === "open" && method === "POST" && user.portal === "farmer") {
        const row = await env.DB.prepare("SELECT * FROM learning_assignments WHERE id=?").bind(id2).first();
        if (!row) return fail("Assignment not found.", 404);
        return json({ data: { ...row, ...parse2(row.data_json) } });
      }
      if (id2 && action === "submissions" && method === "POST" && user.portal === "farmer") {
        const assignment = await env.DB.prepare("SELECT id FROM learning_assignments WHERE id=?").bind(id2).first();
        if (!assignment) return fail("Assignment not found.", 404);
        const key2 = uid(), time = stamp();
        await env.DB.prepare("INSERT INTO learning_submissions(id,user_id,assignment_id,status,data_json,created_at,updated_at) VALUES(?,?,?,'submitted',?,?,?)").bind(key2, user.id, id2, JSON.stringify(payload), time, time).run();
        return json({ data: { id: key2, assignmentId: id2, userId: user.id, status: "submitted", ...payload } }, 201);
      }
    }
    if (resource === "submissions") {
      if (method === "GET") {
        const rows = user.portal === "farmer" ? await env.DB.prepare("SELECT * FROM learning_submissions WHERE user_id=? ORDER BY created_at DESC").bind(user.id).all() : await env.DB.prepare("SELECT s.* FROM learning_submissions s JOIN learning_assignments a ON a.id=s.assignment_id WHERE a.owner_id=? ORDER BY s.created_at DESC").bind(user.id).all();
        return json({ data: (rows.results || []).map((x) => ({ ...x, ...parse2(x.data_json) })) });
      }
      if (id2 && method === "PATCH" && user.portal === "sector") {
        const row = await env.DB.prepare("SELECT s.* FROM learning_submissions s JOIN learning_assignments a ON a.id=s.assignment_id WHERE s.id=? AND a.owner_id=?").bind(id2, user.id).first();
        if (!row) return fail("Submission not found.", 404);
        const next = { ...parse2(row.data_json), ...payload };
        await env.DB.prepare("UPDATE learning_submissions SET status=?,data_json=?,updated_at=? WHERE id=?").bind(payload.status || "graded", JSON.stringify(next), stamp(), id2).run();
        return json({ data: { id: id2, ...next, status: payload.status || "graded" } });
      }
    }
    if (resource === "exams") {
      if (method === "GET" && !id2) {
        const rows = await env.DB.prepare("SELECT * FROM learning_exams WHERE status='published' OR owner_id=? ORDER BY created_at DESC").bind(user.id).all();
        return json({ data: (rows.results || []).map((x) => ({ ...x, ...parse2(x.data_json) })) });
      }
      if (method === "POST" && !id2 && user.portal === "sector") {
        const key2 = uid(), time = stamp();
        await env.DB.prepare("INSERT INTO learning_exams(id,owner_id,status,data_json,created_at,updated_at) VALUES(?,?,'draft',?,?,?)").bind(key2, user.id, JSON.stringify(payload), time, time).run();
        return json({ data: { id: key2, ...payload, status: "draft" } }, 201);
      }
      if (id2 && action === "submit-review" && method === "POST" && user.portal === "sector") {
        const result = await env.DB.prepare("UPDATE learning_exams SET status='pending_review',updated_at=? WHERE id=? AND owner_id=?").bind(stamp(), id2, user.id).run();
        if (!result.meta?.changes) return fail("Exam not found.", 404);
        return json({ data: { id: id2, status: "pending_review" } });
      }
      if (id2 && action === "review" && method === "POST" && user.portal === "rab") {
        const status = payload.decision === "approved" ? "published" : "rejected";
        const result = await env.DB.prepare("UPDATE learning_exams SET status=?,updated_at=? WHERE id=? AND status='pending_review'").bind(status, stamp(), id2).run();
        if (!result.meta?.changes) return fail("Exam review request not found.", 404);
        return json({ data: { id: id2, status } });
      }
      if (id2 && action === "start" && method === "POST" && user.portal === "farmer") {
        const exam = await env.DB.prepare("SELECT * FROM learning_exams WHERE id=? AND status='published'").bind(id2).first();
        if (!exam) return fail("Published exam not found.", 404);
        const attemptId = uid(), time = stamp();
        await env.DB.prepare("INSERT INTO learning_attempts(id,user_id,exam_id,status,data_json,created_at,updated_at) VALUES(?,?,?,'in_progress','{}',?,?)").bind(attemptId, user.id, id2, time, time).run();
        return json({ data: { id: attemptId, examId: id2, status: "in_progress" } }, 201);
      }
    }
    if (resource === "attempts") {
      if (method === "GET") {
        const rows = user.portal === "farmer" ? await env.DB.prepare("SELECT * FROM learning_attempts WHERE user_id=? ORDER BY created_at DESC").bind(user.id).all() : await env.DB.prepare("SELECT t.* FROM learning_attempts t JOIN learning_exams e ON e.id=t.exam_id WHERE e.owner_id=? ORDER BY t.created_at DESC").bind(user.id).all();
        return json({ data: (rows.results || []).map((x) => ({ ...x, ...parse2(x.data_json) })) });
      }
      if (id2 && action === "answers" && method === "PUT" && user.portal === "farmer") {
        const row = await env.DB.prepare("SELECT * FROM learning_attempts WHERE id=? AND user_id=? AND status='in_progress'").bind(id2, user.id).first();
        if (!row) return fail("Active attempt not found.", 404);
        const next = { ...parse2(row.data_json), answers: payload.answers ?? payload };
        await env.DB.prepare("UPDATE learning_attempts SET data_json=?,updated_at=? WHERE id=?").bind(JSON.stringify(next), stamp(), id2).run();
        return json({ data: { id: id2, ...next, status: "in_progress" } });
      }
      if (id2 && action === "submit" && method === "POST" && user.portal === "farmer") {
        const result = await env.DB.prepare("UPDATE learning_attempts SET status='submitted',updated_at=? WHERE id=? AND user_id=? AND status='in_progress'").bind(stamp(), id2, user.id).run();
        if (!result.meta?.changes) return fail("Active attempt not found.", 404);
        return json({ data: { id: id2, status: "submitted" } });
      }
      if (id2 && action === "grade" && method === "PATCH" && user.portal === "sector") {
        const row = await env.DB.prepare("SELECT t.* FROM learning_attempts t JOIN learning_exams e ON e.id=t.exam_id WHERE t.id=? AND e.owner_id=?").bind(id2, user.id).first();
        if (!row) return fail("Attempt not found.", 404);
        const next = { ...parse2(row.data_json), grade: payload.grade, feedback: payload.feedback || "" };
        await env.DB.prepare("UPDATE learning_attempts SET status='graded',data_json=?,updated_at=? WHERE id=?").bind(JSON.stringify(next), stamp(), id2).run();
        return json({ data: { id: id2, ...next, status: "graded" } });
      }
    }
    if (resource === "practice-reports") {
      if (method === "POST" && user.portal === "farmer") {
        const key2 = uid(), time = stamp();
        await env.DB.prepare("INSERT INTO app_records(id,domain,owner_id,province,district,sector,status,data_json,created_at,updated_at) VALUES(?,'practice_reports',?,?,?,?,'submitted',?,?,?)").bind(key2, user.id, user.province || "", user.district || "", user.sector || "", JSON.stringify(payload), time, time).run();
        return json({ data: { id: key2, ...payload, status: "submitted" } }, 201);
      }
      if (method === "DELETE" && id2) {
        await env.DB.prepare("UPDATE app_records SET deleted_at=? WHERE id=? AND domain='practice_reports' AND owner_id=?").bind(stamp(), id2, user.id).run();
        return json({ data: { deleted: true } });
      }
    }
  }
  if (match.group === "weather_agriculture") {
    if (user.portal !== "farmer") return fail("Agriculture weather is available in the Farmer Portal only.", 403);
    if (!env.WEATHERAPI_KEY) return fail("WeatherAPI is not configured on the AHub Worker.", 503);
    const lat = Number(url.searchParams.get("lat")), lon = Number(url.searchParams.get("lon"));
    if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lon) || lon < -180 || lon > 180) return fail("Enter valid field latitude and longitude coordinates.");
    const crop = String(url.searchParams.get("crop") || "maize").toLowerCase();
    const crops = /* @__PURE__ */ new Set(["wheat", "barley", "maize", "corn", "soybean", "potato", "rice", "cotton", "tomato", "sunflower", "grape", "none"]);
    if (!crops.has(crop)) return fail("Choose a supported crop type.");
    const days = Number(url.searchParams.get("days") || 7);
    if (!Number.isInteger(days) || days < 1 || days > 14) return fail("Forecast days must be between 1 and 14.");
    const seasonStart = String(url.searchParams.get("season_start") || "");
    if (seasonStart && !/^\d{4}-\d{2}-\d{2}$/.test(seasonStart)) return fail("Season start must use YYYY-MM-DD.");
    if (seasonStart) {
      const parsed = /* @__PURE__ */ new Date(seasonStart + "T00:00:00Z"), today = /* @__PURE__ */ new Date();
      today.setUTCHours(0, 0, 0, 0);
      const age = (today.getTime() - parsed.getTime()) / 864e5;
      if (!Number.isFinite(parsed.getTime()) || age < 1 || age > 366) return fail("Season start must be within the previous 366 days and before today.");
    }
    const params = new URLSearchParams({ key: env.WEATHERAPI_KEY, q: lat + "," + lon, days: String(days), crop });
    if (seasonStart) params.set("season_start", seasonStart);
    const upstream = await fetch("https://api.weatherapi.com/v1/agriculture.json?" + params.toString());
    const result = await upstream.json().catch(() => ({}));
    if (!upstream.ok || result.error) {
      const code = result.error?.code;
      if (code === 2009) return fail("WeatherAPI Agriculture requires a Business plan or above. Upgrade the WeatherAPI subscription to enable these indicators.", 402);
      if (code === 1002) return fail("The WeatherAPI key is invalid. Replace the WEATHERAPI_KEY Worker secret.", 503);
      return fail(result.error?.message || "Agriculture weather is temporarily unavailable.", 502);
    }
    return json({ data: result, source: "WeatherAPI" });
  }
  if (match.group === "weather_history") {
    if (user.portal !== "farmer") return fail("Historical weather is available in the Farmer Portal only.", 403);
    if (!env.WEATHERAPI_KEY) return fail("WeatherAPI is not configured on the AHub Worker.", 503);
    const lat = Number(url.searchParams.get("lat")), lon = Number(url.searchParams.get("lon"));
    if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lon) || lon < -180 || lon > 180) return fail("Enter valid field GPS coordinates.");
    const start = String(url.searchParams.get("start") || ""), end = String(url.searchParams.get("end") || "");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || !/^\d{4}-\d{2}-\d{2}$/.test(end)) return fail("Choose a valid historical start and end date.");
    const from = /* @__PURE__ */ new Date(start + "T00:00:00Z"), to = /* @__PURE__ */ new Date(end + "T00:00:00Z"), today = /* @__PURE__ */ new Date();
    today.setUTCHours(0, 0, 0, 0);
    const span = (to.getTime() - from.getTime()) / 864e5;
    if (!Number.isFinite(from.getTime()) || !Number.isFinite(to.getTime()) || start < "2010-01-01" || span < 0 || span > 365 || to >= today) return fail("Choose a date range from 2010-01-01 through yesterday, no longer than 366 days.");
    const params = new URLSearchParams({ key: env.WEATHERAPI_KEY, q: lat + "," + lon, dt: start, end_dt: end });
    const upstream = await fetch("https://api.weatherapi.com/v1/history.json?" + params.toString());
    const result = await upstream.json().catch(() => ({}));
    if (!upstream.ok || result.error) {
      const code = result.error?.code;
      if (code === 2009) return fail("This historical date range is not included in your WeatherAPI subscription. Full history back to 2010 requires Business or Enterprise access.", 402);
      if (code === 1002) return fail("The WeatherAPI key is invalid. Replace the WEATHERAPI_KEY Worker secret.", 503);
      return fail(result.error?.message || "Historical weather is temporarily unavailable.", 502);
    }
    const forecastdays = result.forecast?.forecastday || [];
    const daily = forecastdays.map((item) => ({ date: item.date, maxtemp_c: item.day?.maxtemp_c, mintemp_c: item.day?.mintemp_c, avgtemp_c: item.day?.avgtemp_c, totalprecip_mm: item.day?.totalprecip_mm, avghumidity: item.day?.avghumidity }));
    const summary = { days: daily.length, rain_mm: daily.reduce((sum, x) => sum + (Number(x.totalprecip_mm) || 0), 0), average_temp_c: daily.length ? daily.reduce((sum, x) => sum + (Number(x.avgtemp_c) || 0), 0) / daily.length : null };
    return json({ data: { location: result.location, summary, daily }, source: "WeatherAPI" });
  }
  if (match.group === "operations" && resource === "dashboard" && method === "GET") {
    if (user.portal === "farmer") {
      const [units2, products2, orders2, tasks, notifications] = await Promise.all([
        env.DB.prepare("SELECT COUNT(*) n FROM production_units WHERE farmer_id=?").bind(user.id).first(),
        env.DB.prepare("SELECT COUNT(*) n FROM products WHERE farmer_id=? AND status IN ('active','available')").bind(user.id).first(),
        env.DB.prepare("SELECT COUNT(*) n FROM orders WHERE farmer_id=? AND status NOT IN ('completed','cancelled')").bind(user.id).first(),
        env.DB.prepare("SELECT COUNT(*) n FROM field_tasks WHERE farmer_id=? AND status IN ('assigned','submitted')").bind(user.id).first(),
        env.DB.prepare("SELECT COUNT(*) n FROM notifications WHERE user_id=? AND read_at IS NULL").bind(user.id).first()
      ]);
      return json({ data: { productionUnits: units2?.n || 0, activeProducts: products2?.n || 0, openOrders: orders2?.n || 0, pendingTasks: tasks?.n || 0, unreadNotifications: notifications?.n || 0 } });
    }
    if (user.portal === "customer") {
      const [orders2, demands, notifications, conversations] = await Promise.all([
        env.DB.prepare("SELECT COUNT(*) n FROM orders WHERE customer_id=? AND status NOT IN ('completed','cancelled')").bind(user.id).first(),
        env.DB.prepare("SELECT COUNT(*) n FROM demand_requests WHERE customer_id=? AND status='open'").bind(user.id).first(),
        env.DB.prepare("SELECT COUNT(*) n FROM notifications WHERE user_id=? AND read_at IS NULL").bind(user.id).first(),
        env.DB.prepare("SELECT COUNT(*) n FROM conversation_members WHERE user_id=?").bind(user.id).first()
      ]);
      return json({ data: { openOrders: orders2?.n || 0, openDemandRequests: demands?.n || 0, unreadNotifications: notifications?.n || 0, conversations: conversations?.n || 0 } });
    }
    const scopedUsers = regionScope(user, "u."), scopedCases = regionScope(user, "c.");
    const [farmers, units, cases, products, orders, announcements] = await Promise.all([
      env.DB.prepare("SELECT COUNT(*) n FROM users u WHERE u.portal='farmer' AND u.status='active' AND " + scopedUsers.sql).bind(...scopedUsers.params).first(),
      env.DB.prepare("SELECT COUNT(*) n FROM production_units p JOIN users u ON u.id=p.farmer_id WHERE " + scopedUsers.sql).bind(...scopedUsers.params).first(),
      env.DB.prepare("SELECT COUNT(*) n FROM veterinary_cases c WHERE " + scopedCases.sql + " AND c.status NOT IN ('completed','resolved','closed')").bind(...scopedCases.params).first(),
      env.DB.prepare("SELECT COUNT(*) n FROM products p JOIN users u ON u.id=p.farmer_id WHERE " + scopedUsers.sql + " AND p.status IN ('active','available')").bind(...scopedUsers.params).first(),
      env.DB.prepare("SELECT COUNT(*) n FROM orders o JOIN users u ON u.id=o.farmer_id WHERE " + scopedUsers.sql + " AND o.status NOT IN ('completed','cancelled')").bind(...scopedUsers.params).first(),
      env.DB.prepare("SELECT COUNT(*) n FROM announcements a WHERE a.status='published'").first()
    ]);
    return json({ data: { scope: user.portal, farmers: farmers?.n || 0, productionUnits: units?.n || 0, openVeterinaryCases: cases?.n || 0, activeProducts: products?.n || 0, openOrders: orders?.n || 0, publishedAnnouncements: announcements?.n || 0, province: user.province || null, district: user.district || null, sector: user.sector || null } });
  }
  if (match.group === "operations" && resource === "tasks") {
    if (method === "GET") {
      const rows = user.portal === "farmer" ? await env.DB.prepare("SELECT * FROM field_tasks WHERE farmer_id=? ORDER BY created_at DESC").bind(user.id).all() : await env.DB.prepare("SELECT t.*,u.full_name AS farmer_name FROM field_tasks t JOIN users u ON u.id=t.farmer_id WHERE u.province=? AND u.district=? AND u.sector=? ORDER BY t.created_at DESC").bind(user.province || "", user.district || "", user.sector || "").all();
      return json({ data: (rows.results || []).map((x) => ({ ...x, ...parse2(x.data_json) })) });
    }
    if (method === "POST" && user.portal === "sector") {
      const farmer = await env.DB.prepare("SELECT id FROM users WHERE id=? AND portal='farmer' AND status='active' AND province=? AND district=? AND sector=?").bind(payload.farmerId, user.province || "", user.district || "", user.sector || "").first();
      if (!farmer || !payload.title) return fail("Select an active farmer in your sector and provide a task title.");
      const key2 = uid(), time = stamp();
      await env.DB.prepare("INSERT INTO field_tasks(id,farmer_id,sector_id,status,data_json,created_at,updated_at) VALUES(?,?,?,'assigned',?,?,?)").bind(key2, farmer.id, user.sector || "", JSON.stringify(payload), time, time).run();
      await env.DB.prepare("INSERT INTO notifications(id,user_id,type,payload_json,created_at) VALUES(?,?,'task',?,?)").bind(uid(), farmer.id, JSON.stringify({ title: "New farm task", message: payload.title, taskId: key2 }), time).run();
      await notifyUserDevices(env, farmer.id, { title: "New farm task", body: payload.title, url: "/farmer/tasks", tag: "task-" + key2 });
      return json({ data: { id: key2, farmerId: farmer.id, status: "assigned", ...payload } }, 201);
    }
    if (id2 && action === "complete" && method === "PATCH" && user.portal === "farmer") {
      const result = await env.DB.prepare("UPDATE field_tasks SET status='submitted',data_json=?,updated_at=? WHERE id=? AND farmer_id=? AND status='assigned'").bind(JSON.stringify({ ...payload, completionNote: payload.note || "" }), stamp(), id2, user.id).run();
      if (!result.meta?.changes) return fail("Assigned task not found.", 404);
      return json({ data: { id: id2, status: "submitted" } });
    }
    if (id2 && action === "snooze" && method === "PATCH" && user.portal === "farmer") {
      if (!payload.until || new Date(payload.until) <= /* @__PURE__ */ new Date()) return fail("Choose a future reminder time.");
      const row = await env.DB.prepare("SELECT * FROM field_tasks WHERE id=? AND farmer_id=?").bind(id2, user.id).first();
      if (!row) return fail("Assigned task not found.", 404);
      const next = { ...parse2(row.data_json), snoozedUntil: payload.until };
      await env.DB.prepare("UPDATE field_tasks SET data_json=?,updated_at=? WHERE id=?").bind(JSON.stringify(next), stamp(), id2).run();
      return json({ data: { id: id2, ...next } });
    }
    if (id2 && action === "review" && method === "PATCH" && user.portal === "sector") {
      const row = await env.DB.prepare("SELECT t.* FROM field_tasks t JOIN users u ON u.id=t.farmer_id WHERE t.id=? AND u.province=? AND u.district=? AND u.sector=? AND t.status='submitted'").bind(id2, user.province || "", user.district || "", user.sector || "").first();
      if (!row) return fail("Submitted task not found.", 404);
      if (!["approved", "returned"].includes(payload.decision)) return fail("Decision must be approved or returned.");
      const next = { ...parse2(row.data_json), reviewNote: payload.note || "", reviewedBy: user.id };
      await env.DB.prepare("UPDATE field_tasks SET status=?,data_json=?,updated_at=? WHERE id=?").bind(payload.decision, JSON.stringify(next), stamp(), id2).run();
      await env.DB.prepare("INSERT INTO notifications(id,user_id,type,payload_json) VALUES(?,?,'task',?)").bind(uid(), row.farmer_id, JSON.stringify({ title: "Farm task reviewed", message: payload.decision, taskId: id2 })).run();
      await notifyUserDevices(env, row.farmer_id, { title: "Farm task reviewed", body: "Your task was " + payload.decision, url: "/farmer/tasks", tag: "task-review-" + id2 });
      return json({ data: { id: id2, status: payload.decision, ...next } });
    }
  }
  if (match.group === "operations" && resource === "vet-visits") {
    if (method === "GET") {
      const rows = user.portal === "farmer" ? await env.DB.prepare("SELECT * FROM veterinary_visits WHERE farmer_id=? ORDER BY created_at DESC").bind(user.id).all() : await env.DB.prepare("SELECT v.* FROM veterinary_visits v JOIN users u ON u.id=v.farmer_id WHERE u.province=? AND u.district=? AND u.sector=? ORDER BY v.created_at DESC").bind(user.province || "", user.district || "", user.sector || "").all();
      return json({ data: rows.results || [] });
    }
    if (method === "POST" && user.portal === "farmer") {
      const key2 = uid(), time = stamp();
      await env.DB.prepare("INSERT INTO veterinary_visits(id,farmer_id,production_unit_id,status,notes,created_at,updated_at) VALUES(?,?,?,'requested',?,?,?)").bind(key2, user.id, payload.productionUnitId || null, payload.concern || payload.notes || "", time, time).run();
      return json({ data: { id: key2, farmerId: user.id, status: "requested", ...payload } }, 201);
    }
    if (id2 && method === "PATCH" && ["sector", "district", "province", "rab"].includes(user.portal)) {
      const row = await env.DB.prepare("SELECT v.*,u.province,u.district,u.sector FROM veterinary_visits v JOIN users u ON u.id=v.farmer_id WHERE v.id=?").bind(id2).first();
      if (!row || !inScope(user, row)) return fail("Veterinary visit not found.", 404);
      await env.DB.prepare("UPDATE veterinary_visits SET status=?,vet_id=?,scheduled_at=?,notes=?,updated_at=? WHERE id=?").bind(payload.status || row.status, user.id, payload.scheduledAt || row.scheduled_at, payload.notes || row.notes, stamp(), id2).run();
      return json({ data: { id: id2, status: payload.status || row.status } });
    }
  }
  if (match.group === "operations" && resource === "products") {
    if (method === "GET") {
      const mine = user.portal === "farmer", filters = mine ? ["p.farmer_id=?", "p.status!='deleted'"] : ["p.status IN ('active','available')"], params = mine ? [user.id] : [];
      if (!mine) {
        const q = String(url.searchParams.get("q") || "").trim(), sector = String(url.searchParams.get("sector") || "").trim(), district = String(url.searchParams.get("district") || "").trim(), enterprise = String(url.searchParams.get("enterprise") || "").trim();
        if (q) {
          filters.push("(p.title LIKE ? OR p.description LIKE ? OR p.category LIKE ?)");
          params.push("%" + q + "%", "%" + q + "%", "%" + q + "%");
        }
        if (sector) {
          filters.push("u.sector=?");
          params.push(sector);
        }
        if (district) {
          filters.push("u.district=?");
          params.push(district);
        }
        if (enterprise) {
          filters.push("json_extract(p.metadata_json,'$.enterprise') LIKE ?");
          params.push("%" + enterprise + "%");
        }
      }
      const favoriteExpr = mine ? "0 AS is_favorite" : "EXISTS(SELECT 1 FROM favorites f WHERE f.customer_id=? AND f.product_id=p.id) AS is_favorite";
      const query = "SELECT p.*,u.full_name AS farmer_name,u.sector,u.district,u.province," + favoriteExpr + " FROM products p JOIN users u ON u.id=p.farmer_id WHERE " + filters.join(" AND ") + " ORDER BY p.created_at DESC LIMIT 200";
      const rows = await env.DB.prepare(query).bind(...mine ? params : [user.id, ...params]).all();
      const items = (rows.results || []).map((x) => {
        const meta = parse2(x.metadata_json), images = Array.isArray(meta.images) ? meta.images : [];
        const attributes = typeof meta.attributes === "string" ? parse2(meta.attributes) : meta.attributes || {};
        return { ...meta, ...x, _id: x.id, id: x.id, metadata: meta, images, attributes, imageUrl: meta.imageUrl || images[0]?.url || "", primaryImage: meta.primaryImage || images[0] || null, enterprise: meta.enterprise || "", subcategory: meta.subcategory || "", priceUnit: meta.priceUnit || x.unit, availableAt: meta.availableAt || null, isFavorite: Boolean(x.is_favorite), farmerId: { _id: x.farmer_id, fullName: x.farmer_name || "Farmer", sector: x.sector || "", district: x.district || "", province: x.province || "" } };
      });
      return json({ data: { items, total: items.length, pages: 1, page: 1, limit: 200 } });
    }
    if (method === "POST" && user.portal === "farmer") {
      const title = String(payload.title || "").trim(), quantity = Number(payload.quantity), price = Number(payload.price);
      if (!title || !(quantity > 0) || !(price >= 0) || !payload.category || !payload.priceUnit) return fail("Product name, category, positive quantity, price and price unit are required.");
      const allowed = ["crops", "vegetables", "fruits", "eggs", "milk", "poultry", "livestock", "other"];
      if (!allowed.includes(payload.category)) return fail("Choose a valid product category.");
      const productId = uid(), time = stamp(), images = Array.isArray(payload.images) ? payload.images : [], metadata = { ...payload, attributes: typeof payload.attributes === "string" ? parse2(payload.attributes) : payload.attributes || {}, images, imageUrl: payload.imageUrl || images[0]?.url || "" };
      await env.DB.prepare("INSERT INTO products(id,farmer_id,title,description,category,price,currency,quantity,unit,status,image_key,metadata_json,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,'available',?,?,?,?)").bind(productId, user.id, title, payload.description || "", payload.category, price, payload.currency || "RWF", quantity, payload.unit || payload.priceUnit || "unit", payload.imageKey || null, JSON.stringify(metadata), time, time).run();
      return json({ data: { _id: productId, id: productId, farmerId: user.id, title, description: payload.description || "", category: payload.category, price, currency: payload.currency || "RWF", quantity, unit: payload.unit || "unit", status: "available", ...metadata, createdAt: time } }, 201);
    }
    if (id2 && method === "PATCH" && user.portal === "farmer") {
      const row = await env.DB.prepare("SELECT * FROM products WHERE id=? AND farmer_id=?").bind(id2, user.id).first();
      if (!row) return fail("Product not found.", 404);
      const next = { ...parse2(row.metadata_json), ...payload, attributes: typeof payload.attributes === "string" ? parse2(payload.attributes) : payload.attributes ?? parse2(row.metadata_json).attributes ?? {} };
      await env.DB.prepare("UPDATE products SET title=?,description=?,category=?,price=?,quantity=?,unit=?,status=?,metadata_json=?,updated_at=? WHERE id=? AND farmer_id=?").bind(payload.title ?? row.title, payload.description ?? row.description, payload.category ?? row.category, payload.price === void 0 ? row.price : Number(payload.price), payload.quantity === void 0 ? row.quantity : Number(payload.quantity), payload.unit ?? row.unit, payload.status ?? row.status, JSON.stringify(next), stamp(), id2, user.id).run();
      return json({ data: { _id: id2, id: id2, ...row, ...next } });
    }
    if (id2 && method === "DELETE" && user.portal === "farmer") {
      await env.DB.prepare("UPDATE products SET status='deleted',updated_at=? WHERE id=? AND farmer_id=?").bind(stamp(), id2, user.id).run();
      return json({ data: { deleted: true } });
    }
    if (id2 && action === "soldout" && method === "PATCH" && user.portal === "farmer") {
      await env.DB.prepare("UPDATE products SET status='soldout',updated_at=? WHERE id=? AND farmer_id=?").bind(stamp(), id2, user.id).run();
      return json({ data: { _id: id2, id: id2, status: "soldout" } });
    }
  }
  if (match.group === "operations" && resource === "orders") {
    if (method === "POST" && user.portal === "customer" && !id2) {
      const productId = String(payload.productId || ""), quantity = Number(payload.quantity);
      if (!productId || !(quantity > 0)) return fail("A product and positive quantity are required.");
      const product = await env.DB.prepare("SELECT p.*,u.full_name AS farmer_name,u.phone AS farmer_phone,u.sector AS farmer_sector,u.district AS farmer_district FROM products p JOIN users u ON u.id=p.farmer_id WHERE p.id=? AND p.status IN ('available','active')").bind(productId).first();
      if (!product) return fail("Product not found.", 404);
      if (quantity > Number(product.quantity)) return fail("The requested quantity is no longer available.", 409);
      const orderId = uid(), itemId = uid(), time = stamp(), deliveryFee = Math.max(0, Number(payload.deliveryFee) || 0), total = Number(product.price) * quantity + deliveryFee;
      const deliveryMethod = ["pickup", "delivery", "meetup"].includes(payload.deliveryMethod) ? payload.deliveryMethod : "pickup";
      const paymentMethod = ["cash_on_delivery", "mobile_money", "bank_transfer", "card"].includes(payload.paymentMethod) ? payload.paymentMethod : "cash_on_delivery";
      const delivery = { deliveryAddress: payload.deliveryAddress || {}, deliveryMethod, paymentMethod, deliveryFee, events: [{ status: "requested", note: "Request sent to farmer", actorId: user.id, at: time }] };
      await env.DB.batch([
        env.DB.prepare("INSERT INTO orders(id,customer_id,farmer_id,status,total_amount,currency,delivery_json,created_at,updated_at) VALUES(?,?,?,'requested',?,'RWF',?,?,?)").bind(orderId, user.id, product.farmer_id, total, JSON.stringify(delivery), time, time),
        env.DB.prepare("INSERT INTO order_items(id,order_id,product_id,title_snapshot,quantity,unit_price,line_total) VALUES(?,?,?,?,?,?,?)").bind(itemId, orderId, productId, product.title, quantity, product.price, Number(product.price) * quantity),
        env.DB.prepare("UPDATE products SET quantity=quantity-?,status=CASE WHEN quantity-?<=0 THEN 'soldout' ELSE status END,updated_at=? WHERE id=? AND quantity>=?").bind(quantity, quantity, time, productId, quantity),
        env.DB.prepare("INSERT INTO notifications(id,user_id,type,payload_json,created_at) VALUES(?,?,'order',?,?)").bind(uid(), product.farmer_id, JSON.stringify({ orderId, title: "New product request", message: user.full_name + " requested " + quantity + " " + (product.unit || "units") + " of " + product.title }), time)
      ]);
      await notifyUserDevices(env, product.farmer_id, { title: "New product request", body: user.full_name + " requested " + quantity + " " + (product.unit || "units") + " of " + product.title, url: "/farmer/orders", tag: "order-" + orderId });
      const productMeta = parse2(product.metadata_json);
      const row = { id: orderId, customer_id: user.id, farmer_id: product.farmer_id, status: "requested", total_amount: total, currency: "RWF", delivery_json: JSON.stringify(delivery), created_at: time, customer_name: user.full_name, customer_phone: user.phone, customer_sector: user.sector, customer_district: user.district, farmer_name: product.farmer_name, farmer_phone: product.farmer_phone, farmer_sector: product.farmer_sector, farmer_district: product.farmer_district, product_id: productId, title_snapshot: product.title, item_quantity: quantity, unit_price: Number(product.price), product_unit: product.unit, product_metadata: product.metadata_json, payment_status: "pending" };
      return json({ data: serializeOrder(row, []) }, 201);
    }
    const orderSelect = "SELECT o.*,c.full_name AS customer_name,c.phone AS customer_phone,c.sector AS customer_sector,c.district AS customer_district,f.full_name AS farmer_name,f.phone AS farmer_phone,f.sector AS farmer_sector,f.district AS farmer_district,oi.product_id,oi.title_snapshot,oi.quantity AS item_quantity,oi.unit_price,p.unit AS product_unit,p.metadata_json AS product_metadata,(SELECT py.status FROM payments py WHERE py.order_id=o.id ORDER BY py.created_at DESC LIMIT 1) AS payment_status FROM orders o LEFT JOIN users c ON c.id=o.customer_id LEFT JOIN users f ON f.id=o.farmer_id LEFT JOIN order_items oi ON oi.order_id=o.id LEFT JOIN products p ON p.id=oi.product_id";
    if (method === "GET" && !id2) {
      const owner = user.portal === "farmer" ? "o.farmer_id" : "o.customer_id", filters = [owner + "=?"], params = [user.id];
      const allowedStatuses = /* @__PURE__ */ new Set(["requested", "confirmed", "processing", "ready", "out_for_delivery", "completed", "cancelled", "rejected"]);
      const requested = (url.searchParams.get("status") || "").split(",").filter((x) => allowedStatuses.has(x));
      if (requested.length) {
        filters.push("o.status IN (" + requested.map(() => "?").join(",") + ")");
        params.push(...requested);
      }
      const totalRow = await env.DB.prepare("SELECT COUNT(*) AS total FROM orders o WHERE " + filters.join(" AND ")).bind(...params).first();
      const limit = Math.max(1, Math.min(100, Number(url.searchParams.get("limit")) || 100)), page = Math.max(1, Number(url.searchParams.get("page")) || 1), offset = (page - 1) * limit;
      const rows = await env.DB.prepare(orderSelect + " WHERE " + filters.join(" AND ") + " ORDER BY o.created_at DESC LIMIT ? OFFSET ?").bind(...params, limit, offset).all();
      const items = (rows.results || []).map((row) => serializeOrder(row, [])), total = Number(totalRow?.total || 0);
      return json({ data: { items, total, pages: Math.max(1, Math.ceil(total / limit)), page, limit } });
    }
    if (id2 && method === "GET") {
      const row = await env.DB.prepare(orderSelect + " WHERE o.id=? AND (o.customer_id=? OR o.farmer_id=?) LIMIT 1").bind(id2, user.id, user.id).first();
      if (!row) return fail("Order not found.", 404);
      const events = await env.DB.prepare("SELECT * FROM app_events WHERE domain='order_messages' AND record_id=? ORDER BY created_at").bind(id2).all();
      const messages = (events.results || []).map((x) => ({ ...parse2(x.data_json), _id: parse2(x.data_json).id || x.id }));
      return json({ data: serializeOrder(row, messages) });
    }
    if (id2 && action === "arrangement" && method === "PATCH") {
      const row = await env.DB.prepare("SELECT * FROM orders WHERE id=? AND (customer_id=? OR farmer_id=?)").bind(id2, user.id, user.id).first();
      if (!row || !["confirmed", "processing", "ready", "out_for_delivery"].includes(row.status)) return fail("Order arrangement is not available.", 404);
      const meta = parse2(row.delivery_json);
      let collectionAt = null;
      if (payload.collectionAt) {
        collectionAt = new Date(payload.collectionAt);
        if (Number.isNaN(collectionAt.getTime())) return fail("Provide a valid collection date and time.");
      }
      const status = payload.status === "completed" ? "completed" : row.status;
      if (status === "completed" && user.portal !== "customer") return fail("Only the customer can confirm completion.", 403);
      if (status === "completed" && !["ready", "out_for_delivery"].includes(row.status)) return fail("Confirm receipt only after the order is ready or out for delivery.", 409);
      meta.collectionAt = collectionAt ? collectionAt.toISOString() : meta.collectionAt;
      meta.events = [...meta.events || [], { status, note: collectionAt ? "Collection proposed for " + collectionAt.toISOString() : "Order marked complete", actorId: user.id, at: stamp() }];
      await env.DB.prepare("UPDATE orders SET status=?,delivery_json=?,updated_at=? WHERE id=?").bind(status, JSON.stringify(meta), stamp(), id2).run();
      const recipient = user.portal === "farmer" ? row.customer_id : row.farmer_id;
      if (recipient) {
        const message2 = collectionAt ? "Collection proposed for " + collectionAt.toLocaleString() : "The order was marked complete";
        await env.DB.prepare("INSERT INTO notifications(id,user_id,type,payload_json) VALUES(?,?,'order',?)").bind(uid(), recipient, JSON.stringify({ orderId: id2, title: "Order arrangement updated", message: message2 })).run();
        await notifyUserDevices(env, recipient, { title: "Order arrangement updated", body: message2, url: recipient === row.customer_id ? "/customer/orders" : "/farmer/orders", tag: "order-update-" + id2 });
      }
      return json({ data: { _id: id2, id: id2, status, ...meta } });
    }
    if (id2 && method === "PATCH") {
      const row = await env.DB.prepare("SELECT * FROM orders WHERE id=? AND (customer_id=? OR farmer_id=?)").bind(id2, user.id, user.id).first();
      if (!row) return fail("Order not found.", 404);
      const status = String(payload.status || "");
      const allowed = user.portal === "farmer" ? ["confirmed", "processing", "ready", "out_for_delivery", "cancelled", "rejected"] : ["cancelled", "completed"];
      if (!allowed.includes(status)) return fail("This order status change is not permitted.", 403);
      if (user.portal === "farmer" && status === "rejected" && row.status !== "requested") return fail("Only a new request can be rejected.", 409);
      if (user.portal === "customer" && status === "completed" && !["ready", "out_for_delivery"].includes(row.status)) return fail("Confirm receipt only after the order is ready or out for delivery.", 409);
      const meta = parse2(row.delivery_json);
      if (status === "rejected") meta.rejectionReason = String(payload.reason || payload.note || "").slice(0, 500);
      if (status === "cancelled") meta.cancellationReason = String(payload.reason || payload.note || "").slice(0, 500);
      meta.events = [...meta.events || [], { status, note: payload.note || payload.reason || "", actorId: user.id, at: stamp() }];
      await env.DB.prepare("UPDATE orders SET status=?,delivery_json=?,updated_at=? WHERE id=?").bind(status, JSON.stringify(meta), stamp(), id2).run();
      const recipient = user.portal === "farmer" ? row.customer_id : row.farmer_id;
      if (recipient) {
        const message2 = "Your order is now " + status;
        await env.DB.prepare("INSERT INTO notifications(id,user_id,type,payload_json) VALUES(?,?,'order',?)").bind(uid(), recipient, JSON.stringify({ orderId: id2, title: "Order status updated", message: message2 })).run();
        await notifyUserDevices(env, recipient, { title: "Order status updated", body: message2, url: recipient === row.customer_id ? "/customer/orders" : "/farmer/orders", tag: "order-status-" + id2 });
      }
      return json({ data: { _id: id2, id: id2, status, ...meta } });
    }
    if (id2 && action === "messages" && method === "POST") {
      if (!String(payload.text || "").trim()) return fail("Message text is required.");
      const row = await env.DB.prepare("SELECT * FROM orders WHERE id=? AND (customer_id=? OR farmer_id=?)").bind(id2, user.id, user.id).first();
      if (!row) return fail("Order not found.", 404);
      const msg = { id: uid(), _id: "", senderId: user.id, text: String(payload.text).trim(), createdAt: stamp() };
      msg._id = msg.id;
      await env.DB.prepare("INSERT INTO app_events(id,domain,record_id,actor_id,action,data_json) VALUES(?,'order_messages',?,?,'message',?)").bind(uid(), id2, user.id, JSON.stringify(msg)).run();
      const recipient = user.portal === "farmer" ? row.customer_id : row.farmer_id;
      if (recipient) {
        await env.DB.prepare("INSERT INTO notifications(id,user_id,type,payload_json) VALUES(?,?,'message',?)").bind(uid(), recipient, JSON.stringify({ title: "New order message", message: "You received a new message from " + user.full_name, orderId: id2 })).run();
        await notifyUserDevices(env, recipient, { title: "New order message", body: "You received a new message from " + user.full_name, url: recipient === row.customer_id ? "/customer/orders" : "/farmer/messages", tag: "message-" + id2 });
      }
      return json({ data: msg }, 201);
    }
  }
  if (match.group === "operations" && resource === "favorites") {
    if (user.portal !== "customer") return fail("Only customer accounts can manage favorites.", 403);
    const productId = id2;
    if (method === "GET") {
      const rows = await env.DB.prepare("SELECT p.*,f.created_at AS favorited_at,u.full_name AS farmer_name,u.sector,u.district,u.province FROM favorites f JOIN products p ON p.id=f.product_id JOIN users u ON u.id=p.farmer_id WHERE f.customer_id=? ORDER BY f.created_at DESC").bind(user.id).all();
      const data = (rows.results || []).map((x) => {
        const meta = parse2(x.metadata_json), images = Array.isArray(meta.images) ? meta.images : [];
        return { ...meta, ...x, _id: x.id, id: x.id, images, imageUrl: meta.imageUrl || images[0]?.url || "", farmerId: { _id: x.farmer_id, fullName: x.farmer_name || "Farmer", sector: x.sector || "", district: x.district || "", province: x.province || "" } };
      });
      return json({ data });
    }
    if (productId && method === "PUT") {
      await env.DB.prepare("INSERT OR IGNORE INTO favorites(customer_id,product_id) SELECT ?,id FROM products WHERE id=? AND status IN ('active','available')").bind(user.id, productId).run();
      return json({ data: { productId, saved: true } });
    }
    if (productId && method === "DELETE") {
      await env.DB.prepare("DELETE FROM favorites WHERE customer_id=? AND product_id=?").bind(user.id, productId).run();
      return json({ data: { productId, saved: false } });
    }
  }
  if (match.group === "operations" && resource === "push-subscriptions") {
    if (method === "POST") {
      const subscription = payload.subscription || payload;
      const endpoint = String(subscription.endpoint || "");
      const p256dh = String(subscription.keys?.p256dh || "");
      const auth = String(subscription.keys?.auth || "");
      if (!endpoint.startsWith("https://") || !p256dh || !auth) return fail("A valid browser push subscription is required.");
      const time = stamp();
      await env.DB.prepare("INSERT INTO push_subscriptions(id,user_id,endpoint,p256dh,auth,user_agent,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(endpoint) DO UPDATE SET user_id=excluded.user_id,p256dh=excluded.p256dh,auth=excluded.auth,user_agent=excluded.user_agent,updated_at=excluded.updated_at").bind(uid(), user.id, endpoint, p256dh, auth, String(request.headers.get("user-agent") || "").slice(0, 300), time, time).run();
      return json({ data: { enabled: true } });
    }
    if (method === "DELETE") {
      const endpoint = String(payload.endpoint || "");
      if (endpoint) await env.DB.prepare("DELETE FROM push_subscriptions WHERE user_id=? AND endpoint=?").bind(user.id, endpoint).run();
      else await env.DB.prepare("DELETE FROM push_subscriptions WHERE user_id=?").bind(user.id).run();
      return json({ data: { enabled: false } });
    }
    if (method === "GET") {
      const row = await env.DB.prepare("SELECT COUNT(*) AS count FROM push_subscriptions WHERE user_id=?").bind(user.id).first();
      return json({ data: { enabled: Number(row?.count || 0) > 0 } });
    }
  }
  if (match.group === "operations" && resource === "notifications") {
    if (method === "GET") {
      const rows = await env.DB.prepare("SELECT * FROM notifications WHERE user_id=? ORDER BY created_at DESC LIMIT 100").bind(user.id).all();
      return json({ data: rows.results || [] });
    }
    if (id2 && action === "read" && method === "PATCH") {
      await env.DB.prepare("UPDATE notifications SET read_at=? WHERE id=? AND user_id=?").bind(stamp(), id2, user.id).run();
      return json({ data: { id: id2, read: true } });
    }
    if (id2 && action === "unread" && method === "PATCH") {
      await env.DB.prepare("UPDATE notifications SET read_at=NULL WHERE id=? AND user_id=?").bind(id2, user.id).run();
      return json({ data: { id: id2, read: false } });
    }
    if (id2 && method === "DELETE") {
      await env.DB.prepare("DELETE FROM notifications WHERE id=? AND user_id=?").bind(id2, user.id).run();
      return json({ data: { deleted: true } });
    }
  }
  if (match.group === "operations" && resource === "announcements") {
    if (method === "GET" && !id2) {
      const rows = await env.DB.prepare("SELECT * FROM announcements WHERE status='published' OR author_id=? ORDER BY created_at DESC LIMIT 500").bind(user.id).all();
      return json({ data: (rows.results || []).filter((row) => announcementVisibleTo(user, row)) });
    }
    if (method === "POST" && !id2) {
      if (!["sector", "district", "province", "rab"].includes(user.portal)) return fail("Your portal cannot publish announcements.", 403);
      if (!String(payload.title || "").trim() || !String(payload.body || "").trim()) return fail("Announcement title and message are required.");
      const announcementId = uid(), time = stamp();
      const audience = { ...payload.audience || { portals: ["farmer", "customer"] } };
      if (!Array.isArray(audience.portals) || !audience.portals.length) return fail("Select at least one recipient portal.");
      const allowedPortals = /* @__PURE__ */ new Set(["farmer", "customer", "sector", "district", "province", "rab", "nsg"]);
      if (audience.portals.some((portal) => !allowedPortals.has(portal))) return fail("The announcement contains an invalid recipient portal.");
      if (user.portal === "province") audience.province = user.province;
      if (user.portal === "district") {
        audience.province = user.province;
        audience.district = user.district;
      }
      if (user.portal === "sector") {
        audience.province = user.province;
        audience.district = user.district;
        audience.sector = user.sector;
      }
      await env.DB.prepare("INSERT INTO announcements(id,author_id,title,body,audience_json,status,published_at,created_at) VALUES(?,?,?,?,?,'draft',NULL,?)").bind(announcementId, user.id, String(payload.title).trim(), String(payload.body).trim(), JSON.stringify(audience), time).run();
      return json({ data: { id: announcementId, title: payload.title, body: payload.body, audience, status: "draft", createdAt: time } }, 201);
    }
    if (id2 && method === "GET") {
      const row = await env.DB.prepare("SELECT * FROM announcements WHERE id=?").bind(id2).first();
      if (!row || !announcementVisibleTo(user, row)) return fail("Announcement not found.", 404);
      return json({ data: row });
    }
    if (id2 && method === "PATCH" && ["sector", "district", "province", "rab"].includes(user.portal)) {
      const row = await env.DB.prepare("SELECT * FROM announcements WHERE id=? AND author_id=?").bind(id2, user.id).first();
      if (!row) return fail("Announcement not found.", 404);
      await env.DB.prepare("UPDATE announcements SET title=?,body=?,audience_json=? WHERE id=? AND author_id=?").bind(payload.title ?? row.title, payload.body ?? row.body, JSON.stringify(payload.audience ?? parse2(row.audience_json)), id2, user.id).run();
      return json({ data: { id: id2, title: payload.title ?? row.title, body: payload.body ?? row.body, status: row.status } });
    }
    if (id2 && action === "publish" && method === "POST" && ["sector", "district", "province", "rab"].includes(user.portal)) {
      const row = await env.DB.prepare("SELECT * FROM announcements WHERE id=? AND author_id=?").bind(id2, user.id).first();
      if (!row) return fail("Announcement not found.", 404);
      const audience = parse2(row.audience_json), portals = Array.isArray(audience.portals) ? audience.portals : ["farmer"], time = stamp();
      const allowedPortals = /* @__PURE__ */ new Set(["farmer", "customer", "sector", "district", "province", "rab", "nsg"]);
      if (!portals.length || portals.some((portal) => !allowedPortals.has(portal))) return fail("The announcement audience is invalid.");
      const filters = ["status='active'", "portal IN (" + portals.map(() => "?").join(",") + ")"], params = [...portals];
      for (const key2 of ["province", "district", "sector"]) {
        if (audience[key2]) {
          filters.push(key2 + "=?");
          params.push(String(audience[key2]));
        }
      }
      const users = await env.DB.prepare("SELECT id,portal FROM users WHERE " + filters.join(" AND ")).bind(...params).all();
      await env.DB.prepare("UPDATE announcements SET status='published',published_at=? WHERE id=?").bind(time, id2).run();
      for (const target of users.results || []) {
        await env.DB.prepare("INSERT OR IGNORE INTO announcement_receipts(announcement_id,user_id) VALUES(?,?)").bind(id2, target.id).run();
        await env.DB.prepare("INSERT INTO notifications(id,user_id,announcement_id,type,payload_json) VALUES(?,?,?,'announcement',?)").bind(uid(), target.id, id2, JSON.stringify({ title: row.title, message: row.body, announcementId: id2 })).run();
        await notifyUserDevices(env, target.id, { title: row.title, body: row.body, url: target.portal === "customer" ? "/customer/browse" : "/farmer/updates", tag: "announcement-" + id2 });
      }
      return json({ data: { id: id2, status: "published", recipientCount: (users.results || []).length } });
    }
    if (id2 && method === "DELETE" && ["sector", "district", "province", "rab"].includes(user.portal)) {
      const result = await env.DB.prepare("DELETE FROM announcements WHERE id=? AND author_id=?").bind(id2, user.id).run();
      if (!result.meta?.changes) return fail("Announcement not found.", 404);
      return json({ data: { id: id2, deleted: true } });
    }
    if (id2 && action === "archive" && method === "POST" && ["sector", "district", "province", "rab"].includes(user.portal)) {
      await env.DB.prepare("UPDATE announcements SET status='archived' WHERE id=? AND author_id=?").bind(id2, user.id).run();
      return json({ data: { id: id2, status: "archived" } });
    }
    if (id2 && ["seen", "acknowledge"].includes(action) && method === "POST") {
      const field = action === "seen" ? "seen_at" : "acknowledged_at";
      const row = await env.DB.prepare("SELECT * FROM announcements WHERE id=? AND status='published'").bind(id2).first();
      if (!row || !announcementVisibleTo(user, row)) return fail("Announcement not found.", 404);
      await env.DB.prepare("INSERT OR IGNORE INTO announcement_receipts(announcement_id,user_id) VALUES(?,?)").bind(id2, user.id).run();
      await env.DB.prepare("UPDATE announcement_receipts SET " + field + "=? WHERE announcement_id=? AND user_id=?").bind(stamp(), id2, user.id).run();
      return json({ data: { announcementId: id2, [action]: true } });
    }
    if (id2 && action === "acks" && method === "GET" && ["sector", "district", "province", "rab"].includes(user.portal)) {
      const announcement = await env.DB.prepare("SELECT * FROM announcements WHERE id=? AND author_id=?").bind(id2, user.id).first();
      if (!announcement) return fail("Announcement not found.", 404);
      const rows = await env.DB.prepare("SELECT r.*,u.full_name,u.email FROM announcement_receipts r JOIN users u ON u.id=r.user_id WHERE r.announcement_id=?").bind(id2).all();
      return json({ data: rows.results || [] });
    }
  }
  if (match.group === "nsg" && resource === "incidents") {
    if (method === "GET") {
      const rows = await env.DB.prepare("SELECT * FROM incidents ORDER BY created_at DESC LIMIT 300").all();
      return json({ data: (rows.results || []).map((x) => ({ ...x, ...parse2(x.data_json) })) });
    }
    if (method === "POST") {
      const incidentId = uid(), time = stamp();
      await env.DB.prepare("INSERT INTO incidents(id,reporter_id,status,severity,data_json,created_at,updated_at) VALUES(?,?,'open',?,?,?,?)").bind(incidentId, user.id, payload.severity || "medium", JSON.stringify(payload), time, time).run();
      return json({ data: { id: incidentId, ...payload, status: "open", createdAt: time } }, 201);
    }
    if (id2 && method === "PATCH") {
      const row = await env.DB.prepare("SELECT * FROM incidents WHERE id=?").bind(id2).first();
      if (!row) return fail("Incident not found.", 404);
      const next = { ...parse2(row.data_json), ...payload };
      await env.DB.prepare("UPDATE incidents SET status=?,severity=?,data_json=?,updated_at=? WHERE id=?").bind(payload.status || row.status, payload.severity || row.severity, JSON.stringify(next), stamp(), id2).run();
      return json({ data: { id: id2, ...next, status: payload.status || row.status } });
    }
  }
  if (match.group === "nsg" && resource === "events" && method === "GET") {
    const rows = await env.DB.prepare("SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 500").all();
    return json({ data: rows.results || [] });
  }
  if (match.group === "nsg" && resource === "policies") {
    if (method === "GET") {
      const rows = await env.DB.prepare("SELECT * FROM security_policies ORDER BY key").all();
      return json({ data: (rows.results || []).map((x) => ({ key: x.key, ...parse2(x.value_json), updatedAt: x.updated_at })) });
    }
    if (id2 && method === "PATCH") {
      await env.DB.prepare("INSERT INTO security_policies(key,value_json,updated_by,updated_at) VALUES(?,?,?,?) ON CONFLICT(key) DO UPDATE SET value_json=excluded.value_json,updated_by=excluded.updated_by,updated_at=excluded.updated_at").bind(id2, JSON.stringify(payload), user.id, stamp()).run();
      return json({ data: { key: id2, ...payload, updatedAt: stamp() } });
    }
  }
  if (match.group === "workflows" && resource === "contacts" && method === "GET") {
    const rows = await env.DB.prepare("SELECT id,full_name AS fullName,email,portal,province,district,sector FROM users WHERE status='active' AND id!=? ORDER BY full_name LIMIT 300").bind(user.id).all();
    return json({ data: rows.results || [] });
  }
  if (match.group === "workflows" && resource === "conversations") {
    if (method === "GET") {
      const rows = await env.DB.prepare("SELECT c.* FROM conversations c JOIN conversation_members m ON m.conversation_id=c.id WHERE m.user_id=? ORDER BY c.updated_at DESC LIMIT 200").bind(user.id).all();
      return json({ data: rows.results || [] });
    }
    if (method === "POST" && !id2) {
      const recipient = String(payload.recipientId || payload.userId || "");
      if (!recipient || recipient === user.id) return fail("Choose another active user.");
      const other = await env.DB.prepare("SELECT id FROM users WHERE id=? AND status='active'").bind(recipient).first();
      if (!other) return fail("Recipient not found.", 404);
      const convId = uid(), time = stamp();
      await env.DB.batch([
        env.DB.prepare("INSERT INTO conversations(id,kind,metadata_json,created_at,updated_at) VALUES(?,'direct',?, ?,?)").bind(convId, JSON.stringify({ createdBy: user.id }), time, time),
        env.DB.prepare("INSERT INTO conversation_members(conversation_id,user_id) VALUES(?,?)").bind(convId, user.id),
        env.DB.prepare("INSERT INTO conversation_members(conversation_id,user_id) VALUES(?,?)").bind(convId, recipient)
      ]);
      return json({ data: { id: convId, kind: "direct", members: [user.id, recipient], createdAt: time } }, 201);
    }
    if (id2 && action === "messages" && method === "GET") {
      const member = await env.DB.prepare("SELECT 1 AS ok FROM conversation_members WHERE conversation_id=? AND user_id=?").bind(id2, user.id).first();
      if (!member) return fail("Conversation not found.", 404);
      const rows = await env.DB.prepare("SELECT m.*,u.full_name AS sender_name FROM messages m JOIN users u ON u.id=m.sender_id WHERE m.conversation_id=? ORDER BY m.created_at ASC LIMIT 500").bind(id2).all();
      return json({ data: rows.results || [] });
    }
    if (id2 && action === "messages" && method === "POST") {
      const member = await env.DB.prepare("SELECT 1 AS ok FROM conversation_members WHERE conversation_id=? AND user_id=?").bind(id2, user.id).first();
      if (!member) return fail("Conversation not found.", 404);
      const textBody = String(payload.text || payload.body || "").trim();
      if (!textBody) return fail("Message text is required.");
      const messageId = uid(), time = stamp();
      await env.DB.batch([
        env.DB.prepare("INSERT INTO messages(id,conversation_id,sender_id,body,attachments_json,created_at) VALUES(?,?,?,?,?,?)").bind(messageId, id2, user.id, textBody, JSON.stringify(payload.attachments || []), time),
        env.DB.prepare("UPDATE conversations SET updated_at=? WHERE id=?").bind(time, id2)
      ]);
      const recipients = await env.DB.prepare("SELECT u.id,u.portal FROM conversation_members m JOIN users u ON u.id=m.user_id WHERE m.conversation_id=? AND m.user_id!=? AND u.status='active'").bind(id2, user.id).all();
      for (const recipient of recipients.results || []) {
        const title = "New message from " + user.full_name;
        await env.DB.prepare("INSERT INTO notifications(id,user_id,type,payload_json,created_at) VALUES(?,?,'message',?,?)").bind(uid(), recipient.id, JSON.stringify({ title, message: textBody, body: textBody, conversationId: id2, messageId }), time).run();
        const targetUrl = recipient.portal === "customer" ? "/customer/orders" : recipient.portal === "farmer" ? "/farmer/messages" : "/";
        await notifyUserDevices(env, recipient.id, { title, body: textBody.slice(0, 180), url: targetUrl, tag: "conversation-" + id2 });
      }
      return json({ data: { id: messageId, conversationId: id2, senderId: user.id, body: textBody, createdAt: time } }, 201);
    }
  }
  const table = match.group === "sector" ? "sector_" + resource : domain;
  const safeTables = /* @__PURE__ */ new Set(["plots", "products", "orders", "favorites", "issues", "vet_visits", "problems", "visits", "field_tasks", "announcements", "notifications", "assistant_turns", "learning_courses", "learning_assignments", "learning_submissions", "learning_exams", "learning_attempts", "practice_reports", "incidents", "security_alerts", "security_policies", "security_backups", "conversations", "official_prices", "demand_requests", "veterinary_cases", "vet_visit_requests", "production_units", "sector_overview", "sector_farmers", "sector_crop_plots", "sector_livestock_units", "sector_inspections", "sector_reports"]);
  if (!safeTables.has(table)) return fail("This AHub service is not available in the current migration.", 503);
  const recordId = id2 || uid();
  if (method === "GET") {
    if (id2) {
      const row = await env.DB.prepare("SELECT * FROM app_records WHERE id=? AND domain=? AND deleted_at IS NULL").bind(id2, table).first();
      if (!row || !inScope(user, row)) return fail("Record not found.", 404);
      return json({ data: { id: row.id, ...parse2(row.data_json), status: row.status, createdAt: row.created_at, updatedAt: row.updated_at } });
    }
    const rows = await env.DB.prepare("SELECT * FROM app_records WHERE domain=? AND deleted_at IS NULL ORDER BY created_at DESC LIMIT 200").bind(table).all();
    return json({ data: (rows.results || []).filter((x) => inScope(user, x)).map((x) => ({ id: x.id, ...parse2(x.data_json), status: x.status, createdAt: x.created_at, updatedAt: x.updated_at })) });
  }
  if (method === "POST") {
    const time = stamp(), owner = user.id;
    const row = { ...payload, ownerId: owner, createdAt: time };
    await env.DB.prepare("INSERT INTO app_records(id,domain,owner_id,region_scope,province,district,sector,status,data_json,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)").bind(recordId, table, owner, user.region_scope || "", user.province || "", user.district || "", user.sector || "", payload.status || "active", JSON.stringify(row), time, time).run();
    await env.DB.prepare("INSERT INTO app_events(id,domain,record_id,actor_id,action,data_json) VALUES(?,?,?,?,?,?)").bind(uid(), table, recordId, user.id, "created", "{}").run();
    return json({ data: { id: recordId, ...row } }, 201);
  }
  if (method === "PATCH" || method === "PUT") {
    const current = await env.DB.prepare("SELECT * FROM app_records WHERE id=? AND domain=? AND deleted_at IS NULL").bind(recordId, table).first();
    if (!current || !inScope(user, current)) return fail("Record not found.", 404);
    if (user.portal === "farmer" && current.owner_id !== user.id) return fail("You can only update your own records.", 403);
    const next = { ...parse2(current.data_json), ...payload, updatedAt: stamp() };
    await env.DB.prepare("UPDATE app_records SET data_json=?,status=?,updated_at=? WHERE id=?").bind(JSON.stringify(next), next.status || current.status, stamp(), recordId).run();
    await env.DB.prepare("INSERT INTO app_events(id,domain,record_id,actor_id,action,data_json) VALUES(?,?,?,?,?,?)").bind(uid(), table, recordId, user.id, "updated", JSON.stringify(payload)).run();
    return json({ data: { id: recordId, ...next } });
  }
  if (method === "DELETE") {
    const current = await env.DB.prepare("SELECT * FROM app_records WHERE id=? AND domain=? AND deleted_at IS NULL").bind(recordId, table).first();
    if (!current || !inScope(user, current)) return fail("Record not found.", 404);
    if (user.portal === "farmer" && current.owner_id !== user.id) return fail("You can only delete your own records.", 403);
    await env.DB.prepare("UPDATE app_records SET deleted_at=?,updated_at=? WHERE id=?").bind(stamp(), stamp(), recordId).run();
    return json({ deleted: true, id: recordId });
  }
  return fail("Method not supported.", 405);
}
__name(handleData, "handleData");

// src/index.js
var corsHeaders = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
  "access-control-allow-headers": "authorization,content-type",
  "access-control-max-age": "86400"
};
function json2(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      ...corsHeaders
    }
  });
}
__name(json2, "json");
async function checkDatabase(env) {
  if (!env.DB) return { connected: false, schemaReady: false, reason: "d1_binding_missing" };
  try {
    const row = await env.DB.prepare("SELECT 1 AS ok").first();
    if (Number(row?.ok) !== 1) return { connected: false, schemaReady: false, reason: "d1_query_unexpected_result" };
    const requiredTables = [
      "users",
      "sessions",
      "production_units",
      "crops",
      "livestock",
      "products",
      "orders",
      "order_items",
      "veterinary_cases",
      "vet_visit_requests",
      "notifications",
      "announcements",
      "announcement_receipts",
      "audit_logs",
      "conversations",
      "conversation_members",
      "messages",
      "learning_courses",
      "learning_assignments",
      "learning_exams",
      "learning_submissions",
      "learning_attempts",
      "incidents",
      "security_policies",
      "push_subscriptions",
      "demand_requests",
      "app_records",
      "app_events",
      "assistant_turns"
    ];
    const placeholders = requiredTables.map(() => "?").join(",");
    const result = await env.DB.prepare(
      "SELECT name FROM sqlite_master WHERE type='table' AND name IN (" + placeholders + ")"
    ).bind(...requiredTables).all();
    const found = new Set((result.results || []).map((item) => item.name));
    const missingTables = requiredTables.filter((name) => !found.has(name));
    return {
      connected: true,
      schemaReady: missingTables.length === 0,
      missingTables,
      database: "ahub-database",
      engine: "cloudflare-d1"
    };
  } catch (error) {
    return { connected: false, schemaReady: false, reason: "d1_query_failed", detail: String(error?.message || "unknown_error").slice(0, 160) };
  }
}
__name(checkDatabase, "checkDatabase");
var index_default = {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders });
    if (request.method === "GET" && ["/", "/health", "/api/health"].includes(url.pathname)) {
      const databaseCheck = await checkDatabase(env);
      return json2({
        service: "ahub-api",
        platform: "cloudflare-workers",
        status: "worker_online",
        migrationStage: !databaseCheck.connected ? "cloudflare_d1_connection_failed" : databaseCheck.schemaReady ? "d1_core_schema_ready" : "d1_schema_incomplete",
        apiReady: databaseCheck.connected && databaseCheck.schemaReady && !!env.JWT_SECRET,
        apiCoverage: "partial_feature_parity_requires_portal_workflow_tests",
        migratedApiGroups: ["authentication", "farmer-production-units-crops-livestock", "marketplace-orders-favorites", "veterinary-governance", "learning-courses-assignments-exams", "nsg-administration", "messaging-notifications-announcements", "sector-monitoring", "assistant-chat", "weather"],
        integrations: {
          workersAI: !!env.AI,
          weather: { openMeteoForecast: true, weatherApiAgriculture: !!env.WEATHERAPI_KEY, weatherApiHistory: !!env.WEATHERAPI_KEY },
          emailMfa: false,
          emailVerification: false,
          translation: !!env.GOOGLE_TRANSLATE_API_KEY,
          mediaStorage: "inline-d1-limited-size"
        },
        database: databaseCheck.connected ? "connected" : "disconnected",
        databaseCheck,
        firebase: { hosting: "frontend", authentication: "not_integrated" },
        timestamp: (/* @__PURE__ */ new Date()).toISOString()
      }, databaseCheck.connected && databaseCheck.schemaReady ? 200 : 503);
    }
    try {
      if (request.method === "POST" && url.pathname === "/api/internal/migration/import") {
        const expected = env.MIGRATION_SECRET;
        const supplied = request.headers.get("x-ahub-migration-token") || "";
        if (!expected || supplied.length !== expected.length || !crypto.subtle) return json2({ message: "Migration endpoint is not configured." }, 503);
        const a = new TextEncoder().encode(supplied), b = new TextEncoder().encode(expected);
        const digestA = await crypto.subtle.digest("SHA-256", a), digestB = await crypto.subtle.digest("SHA-256", b);
        const da = new Uint8Array(digestA), db = new Uint8Array(digestB);
        let mismatch = 0;
        for (let i = 0; i < da.length; i++) mismatch |= da[i] ^ db[i];
        if (mismatch !== 0) return json2({ message: "Unauthorized." }, 401);
        const body = await request.json().catch(() => null);
        const collection = String(body?.collection || "").toLowerCase();
        const documents = Array.isArray(body?.documents) ? body.documents : [];
        if (!/^[a-z0-9_]+$/.test(collection) || documents.length > 50) return json2({ message: "Invalid migration batch." }, 400);
        let archived = 0, mapped = 0;
        for (const doc of documents) {
          if (!doc || typeof doc !== "object") continue;
          const id2 = String(doc._id || doc.id || "");
          if (!id2) continue;
          const owner = String(doc.farmerId || doc.customerId || doc.ownerId || doc.userId || "");
          const created = doc.createdAt ? new Date(doc.createdAt).toISOString() : (/* @__PURE__ */ new Date()).toISOString();
          const updated = doc.updatedAt ? new Date(doc.updatedAt).toISOString() : created;
          await env.DB.prepare("INSERT INTO legacy_documents(collection_name,document_id,owner_id,data_json,created_at,updated_at) VALUES(?,?,?,?,?,?) ON CONFLICT(collection_name,document_id) DO UPDATE SET owner_id=excluded.owner_id,data_json=excluded.data_json,updated_at=excluded.updated_at").bind(collection, id2, owner || null, JSON.stringify(doc), created, updated).run();
          archived++;
          if (collection === "users" && doc.email && doc.phone && doc.passwordHash && doc.portal) {
            await env.DB.prepare("INSERT INTO users(id,full_name,email,phone,password_hash,portal,role,status,region_scope,organization,position,province,district,sector,customer_type,mfa_enabled,token_version,last_login_at,failed_login_attempts,locked_until,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET full_name=excluded.full_name,email=excluded.email,phone=excluded.phone,password_hash=excluded.password_hash,portal=excluded.portal,role=excluded.role,status=excluded.status,region_scope=excluded.region_scope,organization=excluded.organization,position=excluded.position,province=excluded.province,district=excluded.district,sector=excluded.sector,customer_type=excluded.customer_type,mfa_enabled=excluded.mfa_enabled,token_version=excluded.token_version,updated_at=excluded.updated_at").bind(id2, String(doc.fullName || ""), String(doc.email).toLowerCase(), String(doc.phone), String(doc.passwordHash), String(doc.portal), String(doc.role || doc.portal), String(doc.status || "pending_approval"), String(doc.regionScope || ""), String(doc.organization || ""), String(doc.position || ""), String(doc.province || ""), String(doc.district || ""), String(doc.sector || ""), String(doc.customerType || ""), 0, Number(doc.tokenVersion || 0), doc.lastLoginAt ? new Date(doc.lastLoginAt).toISOString() : null, Number(doc.failedLoginAttempts || 0), doc.lockedUntil ? new Date(doc.lockedUntil).toISOString() : null, created, updated).run();
            mapped++;
          } else if (collection === "products" && doc.farmerId && doc.title) {
            await env.DB.prepare("INSERT INTO products(id,farmer_id,title,description,category,price,currency,quantity,unit,status,image_key,metadata_json,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,description=excluded.description,category=excluded.category,price=excluded.price,quantity=excluded.quantity,unit=excluded.unit,status=excluded.status,metadata_json=excluded.metadata_json,updated_at=excluded.updated_at").bind(id2, String(doc.farmerId), String(doc.title), String(doc.description || ""), String(doc.category || "other"), Number(doc.price || 0), String(doc.currency || "RWF"), Number(doc.quantity || 0), String(doc.unit || doc.priceUnit || "unit"), String(doc.status || "available"), doc.primaryImage?.publicId || null, JSON.stringify(doc), created, updated).run().catch(() => {
            });
            mapped++;
          } else if (collection === "accountrequests" && doc.fullName && doc.email && doc.phone && doc.portal) {
            await env.DB.prepare("INSERT OR REPLACE INTO account_requests(id,full_name,email,phone,organization,position,province,district,sector,portal,role,region_scope,parent_region_scope,parent_portal,status,password_hash,access_code_hash,access_code_expires_at,approver_user_id,approver_name,rejection_reason,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)").bind(id2, String(doc.fullName), String(doc.email).toLowerCase(), String(doc.phone), String(doc.organization || ""), String(doc.position || ""), String(doc.province || ""), String(doc.district || ""), String(doc.sector || ""), String(doc.portal), String(doc.role || doc.portal), String(doc.regionScope || ""), String(doc.parentRegionScope || ""), doc.parentPortal || null, String(doc.status || "pending_approval"), String(doc.passwordHash || ""), String(doc.accessCodeHash || ""), doc.accessCodeExpiresAt ? new Date(doc.accessCodeExpiresAt).toISOString() : null, doc.approverUserId ? String(doc.approverUserId) : null, String(doc.approverName || ""), String(doc.rejectionReason || ""), created, updated).run().catch(() => {
            });
            mapped++;
          } else if (collection === "assistantturns" && doc.userId && doc.role && doc.content) {
            await env.DB.prepare("INSERT OR REPLACE INTO assistant_turns(id,user_id,role,content,conversation_id,created_at) VALUES(?,?,?,?,?,?)").bind(id2, String(doc.userId), String(doc.role), String(doc.content), doc.conversationId ? String(doc.conversationId) : null, created).run().catch(() => {
            });
            mapped++;
          } else if (collection === "orders" && doc.customerId && doc.farmerId && doc.productId) {
            const delivery = { deliveryAddress: doc.deliveryAddress || {}, deliveryMethod: doc.deliveryMethod || "pickup", deliveryFee: Number(doc.deliveryFee || 0), paymentMethod: doc.paymentMethod || "cash_on_delivery", paymentStatus: doc.paymentStatus || "pending", paymentReference: doc.paymentReference || "", rejectionReason: doc.rejectionReason || "", cancellationReason: doc.cancellationReason || "", collectionAt: doc.collectionAt || null, deliveredAt: doc.deliveredAt || null, completedAt: doc.completedAt || null, events: doc.events || [], messages: doc.messages || [] };
            await env.DB.prepare("INSERT INTO orders(id,customer_id,farmer_id,status,total_amount,currency,delivery_json,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET status=excluded.status,total_amount=excluded.total_amount,delivery_json=excluded.delivery_json,updated_at=excluded.updated_at").bind(id2, String(doc.customerId), String(doc.farmerId), String(doc.status || "requested"), Number(doc.totalAmount || 0), String(doc.currency || "RWF"), JSON.stringify(delivery), created, updated).run().catch(() => {
            });
            await env.DB.prepare("INSERT OR REPLACE INTO order_items(id,order_id,product_id,title_snapshot,quantity,unit_price,line_total) VALUES(?,?,?,?,?,?,?)").bind(id2 + "-item", id2, String(doc.productId), String(doc.productTitle || doc.title || "Product"), Number(doc.quantity || 1), Number(doc.unitPrice || 0), Number(doc.totalAmount || 0)).run().catch(() => {
            });
            if (doc.paymentStatus) await env.DB.prepare("INSERT OR REPLACE INTO payments(id,order_id,provider,provider_reference,amount,currency,status,metadata_json,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)").bind(id2 + "-payment", id2, String(doc.paymentMethod || "manual"), String(doc.paymentReference || ""), Number(doc.totalAmount || 0), String(doc.currency || "RWF"), String(doc.paymentStatus), JSON.stringify({ source: "MongoDB migration" }), created, updated).run().catch(() => {
            });
            for (const [index, event] of (doc.messages || []).entries()) await env.DB.prepare("INSERT OR IGNORE INTO app_events(id,domain,record_id,actor_id,action,data_json,created_at) VALUES(?,'order_messages',?,?, 'message',?,?)").bind(id2 + "-message-" + index, id2, String(event.senderId || doc.customerId), JSON.stringify(event), event.createdAt ? new Date(event.createdAt).toISOString() : created).run().catch(() => {
            });
            mapped++;
          } else if ((collection === "conversations" || collection === "workflowconversations") && Array.isArray(doc.participants)) {
            await env.DB.prepare("INSERT OR REPLACE INTO conversations(id,kind,metadata_json,created_at,updated_at) VALUES(?,?,?,?,?)").bind(id2, "direct", JSON.stringify(doc), created, updated).run().catch(() => {
            });
            for (const member of doc.participants) await env.DB.prepare("INSERT OR IGNORE INTO conversation_members(conversation_id,user_id) VALUES(?,?)").bind(id2, String(member)).run().catch(() => {
            });
            mapped++;
          } else if ((collection === "messages" || collection === "conversationmessages") && doc.conversationId && doc.senderId) {
            await env.DB.prepare("INSERT OR REPLACE INTO messages(id,conversation_id,sender_id,body,attachments_json,read_at,created_at) VALUES(?,?,?,?,?,?,?)").bind(id2, String(doc.conversationId), String(doc.senderId), String(doc.body || doc.text || ""), JSON.stringify(doc.attachments || []), doc.readAt ? new Date(doc.readAt).toISOString() : null, created).run().catch(() => {
            });
            mapped++;
          } else if (collection === "workflowveterinarycases" && doc.farmerId) {
            const loc = doc.location || {};
            await env.DB.prepare("INSERT OR REPLACE INTO veterinary_cases(id,farmer_id,production_unit_id,assigned_officer_id,province,district,sector,status,severity,data_json,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)").bind(id2, String(doc.farmerId), doc.productionUnitId ? String(doc.productionUnitId) : null, doc.assignedOfficerId ? String(doc.assignedOfficerId) : null, String(loc.province || ""), String(loc.district || ""), String(loc.sector || ""), String(doc.status || "open"), String(doc.urgency || "normal"), JSON.stringify(doc), created, updated).run().catch(() => {
            });
            mapped++;
          } else if (collection === "vetvisitrequests" && doc.farmerId) {
            await env.DB.prepare("INSERT OR REPLACE INTO vet_visit_requests(id,case_id,farmer_id,officer_id,status,data_json,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)").bind(id2, doc.caseId ? String(doc.caseId) : null, String(doc.farmerId), doc.officerId ? String(doc.officerId) : null, String(doc.status || "pending"), JSON.stringify(doc), created, updated).run().catch(() => {
            });
            mapped++;
          } else if (collection === "demandrequests" && doc.customerId) {
            await env.DB.prepare("INSERT OR REPLACE INTO demand_requests(id,customer_id,status,data_json,created_at,updated_at) VALUES(?,?,?,?,?,?)").bind(id2, String(doc.customerId), String(doc.status || "open"), JSON.stringify(doc), created, updated).run().catch(() => {
            });
            mapped++;
          } else if (collection === "courses" && doc.authorId && doc.title) {
            await env.DB.prepare("INSERT OR REPLACE INTO learning_courses(id,owner_id,owner_sector_id,title,code,status,data_json,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)").bind(id2, String(doc.authorId), String(doc.ownerSectorId || ""), String(doc.title), String(doc.code || id2), String(doc.status === "in_review" ? "pending_review" : doc.status || "draft"), JSON.stringify(doc), created, updated).run().catch(() => {
            });
            mapped++;
          } else if (collection === "assignments" && doc.authorId) {
            await env.DB.prepare("INSERT OR REPLACE INTO learning_assignments(id,owner_id,status,data_json,created_at,updated_at) VALUES(?,?,?,?,?,?)").bind(id2, String(doc.authorId), String(doc.status || "draft"), JSON.stringify(doc), created, updated).run().catch(() => {
            });
            mapped++;
          } else if (collection === "exams" && doc.authorId) {
            await env.DB.prepare("INSERT OR REPLACE INTO learning_exams(id,owner_id,status,data_json,created_at,updated_at) VALUES(?,?,?,?,?,?)").bind(id2, String(doc.authorId), String(doc.status === "in_review" ? "pending_review" : doc.status || "draft"), JSON.stringify(doc), created, updated).run().catch(() => {
            });
            mapped++;
          } else if (collection === "submissions" && doc.farmerId) {
            await env.DB.prepare("INSERT OR REPLACE INTO learning_submissions(id,user_id,assignment_id,status,data_json,created_at,updated_at) VALUES(?,?,?,?,?,?,?)").bind(id2, String(doc.farmerId), doc.assignmentId ? String(doc.assignmentId) : null, String(doc.status || "submitted"), JSON.stringify(doc), created, updated).run().catch(() => {
            });
            mapped++;
          } else if (collection === "examattempts" && doc.farmerId) {
            await env.DB.prepare("INSERT OR REPLACE INTO learning_attempts(id,user_id,exam_id,status,data_json,created_at,updated_at) VALUES(?,?,?,?,?,?,?)").bind(id2, String(doc.farmerId), String(doc.examId || ""), String(doc.status || "in_progress"), JSON.stringify(doc), created, updated).run().catch(() => {
            });
            mapped++;
          } else if (collection === "announcements" && doc.title && doc.body) {
            await env.DB.prepare("INSERT OR REPLACE INTO announcements(id,author_id,title,body,audience_json,status,published_at,created_at) VALUES(?,?,?,?,?,?,?,?)").bind(id2, doc.authorId ? String(doc.authorId) : null, String(doc.title), String(doc.body), JSON.stringify(doc.audience || {}), String(doc.status || "published"), doc.publishedAt ? new Date(doc.publishedAt).toISOString() : null, created).run().catch(() => {
            });
            mapped++;
          } else if (collection === "notifications" && (doc.userId || doc.farmerId)) {
            await env.DB.prepare("INSERT OR REPLACE INTO notifications(id,user_id,type,payload_json,read_at,created_at) VALUES(?,?,?,?,?,?)").bind(id2, String(doc.userId || doc.farmerId), String(doc.type || "general"), JSON.stringify(doc), doc.readAt ? new Date(doc.readAt).toISOString() : null, created).run().catch(() => {
            });
            mapped++;
          } else if (collection === "learningnotifications" && (doc.farmerId || doc.userId)) {
            await env.DB.prepare("INSERT OR REPLACE INTO learning_notifications(id,user_id,data_json,read_at,created_at) VALUES(?,?,?,?,?)").bind(id2, String(doc.farmerId || doc.userId), JSON.stringify(doc), doc.readAt ? new Date(doc.readAt).toISOString() : null, created).run().catch(() => {
            });
            mapped++;
          } else if (collection === "securityincidents" && doc.title) {
            await env.DB.prepare("INSERT OR REPLACE INTO incidents(id,reporter_id,status,severity,data_json,created_at,updated_at) VALUES(?,?,?,?,?,?,?)").bind(id2, doc.createdBy ? String(doc.createdBy) : null, String(doc.status || "open"), String(doc.severity || "medium"), JSON.stringify(doc), created, updated).run().catch(() => {
            });
            mapped++;
          } else if (collection === "fieldtasks" && doc.farmerId) {
            await env.DB.prepare("INSERT OR REPLACE INTO field_tasks(id,farmer_id,sector_id,status,data_json,created_at,updated_at) VALUES(?,?,?,?,?,?,?)").bind(id2, String(doc.farmerId), String(doc.sectorId || ""), String(doc.status || "assigned"), JSON.stringify(doc), created, updated).run().catch(() => {
            });
            mapped++;
          } else if (["plotactivities", "cropmonitoringrecords", "livestockhealthrecords", "animalproductionrecords", "harvestrecords"].includes(collection) && (doc.plotId || doc.productionUnitId) && doc.farmerId) {
            const kind = collection.replace(/records$/, "").replace(/activities$/, "activity");
            await env.DB.prepare("INSERT OR REPLACE INTO plot_activities(id,plot_id,farmer_id,data_json,occurred_at,created_at) VALUES(?,?,?,?,?,?)").bind(id2, String(doc.plotId || doc.productionUnitId), String(doc.farmerId), JSON.stringify({ ...doc, kind }), doc.occurredAt ? new Date(doc.occurredAt).toISOString() : created, created).run().catch(() => {
            });
            mapped++;
          } else if (collection === "livestockpopulationrecords" && (doc.productionUnitId || doc.plotId) && doc.farmerId && doc.species) {
            await env.DB.prepare("INSERT OR REPLACE INTO livestock(id,production_unit_id,species,breed,quantity,health_status,acquired_at,metadata_json) VALUES(?,?,?,?,?,?,?,?)").bind(id2, String(doc.productionUnitId || doc.plotId), String(doc.species), String(doc.breed || ""), Number(doc.quantity || 1), String(doc.healthStatus || "unknown"), doc.acquiredAt ? new Date(doc.acquiredAt).toISOString() : created, JSON.stringify(doc)).run().catch(() => {
            });
            mapped++;
          } else if ((collection === "learningaudits" || collection === "auditevents") && doc.action) {
            await env.DB.prepare("INSERT OR REPLACE INTO audit_logs(id,actor_id,action,resource_type,resource_id,details_json,ip_address,created_at) VALUES(?,?,?,?,?,?,?,?)").bind(id2, doc.actorId ? String(doc.actorId) : null, String(doc.action), String(doc.resourceType || collection), doc.resourceId ? String(doc.resourceId) : null, JSON.stringify(doc.details || doc), String(doc.ipAddress || ""), created).run().catch(() => {
            });
            mapped++;
          } else if (collection === "securitypolicies" && doc.key) {
            await env.DB.prepare("INSERT OR REPLACE INTO security_policies(key,value_json,updated_by,updated_at) VALUES(?,?,?,?)").bind(String(doc.key), JSON.stringify(doc.settings || doc), doc.updatedBy ? String(doc.updatedBy) : null, updated).run().catch(() => {
            });
            mapped++;
          } else if (collection === "workflowauditevents" || collection === "securityevents") {
            await env.DB.prepare("INSERT OR REPLACE INTO audit_logs(id,actor_id,action,resource_type,resource_id,details_json,ip_address,created_at) VALUES(?,?,?,?,?,?,?,?)").bind(id2, doc.actorId ? String(doc.actorId) : null, String(doc.action || doc.eventType || "legacy_event"), String(doc.targetType || doc.eventType || collection), doc.targetId ? String(doc.targetId) : null, JSON.stringify(doc.metadata || doc), String(doc.ipAddress || ""), created).run().catch(() => {
            });
            mapped++;
          } else if (collection === "productionunits" && doc.farmerId && doc.name) {
            const category = String(doc.category || "plants"), plant = doc.plantData || {}, animals = doc.livestockData || {};
            await env.DB.prepare("INSERT INTO production_units(id,farmer_id,name,unit_type,area,area_unit,location_json,status,metadata_json,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,unit_type=excluded.unit_type,area=excluded.area,area_unit=excluded.area_unit,location_json=excluded.location_json,status=excluded.status,metadata_json=excluded.metadata_json,updated_at=excluded.updated_at").bind(id2, String(doc.farmerId), String(doc.name), category, Number(plant.landSize) || null, String(plant.landUnit || ""), JSON.stringify(doc.location || {}), String(doc.status || "active"), JSON.stringify(doc), created, updated).run().catch(() => {
            });
            if (category === "plants" && plant.cropName) await env.DB.prepare("INSERT OR REPLACE INTO crops(id,production_unit_id,crop_type,variety,planted_at,expected_harvest_at,quantity,unit,status,metadata_json) VALUES(?,?,?,?,?,?,?,?,?,?)").bind(id2 + "-crop", id2, String(plant.cropName), String(plant.cropVariety || ""), plant.plantingDate ? new Date(plant.plantingDate).toISOString() : null, plant.expectedHarvestDate ? new Date(plant.expectedHarvestDate).toISOString() : null, Number(plant.seedQuantity) || null, String(plant.seedUnit || ""), String(plant.currentGrowthStage || "planted"), JSON.stringify(plant)).run().catch(() => {
            });
            if (category === "animals" && animals.animalType) await env.DB.prepare("INSERT OR REPLACE INTO livestock(id,production_unit_id,species,breed,quantity,health_status,acquired_at,metadata_json) VALUES(?,?,?,?,?,?,?,?)").bind(id2 + "-livestock", id2, String(animals.animalType), String(animals.breed || ""), Number(animals.population?.total || 1), String(animals.health?.generalStatus || "unknown"), animals.production?.acquisitionDate ? new Date(animals.production.acquisitionDate).toISOString() : null, JSON.stringify(animals)).run().catch(() => {
            });
            mapped++;
          } else {
            const aliases = { issues: "issues", plots: "plots", problems: "problems", visits: "visits", vetvisits: "vet_visits", securityalerts: "security_alerts", securitybackuprecords: "security_backups", officialprices: "official_prices", practicereports: "practice_reports" };
            const domain = aliases[collection] || collection;
            const supported = /* @__PURE__ */ new Set(["issues", "plots", "problems", "visits", "vet_visits", "security_alerts", "security_backups", "official_prices", "practice_reports"]);
            if (supported.has(domain)) {
              const ownerRow = owner ? await env.DB.prepare("SELECT id FROM users WHERE id=?").bind(owner).first() : null;
              const location = doc.location || doc.region || {};
              await env.DB.prepare("INSERT INTO app_records(id,domain,owner_id,province,district,sector,status,data_json,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET domain=excluded.domain,owner_id=excluded.owner_id,province=excluded.province,district=excluded.district,sector=excluded.sector,status=excluded.status,data_json=excluded.data_json,updated_at=excluded.updated_at").bind(id2, domain, ownerRow?.id || null, String(location.province || doc.province || ""), String(location.district || doc.district || ""), String(location.sector || doc.sector || ""), String(doc.status || "active"), JSON.stringify(doc), created, updated).run().catch(() => {
              });
              mapped++;
            }
          }
        }
        return json2({ collection, received: documents.length, archived, mapped });
      }
      if (request.method === "POST" && url.pathname === "/api/operations/assistant/public") {
        const body = await request.json().catch(() => ({}));
        const prompt = String(body.message || body.prompt || body.question || "").trim();
        if (!prompt) return json2({ message: "Message is required." }, 400);
        if (prompt.length > 4e3) return json2({ message: "Message is too long." }, 413);
        const generated = await generateAHubAssistantResponse(env, [{ role: "user", content: prompt }]);
        return json2({ message: generated.text, reply: generated.text, provider: generated.provider });
      }
      if (url.pathname.startsWith("/api/auth/")) {
        const authResponse = await handleAuth(request, env, url.pathname);
        if (authResponse) {
          const headers = new Headers(authResponse.headers);
          for (const [key, value] of Object.entries(corsHeaders)) headers.set(key, value);
          return new Response(authResponse.body, { status: authResponse.status, headers });
        }
      }
      if (url.pathname.startsWith("/api/")) {
        const user = await authenticated(request, env);
        if (!user) return json2({ message: "A valid active session is required." }, 401);
        const dataResponse = await handleData(request, env, user, url.pathname);
        if (dataResponse) {
          const headers = new Headers(dataResponse.headers);
          for (const [key, value] of Object.entries(corsHeaders)) headers.set(key, value);
          return new Response(dataResponse.body, { status: dataResponse.status, headers });
        }
      }
    } catch (error) {
      console.error("AHub API request failed:", error);
      return json2({ message: "The request could not be completed." }, 500);
    }
    return json2({
      message: "This AHub API route has not yet been migrated to Cloudflare D1.",
      path: url.pathname,
      migrationStage: "cloudflare_d1_migration"
    }, 503);
  }
};
export {
  index_default as default
};
/*! Bundled license information:

bcryptjs/dist/bcrypt.js:
  (**
   * @license bcrypt.js (c) 2013 Daniel Wirtz <dcode@dcode.io>
   * Released under the Apache License, Version 2.0
   * see: https://github.com/dcodeIO/bcrypt.js for details
   *)
*/
//# sourceMappingURL=index.js.map
