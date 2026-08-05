/*!
 * xphere-live.js — live Mainnet readout, copy-to-clipboard and add-to-wallet.
 * No dependencies. Every network call degrades to the static markup already
 * in the DOM, so the page is fully readable with JS disabled or RPC down.
 */
(function () {
  "use strict";

  var MAINNET = {
    chainIdDec: 20250217,
    chainIdHex: "0x134fe69",
    chainName: "Xphere Mainnet",
    nativeCurrency: { name: "Xphere", symbol: "XP", decimals: 18 },
    rpcUrls: ["https://en-hkg.x-phere.com", "https://en-bkk.x-phere.com"],
    blockExplorerUrls: ["https://xpscan.io"],
  };

  var POLL_MS = 12000;

  /* ---------------------------------------------------------------- utils */

  function $all(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }

  function groupDigits(value) {
    return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }

  /** Parse a hex quantity into a Number, or null when out of safe range. */
  function hexToNumber(hex) {
    if (typeof hex !== "string") return null;
    var n = parseInt(hex, 16);
    return isFinite(n) && n <= Number.MAX_SAFE_INTEGER ? n : null;
  }

  /* ------------------------------------------------------------------ rpc */

  var endpointIndex = 0;

  /**
   * Batch JSON-RPC call with endpoint failover.
   * @param {Array<{method:string, params:Array}>} calls
   * @returns {Promise<Array>} results positionally matching `calls`
   */
  function rpcBatch(calls) {
    var payload = calls.map(function (c, i) {
      return { jsonrpc: "2.0", id: i + 1, method: c.method, params: c.params || [] };
    });

    var attempts = MAINNET.rpcUrls.length;

    function attempt(tries) {
      var url = MAINNET.rpcUrls[endpointIndex % MAINNET.rpcUrls.length];
      var controller =
        typeof AbortController !== "undefined" ? new AbortController() : null;
      var timer = controller
        ? setTimeout(function () {
            controller.abort();
          }, 8000)
        : null;

      return fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller ? controller.signal : undefined,
      })
        .then(function (res) {
          if (timer) clearTimeout(timer);
          if (!res.ok) throw new Error("HTTP " + res.status);
          return res.json();
        })
        .then(function (json) {
          var list = Array.isArray(json) ? json : [json];
          var byId = {};
          list.forEach(function (r) {
            byId[r.id] = r;
          });
          return payload.map(function (p) {
            var r = byId[p.id];
            return r && !r.error ? r.result : null;
          });
        })
        .catch(function (err) {
          if (timer) clearTimeout(timer);
          endpointIndex++;
          if (tries > 1) return attempt(tries - 1);
          throw err;
        });
    }

    return attempt(attempts);
  }

  /* ------------------------------------------------------- live stat tiles */

  function setStat(key, text) {
    $all('[data-xp-stat="' + key + '"]').forEach(function (el) {
      if (el.textContent === text) return;
      el.textContent = text;
      el.classList.remove("is-tick");
      /* force reflow so the animation restarts on every refresh */
      void el.offsetWidth;
      el.classList.add("is-tick");
    });
  }

  function setLiveState(ok) {
    $all("[data-xp-live]").forEach(function (el) {
      el.classList.toggle("is-down", !ok);
      el.textContent = ok ? "Live · XPHERE Mainnet" : "Live data unavailable";
    });
  }

  function refresh() {
    if (!$all("[data-xp-stat]").length) return Promise.resolve();

    return rpcBatch([
      { method: "eth_blockNumber" },
      { method: "xp_getCouncilSize" },
      { method: "eth_gasPrice" },
    ])
      .then(function (out) {
        var height = hexToNumber(out[0]);
        var council = typeof out[1] === "number" ? out[1] : hexToNumber(out[1]);
        var gas = hexToNumber(out[2]);

        if (height !== null) setStat("block", groupDigits(height));
        if (council !== null) setStat("council", String(council));
        if (gas !== null) {
          var gwei = gas / 1e9;
          setStat("gas", (gwei < 10 ? gwei.toFixed(2) : gwei.toFixed(1)) + " gwei");
        }
        setLiveState(height !== null);
      })
      .catch(function () {
        setLiveState(false);
      });
  }

  /* ------------------------------------------------------------ clipboard */

  function initCopy() {
    $all("[data-copy]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var text = btn.getAttribute("data-copy");
        var done = function () {
          var original = btn.getAttribute("data-label") || btn.textContent;
          btn.setAttribute("data-label", original);
          btn.textContent = "Copied";
          btn.classList.add("is-done");
          setTimeout(function () {
            btn.textContent = original;
            btn.classList.remove("is-done");
          }, 1600);
        };

        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(done, function () {});
          return;
        }
        /* pre-Clipboard-API fallback */
        var ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "absolute";
        ta.style.left = "-9999px";
        document.body.appendChild(ta);
        ta.select();
        try {
          document.execCommand("copy");
          done();
        } catch (e) {
          /* clipboard unavailable — the value is visible on screen anyway */
        }
        document.body.removeChild(ta);
      });
    });
  }

  /* --------------------------------------------------------- add to wallet */

  function initAddNetwork() {
    var buttons = $all("[data-add-network]");
    if (!buttons.length) return;

    buttons.forEach(function (btn) {
      /* No injected provider → send the user to the manual setup guide. */
      if (typeof window.ethereum === "undefined") {
        btn.setAttribute(
          "href",
          "https://docs.x-phere.com/developers/wallet-setup"
        );
        btn.setAttribute("target", "_blank");
        btn.setAttribute("rel", "noopener");
        return;
      }

      btn.addEventListener("click", function (ev) {
        ev.preventDefault();
        var original = btn.textContent;
        btn.textContent = "Check your wallet…";

        window.ethereum
          .request({
            method: "wallet_addEthereumChain",
            params: [
              {
                chainId: MAINNET.chainIdHex,
                chainName: MAINNET.chainName,
                nativeCurrency: MAINNET.nativeCurrency,
                rpcUrls: MAINNET.rpcUrls,
                blockExplorerUrls: MAINNET.blockExplorerUrls,
              },
            ],
          })
          .then(function () {
            btn.textContent = "Network added";
            setTimeout(function () {
              btn.textContent = original;
            }, 2400);
          })
          .catch(function () {
            btn.textContent = original;
          });
      });
    });
  }

  /* ------------------------------------------------------------------ init */

  function init() {
    initCopy();
    initAddNetwork();

    if ($all("[data-xp-stat]").length) {
      refresh();
      setInterval(function () {
        if (!document.hidden) refresh();
      }, POLL_MS);
      document.addEventListener("visibilitychange", function () {
        if (!document.hidden) refresh();
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
