import { scrollTo as mugituScrollTo } from "mugitu/scroll";

const INTERRUPT_EVENTS = ["wheel", "touchstart", "keydown"];
const SCROLL_KEYS = ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "];

/**
 * @class AnchorTo
 * @description
 * A comprehensive smooth scrolling library that provides precise, jitter-free scrolling
 * with advanced features for handling dynamic content and layout changes.
 *
 * Features:
 * - Smooth scroll animations powered by mugitu (window or scroll container)
 * - Respects prefers-reduced-motion (jumps instantly)
 * - Interruptible: stops as soon as the user scrolls (wheel, touch, keys)
 * - Automatic micro-adjustments to compensate for browser rounding and layout shifts
 * - Post-scroll settlement adjustment for dynamic content that loads after scrolling
 * - URL management (hash or query parameter based)
 * - Support for browser back/forward navigation
 * - Custom event emission for lifecycle hooks
 * - Support for both click triggers and select dropdowns
 *
 * @example
 * // Basic usage
 * const anchor = new AnchorTo({
 *   trigger: document.querySelector('.scroll-btn'),
 *   destination: document.querySelector('#section-2'),
 *   offset: 100,
 *   speed: 1000
 * });
 *
 * @example
 * // Advanced usage with dynamic offset and callbacks
 * const anchor = new AnchorTo({
 *   trigger: document.querySelector('.scroll-btn'),
 *   destination: document.querySelector('#section-2'),
 *   offset: (destination, trigger) => {
 *     const header = document.querySelector('header');
 *     return header.offsetHeight + 20;
 *   },
 *   speed: 1500,
 *   onComplete: () => {
 *     console.log('Scroll complete!');
 *   },
 *   emitEvents: true,
 *   microAdjust: true,
 *   postSettleAdjust: true
 * });
 */
class AnchorTo {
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
        trigger,
        destination,
        offset = 0,
        url = "hash",
        speed = 1500,
        emitEvents = true,
        popstate = true,
        debug = false,
        onComplete = null,

        // New options (all backward compatible)
        microAdjust = true,
        microAdjustThreshold = 6, // px
        microAdjustDuration = 150, // ms
        disableCssSmoothDuringScroll = true,

        // Post-scroll layout settlement adjustment
        postSettleAdjust = true,
        postSettleMaxWait = 1000, // ms: maximum time listening for changes
        postSettleQuietWindow = 150, // ms: quiet time to consider layout stable
        postSettleInitialDelay = 250, // ms: small initial delay

