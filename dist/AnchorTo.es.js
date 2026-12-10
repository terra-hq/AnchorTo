import { scrollTo as v } from "mugitu/scroll";
const u = ["wheel", "touchstart", "keydown"], D = ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "];
class T {
  /**
   * Creates an instance of AnchorTo
   *
   * @constructor
   * @param {Object} config - Configuration object for the AnchorTo instance
   *
   * @param {HTMLElement} config.trigger - The DOM element that triggers the scroll action (button, link, etc.)
   * @param {HTMLElement} config.destination - The target DOM element to scroll to
   * @param {number|function} [config.offset=0] - Distance in pixels from the target element. Can be a static number or a function that returns a number. Function receives (destination, trigger) as parameters
   * @param {string} [config.url="hash"] - URL update behavior: "hash" (updates hash), "query" (updates query param), or "none" (no URL update)
   * @param {number} [config.speed=1500] - Duration of the scroll animation in milliseconds
   * @param {boolean} [config.emitEvents=true] - Whether to emit custom events (AnchorToStart, AnchorToEnd)
   * @param {boolean} [config.popstate=true] - Enable browser back/forward navigation support
   * @param {boolean} [config.debug=false] - Enable debug logging to console
   * @param {function} [config.onComplete=null] - Callback function executed when scroll animation completes
   *
   * @param {boolean} [config.microAdjust=true] - Enable micro-adjustment after main scroll to correct browser rounding errors and small layout shifts
   * @param {number} [config.microAdjustThreshold=6] - Minimum pixel difference to trigger a micro-adjustment
   * @param {number} [config.microAdjustDuration=150] - Duration of micro-adjustment animation in milliseconds
   * @param {boolean} [config.disableCssSmoothDuringScroll=true] - Temporarily disable CSS scroll-behavior:smooth during programmatic scroll to prevent interference
   *
   * @param {boolean} [config.postSettleAdjust=true] - Enable post-scroll adjustment that monitors for layout changes after scroll completes (e.g., lazy-loaded images expanding)
   * @param {number} [config.postSettleMaxWait=1000] - Maximum time in milliseconds to wait for layout to settle
   * @param {number} [config.postSettleQuietWindow=150] - Time in milliseconds without layout changes to consider layout "settled"
   * @param {number} [config.postSettleInitialDelay=250] - Initial delay in milliseconds before starting to monitor for layout changes
   *
   * @param {Window|HTMLElement|string} [config.scroller=window] - What gets scrolled: the window, or a scroll container (element or selector)
   */
  constructor({
    trigger: t,
    destination: e,
    offset: s = 0,
    url: n = "hash",
    speed: r = 1500,
    emitEvents: i = !0,
    popstate: h = !0,
    debug: o = !1,
    onComplete: a = null,
    // New options (all backward compatible)
    microAdjust: c = !0,
    microAdjustThreshold: p = 6,
    // px
    microAdjustDuration: m = 150,
    // ms
    disableCssSmoothDuringScroll: g = !0,
    // Post-scroll layout settlement adjustment
    postSettleAdjust: f = !0,
    postSettleMaxWait: w = 1e3,
    // ms: maximum time listening for changes
    postSettleQuietWindow: _ = 150,
    // ms: quiet time to consider layout stable
    postSettleInitialDelay: S = 250,
    // ms: small initial delay
    scroller: d = window
    // Window, element or selector to scroll
  }) {
    this.DOM = { trigger: t, destination: e }, this.offset = typeof s == "function" ? s : () => s, this.url = n, this.speed = r, this.emitEvents = i, this.popstate = h, this.debug = o, this.onComplete = a, this.microAdjust = c, this.microAdjustThreshold = p, this.microAdjustDuration = m, this.disableCssSmoothDuringScroll = g, this.postSettleAdjust = f, this.postSettleMaxWait = w, this.postSettleQuietWindow = _, this.postSettleInitialDelay = S, this.scroller = typeof d == "string" ? document.querySelector(d) : d || window, this._tween = null, this._unlisten = null, this._raf = null, this._onClick = (l) => this.handleClick(l), this._onChange = (l) => this.handleSelectChange(l), this._onPopstate = (l) => this.handlePopstate(l), this.init(), this.events(), this.debug && console.log("AnchorTo Initialized:", {
      trigger: this.DOM.trigger,
      destination: this.DOM.destination,
      offset: this.offset(this.DOM.destination, this.DOM.trigger),
      url: this.url,
      speed: this.speed,
      emitEvents: this.emitEvents,
      popstate: this.popstate,
      microAdjust: this.microAdjust,
      disableCssSmoothDuringScroll: this.disableCssSmoothDuringScroll,
      postSettleAdjust: this.postSettleAdjust
    });
  }
  /**
   * Initialize the AnchorTo instance
   * @private
   * @returns {void}
   */
  init() {
  }
  /**
   * Set up event listeners for triggers and browser navigation
   * Handles both standard click events and select dropdown changes
   * @private
   * @returns {void}
   */
  events() {
    this.DOM.trigger && (this.DOM.trigger.tagName === "SELECT" ? this.DOM.trigger.addEventListener("change", this._onChange) : this.DOM.trigger.addEventListener("click", this._onClick)), this.popstate && window.addEventListener("popstate", this._onPopstate);
  }
  /**
   * Core scroll handler that orchestrates the entire scroll process
   *
   * Process flow:
   * 1. Execute beforeScroll callback (if provided)
   * 2. Wait for height-modifying libraries to load
   * 3. Re-query destination element (if using selector)
   * 4. Emit start event
   * 5. Perform scroll animation
   * 6. Update URL
   *
   * @async
   * @private
   * @returns {Promise<void>}
   */
  async handleScroll() {
    var t;
    if (this.scrollTo(this.DOM.destination), this.url !== "none") {
      const e = ((t = this.DOM.destination) == null ? void 0 : t.id) || "section";
      if (this.url === "hash")
        history.pushState(null, null, `#${e}`);
      else if (this.url === "query") {
        const s = new URLSearchParams(window.location.search);
        s.set("scrollto", e), history.pushState(null, null, `${window.location.pathname}?${s}`);
      }
    }
    this.emitEvents && this.emitEvent("AnchorToStart");
  }
  /**
   * Handle click events on trigger element
   * Prevents default behavior and initiates scroll
   *
   * @async
   * @param {Event} event - The click event object
   * @returns {Promise<void>}
   */
  async handleClick(t) {
    t.preventDefault(), this.handleScroll();
  }
  /**
   * Handle change events on select dropdown triggers
   * Updates destination based on selected value and initiates scroll
   *
   * @async
   * @param {Event} event - The change event object
   * @returns {Promise<void>}
   */
  async handleSelectChange(t) {
    const e = t.target.value;
    this.destinationSelector = e, this.DOM.destination = document.getElementById(this.destinationSelector), this.handleScroll();
  }
  /**
   * Handle browser popstate events (back/forward navigation)
   * Extracts destination from URL (hash or query param) and scrolls to it
   *
   * @returns {void}
   */
  handlePopstate() {
    const t = this.url === "query" ? new URLSearchParams(window.location.search).get("scrollto") : window.location.hash.substring(1), e = document.getElementById(t);
    e && this.scrollTo(e);
  }
  /**
   * Scroll the window (or `scroller`) to an element with a mugitu tween.
   *
   * - prefers-reduced-motion: reduce -> jumps instantly, no animation
   * - The tween stops if the user scrolls meanwhile (wheel, touch, keys)
   * - Micro-adjusts and watches for late layout changes after landing
   *
   * @param {HTMLElement} element - The target element to scroll to
   * @returns {void}
   */
  scrollTo(t) {
    if (!t) return;
    const e = this.disableCssSmoothDuringScroll ? this._temporarilyDisableCssSmoothScroll() : () => {
    }, s = () => {
      this._tween = null, this.microAdjust && this._adjustIfDrifted(t), this.emitEvents && this.emitEvent("AnchorToEnd"), e(), typeof this.onComplete == "function" && this.onComplete(), this.postSettleAdjust && this.destinationSelector && this._postScrollSettleAdjust();
    };
    this._animateTo(this._targetY(t), this.speed, s, () => {
      e(), this.debug && console.log("AnchorTo: interrupted by user scroll");
    });
  }
  /**
   * Tween the scroll position to `y` (px). Instant if the user prefers reduced motion.
   * @private
   */
  _animateTo(t, e, s, n) {
    if (this._stop(), e <= 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      this._raf = requestAnimationFrame(() => {
        this._raf = null, this.scroller.scrollTo({ top: t, behavior: "instant" }), s && s();
      });
      return;
    }
    const r = (i) => {
      i.type === "keydown" && !D.includes(i.key) || (this._stop(), n && n());
    };
    u.forEach((i) => window.addEventListener(i, r, { passive: !0 })), this._unlisten = () => u.forEach((i) => window.removeEventListener(i, r, { passive: !0 })), this._tween = v(t, {
      scroller: this.scroller,
      duration: e / 1e3,
      easing: "inOut2",
      onComplete: () => {
        this._stop(), s && s();
      }
    });
  }
  /** @private Kill the running tween and its interrupt listeners */
  _stop() {
    this._raf && cancelAnimationFrame(this._raf), this._raf = null, this._unlisten && this._unlisten(), this._unlisten = null, this._tween && this._tween.kill(), this._tween = null;
  }
  /** @private @returns {number} current scroll position of the scroller */
  _scrollY() {
    return this.scroller === window ? window.scrollY : this.scroller.scrollTop;
  }
  /** @private @returns {number} scroll position that puts `el` at `offset` px from the scroller's top */
  _targetY(t) {
    const e = this.scroller === window ? 0 : this.scroller.getBoundingClientRect().top + this.scroller.clientTop;
    return this._scrollY() + t.getBoundingClientRect().top - e - this.offset(t, this.DOM.trigger);
  }
  /** @private Re-aim if the element drifted more than microAdjustThreshold px */
  _adjustIfDrifted(t) {
    const e = this._targetY(t);
    Math.abs(e - this._scrollY()) > this.microAdjustThreshold && this._animateTo(e, this.microAdjustDuration);
  }
  /**
   * Monitor and adjust scroll position after layout has settled
   *
   * This method observes layout changes (via ResizeObserver) after the initial scroll
   * completes. It's essential for handling scenarios where content loads or expands
   * after scrolling (lazy images, dynamic content, etc.).
   *
   * The process:
   * 1. Waits for an initial delay to let immediate changes happen
   * 2. Monitors document.body for size changes using ResizeObserver
   * 3. Tracks when the last change occurred
   * 4. Once layout is "quiet" for the specified window, recalculates target position
   * 5. Applies micro-adjustment if position has drifted
   *
   * Stops monitoring when:
   * - Maximum wait time is exceeded
   * - Layout has been stable for the quiet window duration
   *
   * @private
   * @returns {void}
   */
  _postScrollSettleAdjust() {
    const t = performance.now();
    let e = t, s, n;
    const r = () => {
      const o = document.getElementById(this.destinationSelector);
      o && this._adjustIfDrifted(o);
    }, i = () => {
      s && s.disconnect(), n && clearTimeout(n);
    }, h = () => {
      const o = performance.now(), a = o - t >= this.postSettleMaxWait, c = o - e >= this.postSettleQuietWindow;
      a || c ? (i(), r()) : n = setTimeout(h, this.postSettleQuietWindow / 2);
    };
    setTimeout(() => {
      if ("ResizeObserver" in window)
        s = new ResizeObserver(() => {
          e = performance.now();
        }), s.observe(document.body);
      else {
        const o = () => {
          e = performance.now(), performance.now() - t < this.postSettleMaxWait && setTimeout(o, 100);
        };
        o();
      }
      h();
    }, this.postSettleInitialDelay);
  }
  /**
   * Emit a custom event from the trigger element
   *
   * @param {string} name - The name of the event to emit (e.g., "AnchorToStart", "AnchorToEnd")
   * @returns {void}
   */
  emitEvent(t) {
    const e = new CustomEvent(t, { detail: { element: this.DOM.trigger } });
    this.DOM.trigger.dispatchEvent(e);
  }
  /**
   * Temporarily disable CSS scroll-behavior: smooth
   *
   * Prevents conflicts between CSS-based smooth scrolling and JavaScript-based
   * animations. Returns a function to restore the original behavior.
   *
   * @private
   * @returns {function} Cleanup function that restores the original scroll-behavior
   */
  _temporarilyDisableCssSmoothScroll() {
    const t = document.documentElement, e = t.style.scrollBehavior;
    return t.style.scrollBehavior = "auto", () => {
      t.style.scrollBehavior = e || "";
    };
  }
  /**
   * Clean up event listeners and destroy the instance
   * Call this when you no longer need the AnchorTo instance to prevent memory leaks
   *
   * @public
   * @returns {void}
   */
  destroy() {
    this._stop(), this.DOM.trigger && (this.DOM.trigger.removeEventListener("click", this._onClick), this.DOM.trigger.removeEventListener("change", this._onChange)), window.removeEventListener("popstate", this._onPopstate);
  }
}
export {
  T as default
};