        scroller = window, // Window, element or selector to scroll
    }) {
        /**
         * @type {Object}
         * @property {HTMLElement} trigger - The trigger element
         * @property {HTMLElement} destination - The destination element
         */
        this.DOM = { trigger, destination };

        /** @type {function} Function that returns the offset value */
        this.offset = typeof offset === "function" ? offset : () => offset;

        /** @type {string} URL update mode: "hash", "query", or "none" */
        this.url = url;

        /** @type {number} Scroll animation duration in milliseconds */
        this.speed = speed;

        /** @type {boolean} Whether to emit custom events */
        this.emitEvents = emitEvents;

        /** @type {boolean} Whether to handle popstate events */
        this.popstate = popstate;

        /** @type {boolean} Debug mode flag */
        this.debug = debug;

        /** @type {function|null} Callback executed after scroll completes */
        this.onComplete = onComplete;

        /** @type {boolean} Enable micro-adjustment feature */
        this.microAdjust = microAdjust;

        /** @type {number} Threshold in pixels for micro-adjustment */
        this.microAdjustThreshold = microAdjustThreshold;

        /** @type {number} Duration of micro-adjustment in milliseconds */
        this.microAdjustDuration = microAdjustDuration;

        /** @type {boolean} Whether to disable CSS smooth scroll during animation */
        this.disableCssSmoothDuringScroll = disableCssSmoothDuringScroll;

        /** @type {boolean} Enable post-scroll settlement adjustment */
        this.postSettleAdjust = postSettleAdjust;

        /** @type {number} Maximum wait time for layout settlement in milliseconds */
        this.postSettleMaxWait = postSettleMaxWait;

        /** @type {number} Quiet window duration to detect settlement in milliseconds */
        this.postSettleQuietWindow = postSettleQuietWindow;

        /** @type {number} Initial delay before monitoring layout changes in milliseconds */
        this.postSettleInitialDelay = postSettleInitialDelay;

        /** @type {Window|HTMLElement} What gets scrolled */
        this.scroller = typeof scroller === "string" ? document.querySelector(scroller) : scroller || window;

        /** @type {Object|null} Running mugitu tween */
        this._tween = null;
        this._unlisten = null;
        this._raf = null;

        this._onClick = (event) => this.handleClick(event);
        this._onChange = (event) => this.handleSelectChange(event);
        this._onPopstate = (event) => this.handlePopstate(event);

        this.init();
        this.events();

        if (this.debug) {
            console.log("AnchorTo Initialized:", {
                trigger: this.DOM.trigger,
                destination: this.DOM.destination,
                offset: this.offset(this.DOM.destination, this.DOM.trigger),
                url: this.url,
                speed: this.speed,
                emitEvents: this.emitEvents,
                popstate: this.popstate,
                microAdjust: this.microAdjust,
                disableCssSmoothDuringScroll: this.disableCssSmoothDuringScroll,
                postSettleAdjust: this.postSettleAdjust,
            });
        }
    }

    /**
     * Initialize the AnchorTo instance
     * @private
     * @returns {void}
     */
    init() {}

    /**
     * Set up event listeners for triggers and browser navigation
     * Handles both standard click events and select dropdown changes
     * @private
     * @returns {void}
     */
    events() {
        if (this.DOM.trigger) {
            if (this.DOM.trigger.tagName === "SELECT") {
                this.DOM.trigger.addEventListener("change", this._onChange);
            } else {
                this.DOM.trigger.addEventListener("click", this._onClick);
            }
        }

        if (this.popstate) {
            window.addEventListener("popstate", this._onPopstate);
        }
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
        this.scrollTo(this.DOM.destination);

        if (this.url !== "none") {
            const targetID = this.DOM.destination?.id || "section";
            if (this.url === "hash") {
                history.pushState(null, null, `#${targetID}`);
            } else if (this.url === "query") {
                const params = new URLSearchParams(window.location.search);
                params.set("scrollto", targetID);
                history.pushState(null, null, `${window.location.pathname}?${params}`);
            }
        }

        if (this.emitEvents) {
            this.emitEvent("AnchorToStart");
        }
    }

    /**
     * Handle click events on trigger element
     * Prevents default behavior and initiates scroll
     *
     * @async
     * @param {Event} event - The click event object
     * @returns {Promise<void>}
     */
    async handleClick(event) {
        event.preventDefault();
        this.handleScroll();
    }

    /**
     * Handle change events on select dropdown triggers
     * Updates destination based on selected value and initiates scroll
     *
     * @async
     * @param {Event} event - The change event object
     * @returns {Promise<void>}
     */
    async handleSelectChange(event) {
        const value = event.target.value;
        this.destinationSelector = value;
        this.DOM.destination = document.getElementById(this.destinationSelector);
        this.handleScroll();
    }

    /**
     * Handle browser popstate events (back/forward navigation)
     * Extracts destination from URL (hash or query param) and scrolls to it
     *
     * @returns {void}
     */
    handlePopstate() {
        const destinationID =
            this.url === "query"
                ? new URLSearchParams(window.location.search).get("scrollto")
                : window.location.hash.substring(1);
        const destinationElement = document.getElementById(destinationID);
        if (destinationElement) {
            this.scrollTo(destinationElement);
        }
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
    scrollTo(element) {
        if (!element) return;

        const restoreScrollBehavior = this.disableCssSmoothDuringScroll
            ? this._temporarilyDisableCssSmoothScroll()
            : () => {};

        const done = () => {
            this._tween = null;
            if (this.microAdjust) this._adjustIfDrifted(element);
            if (this.emitEvents) this.emitEvent("AnchorToEnd");
            restoreScrollBehavior();
            if (typeof this.onComplete === "function") this.onComplete();
            if (this.postSettleAdjust && this.destinationSelector) this._postScrollSettleAdjust();
        };

        this._animateTo(this._targetY(element), this.speed, done, () => {
            // ponytail: user took over, no onComplete / AnchorToEnd
            restoreScrollBehavior();
            if (this.debug) console.log("AnchorTo: interrupted by user scroll");
        });
    }

    /**
     * Tween the scroll position to `y` (px). Instant if the user prefers reduced motion.
     * @private
     */
    _animateTo(y, ms, onComplete, onStopped) {
        this._stop(); // mugitu scrollTo runs with overwrite: false

        if (ms <= 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            // Next frame, like 0.0.7 did: AnchorToStart and the URL come first, and the jump
            // lands after any other click handler that scrolls (e.g. a smooth scrollIntoView).
            this._raf = requestAnimationFrame(() => {
                this._raf = null;
                this.scroller.scrollTo({ top: y, behavior: "instant" });
                onComplete && onComplete();
            });
            return;
        }

        // Stop only on real user input. Not mugitu's stopOnUser: it also stops when the browser
        // moves the scroll by itself (scroll anchoring while images/sliders change the page height).
        const interrupt = (event) => {
            if (event.type === "keydown" && !SCROLL_KEYS.includes(event.key)) return;
            this._stop();
            onStopped && onStopped();
        };
        INTERRUPT_EVENTS.forEach((type) => window.addEventListener(type, interrupt, { passive: true }));
        this._unlisten = () =>
            INTERRUPT_EVENTS.forEach((type) => window.removeEventListener(type, interrupt, { passive: true }));

        this._tween = mugituScrollTo(y, {
            scroller: this.scroller,
            duration: ms / 1000,
            easing: "inOut2",
            onComplete: () => {
                this._stop();
                onComplete && onComplete();
            },
        });
    }

    /** @private Kill the running tween and its interrupt listeners */
    _stop() {
        if (this._raf) cancelAnimationFrame(this._raf);
        this._raf = null;
        if (this._unlisten) this._unlisten();
        this._unlisten = null;
        if (this._tween) this._tween.kill();
        this._tween = null;
    }

    /** @private @returns {number} current scroll position of the scroller */
    _scrollY() {
        return this.scroller === window ? window.scrollY : this.scroller.scrollTop;
    }

    /** @private @returns {number} scroll position that puts `el` at `offset` px from the scroller's top */
    _targetY(el) {
        const scrollerTop =
            this.scroller === window ? 0 : this.scroller.getBoundingClientRect().top + this.scroller.clientTop;
        return this._scrollY() + el.getBoundingClientRect().top - scrollerTop - this.offset(el, this.DOM.trigger);
    }

    /** @private Re-aim if the element drifted more than microAdjustThreshold px */
    _adjustIfDrifted(el) {
        const y = this._targetY(el);
        if (Math.abs(y - this._scrollY()) > this.microAdjustThreshold) {
            this._animateTo(y, this.microAdjustDuration);
        }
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
        const startTs = performance.now();
        let lastChangeTs = startTs;
        let ro;
        let timeoutId;

        const computeAndAdjust = () => {
            const el = document.getElementById(this.destinationSelector);
            if (el) this._adjustIfDrifted(el);
        };

        const stop = () => {
            if (ro) ro.disconnect();
            if (timeoutId) clearTimeout(timeoutId);
        };

        const maybeFinish = () => {
            const now = performance.now();
            const waitedTooLong = now - startTs >= this.postSettleMaxWait;
            const quietEnough = now - lastChangeTs >= this.postSettleQuietWindow;
            if (waitedTooLong || quietEnough) {
                stop();
                computeAndAdjust();
            } else {
                timeoutId = setTimeout(maybeFinish, this.postSettleQuietWindow / 2);
            }
        };

        // Small initial delay
        setTimeout(() => {
            if ("ResizeObserver" in window) {
                ro = new ResizeObserver(() => {
                    lastChangeTs = performance.now();
                });
                ro.observe(document.body);
            } else {
                // Simple fallback: mark "change" periodically to extend the window
                const tick = () => {
                    lastChangeTs = performance.now();
                    if (performance.now() - startTs < this.postSettleMaxWait) {
                        setTimeout(tick, 100);
                    }
                };
                tick();
            }
            maybeFinish();
        }, this.postSettleInitialDelay);
    }

    /**
     * Emit a custom event from the trigger element
     *
     * @param {string} name - The name of the event to emit (e.g., "AnchorToStart", "AnchorToEnd")
     * @returns {void}
     */
    emitEvent(name) {
        const event = new CustomEvent(name, { detail: { element: this.DOM.trigger } });
        this.DOM.trigger.dispatchEvent(event);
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
        const html = document.documentElement;
        const prev = html.style.scrollBehavior;
        html.style.scrollBehavior = "auto";
        return () => {
            html.style.scrollBehavior = prev || "";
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
        this._stop();
        if (this.DOM.trigger) {
            this.DOM.trigger.removeEventListener("click", this._onClick);
            this.DOM.trigger.removeEventListener("change", this._onChange);
        }
        window.removeEventListener("popstate", this._onPopstate);
    }
}

export default AnchorTo;
